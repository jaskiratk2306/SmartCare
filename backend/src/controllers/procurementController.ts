import { Response, NextFunction } from "express";
import mongoose from "mongoose";
import {
  Booking,
  PROCUREMENT_STAGES,
  STAGE_LABELS,
  ProcurementStage,
} from "../models/Booking";
import { Farmer } from "../models/Farmer";
import { ProcurementCentre } from "../models/ProcurementCentre";
import { ProcurementEvent } from "../models/ProcurementEvent";
import { Payment } from "../models/Payment";
import { AuthenticatedRequest } from "../middleware/auth";
import { getMspRateForCrop } from "../config/mspRates";
import { SmsService, SmsScenario } from "../services/smsService";

const STAGE_TO_SMS_SCENARIO: Partial<Record<ProcurementStage, SmsScenario>> = {
  FARMER_ARRIVED: "FARMER_ARRIVED",
  GATE_IN_COMPLETED: "GATE_IN_COMPLETED" as any, // handled below
  WEIGHMENT_IN_PROGRESS: "WEIGHMENT_COMPLETED",
  QUALITY_INSPECTION: "QUALITY_CHECK_COMPLETED",
  PRODUCE_ACCEPTED: "PROCUREMENT_ACCEPTED",
  PAYMENT_PROCESSING: "PAYMENT_PROCESSING",
  PAYMENT_RELEASED: "PAYMENT_RELEASED",
};

function resolveSmsScenario(stage: ProcurementStage): SmsScenario | undefined {
  if (stage === "GATE_IN_COMPLETED") return "GATE_IN_CONFIRMATION";
  return STAGE_TO_SMS_SCENARIO[stage];
}

async function resolveBooking(idOrToken: string) {
  const query = mongoose.Types.ObjectId.isValid(idOrToken)
    ? { _id: idOrToken }
    : {
        $or: [
          { bookingId: idOrToken },
          { tokenNumber: idOrToken.toUpperCase() },
        ],
      };
  return Booking.findOne(query);
}

/**
 * GET /api/queue/:bookingId
 * Get live queue position, ETA, and stage information for a booking
 */
export const getQueueStatus = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const user = req.user;
    if (!user) {
      res.status(401).json({ success: false, message: "Authentication required" });
      return;
    }

    const { bookingId } = req.params;
    const booking = await resolveBooking(bookingId);
    if (!booking) {
      res.status(404).json({ success: false, message: "Booking not found." });
      return;
    }

    if (user.role === "FARMER") {
      const farmer = await Farmer.findOne({ userId: user._id });
      if (!farmer || booking.farmerId.toString() !== farmer._id.toString()) {
        res.status(403).json({
          success: false,
          message: "Forbidden: Not authorized to view queue status for this booking.",
        });
        return;
      }
    }

    const centre = await ProcurementCentre.findById(booking.centreId);

    // Find all active bookings at the same centre and date ahead in the queue
    const activeCentreBookings = await Booking.find({
      centreId: booking.centreId,
      bookingDate: booking.bookingDate,
      bookingStatus: { $in: ["PENDING", "CONFIRMED", "RESCHEDULED"] },
      currentStage: { $nin: ["PRODUCE_ACCEPTED", "PAYMENT_PROCESSING", "PAYMENT_RELEASED"] },
    })
      .sort({ createdAt: 1 })
      .select("bookingId tokenNumber currentStage timeSlot createdAt");

    let queuePosition = 0;
    if (booking.bookingStatus !== "CANCELLED" && booking.bookingStatus !== "COMPLETED") {
      const idx = activeCentreBookings.findIndex(
        (b) => b._id.toString() === booking._id.toString()
      );
      queuePosition = idx >= 0 ? idx + 1 : 0;
    }

    const avgMinutesPerToken = 12;
    const estimatedWaitingMinutes = queuePosition > 0 ? (queuePosition - 1) * avgMinutesPerToken : 0;

    res.status(200).json({
      success: true,
      message: "Queue status retrieved successfully",
      data: {
        bookingId: booking.bookingId,
        bookingMongoId: booking._id,
        tokenNumber: booking.tokenNumber,
        cropType: booking.cropType,
        quantity: booking.quantity,
        bookingDate: booking.bookingDate,
        scheduledArrivalTime: booking.timeSlot,
        bookingStatus: booking.bookingStatus,
        currentStage: booking.currentStage,
        currentStageLabel: STAGE_LABELS[booking.currentStage] || booking.currentStage,
        currentQueuePosition: queuePosition,
        totalActiveInQueue: activeCentreBookings.length,
        estimatedWaitingMinutes,
        centre: centre || null,
        stages: PROCUREMENT_STAGES.map((stage, index) => ({
          key: stage,
          label: STAGE_LABELS[stage],
          order: index + 1,
          completed:
            PROCUREMENT_STAGES.indexOf(booking.currentStage) > index ||
            (booking.currentStage === "PAYMENT_RELEASED" && stage === "PAYMENT_RELEASED"),
          current: booking.currentStage === stage,
        })),
      },
    });
  } catch (error: any) {
    next(error);
  }
};

/**
 * GET /api/procurement/:bookingId/status
 * Full procurement stage progression and timestamped event timeline
 */
export const getProcurementStatus = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const user = req.user;
    if (!user) {
      res.status(401).json({ success: false, message: "Authentication required" });
      return;
    }

    const { bookingId } = req.params;
    const booking = await resolveBooking(bookingId);
    if (!booking) {
      res.status(404).json({ success: false, message: "Booking not found." });
      return;
    }

    if (user.role === "FARMER") {
      const farmer = await Farmer.findOne({ userId: user._id });
      if (!farmer || booking.farmerId.toString() !== farmer._id.toString()) {
        res.status(403).json({
          success: false,
          message: "Forbidden: You are not authorized to view this procurement status.",
        });
        return;
      }
    }

    const [centre, events, payment] = await Promise.all([
      ProcurementCentre.findById(booking.centreId),
      ProcurementEvent.find({ bookingId: booking._id }).sort({ timestamp: 1 }),
      Payment.findOne({ bookingId: booking._id }),
    ]);

    const currentIndex = PROCUREMENT_STAGES.indexOf(booking.currentStage);

    res.status(200).json({
      success: true,
      message: "Procurement status retrieved successfully",
      data: {
        booking,
        centre,
        currentStage: booking.currentStage,
        currentStageLabel: STAGE_LABELS[booking.currentStage],
        stages: PROCUREMENT_STAGES.map((stage, idx) => {
          const matchedEvent = events.find((ev) => ev.eventType === stage);
          return {
            key: stage,
            label: STAGE_LABELS[stage],
            step: idx + 1,
            completed: idx <= currentIndex,
            current: idx === currentIndex,
            timestamp: matchedEvent ? matchedEvent.timestamp : null,
            description: matchedEvent ? matchedEvent.description : null,
          };
        }),
        events,
        payment,
      },
    });
  } catch (error: any) {
    next(error);
  }
};

/**
 * PATCH /api/procurement/:bookingId/stage
 * Authorized operators/admins update procurement stage, log timestamp, create Payment, and trigger notifications
 */
export const updateProcurementStage = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const user = req.user;
    if (!user) {
      res.status(401).json({ success: false, message: "Authentication required" });
      return;
    }

    const { bookingId } = req.params;
    const {
      stage,
      description,
      actualWeightKg,
      acceptedQuantity,
      qualityGrade,
      qualityNotes,
    } = req.body;

    if (!stage || !PROCUREMENT_STAGES.includes(stage)) {
      res.status(400).json({
        success: false,
        message: `Invalid stage. Allowed stages: ${PROCUREMENT_STAGES.join(", ")}`,
      });
      return;
    }

    const booking = await resolveBooking(bookingId);
    if (!booking) {
      res.status(404).json({ success: false, message: "Booking not found." });
      return;
    }

    if (booking.bookingStatus === "CANCELLED") {
      res.status(400).json({
        success: false,
        message: "Cannot update stage for a cancelled booking.",
      });
      return;
    }

    const farmer = await Farmer.findById(booking.farmerId);
    const centre = await ProcurementCentre.findById(booking.centreId);

    booking.currentStage = stage;
    if (actualWeightKg !== undefined) booking.actualWeightKg = Number(actualWeightKg);
    if (acceptedQuantity !== undefined) booking.acceptedQuantity = Number(acceptedQuantity);
    if (qualityGrade) booking.qualityGrade = qualityGrade;
    if (qualityNotes) booking.qualityNotes = qualityNotes;

    if (stage === "PRODUCE_ACCEPTED" || stage === "PAYMENT_PROCESSING" || stage === "PAYMENT_RELEASED") {
      booking.bookingStatus = "COMPLETED";
      if (!booking.completedAt) booking.completedAt = new Date();
      if (!booking.acceptedQuantity) {
        booking.acceptedQuantity = booking.actualWeightKg
          ? Number((booking.actualWeightKg / 100).toFixed(2))
          : booking.quantity;
      }
    }

    await booking.save();

    const eventDesc =
      description ||
      `Stage updated to "${STAGE_LABELS[stage as ProcurementStage]}" for token ${booking.tokenNumber}.`;

    const event = await ProcurementEvent.create({
      farmerId: booking.farmerId,
      bookingId: booking._id,
      eventType: stage,
      stageLabel: STAGE_LABELS[stage as ProcurementStage],
      description: eventDesc,
      performedBy: user.name,
      timestamp: new Date(),
      metadata: {
        actualWeightKg: booking.actualWeightKg,
        acceptedQuantity: booking.acceptedQuantity,
        qualityGrade: booking.qualityGrade,
      },
    });

    // Manage Payment record for accepted / processing / released stages
    let payment = await Payment.findOne({ bookingId: booking._id });
    const mspInfo = getMspRateForCrop(booking.cropType);
    const finalQty = booking.acceptedQuantity || booking.quantity;
    const expectedAmount = Math.round(finalQty * mspInfo.ratePerQuintal);

    if (
      ["PRODUCE_ACCEPTED", "PAYMENT_PROCESSING", "PAYMENT_RELEASED"].includes(stage) &&
      farmer
    ) {
      const maskedAcc = farmer.toJSON().bankAccountDetails.accountNumber;
      if (!payment) {
        payment = await Payment.create({
          paymentReferenceId: `PAY-${new Date().getFullYear()}-${Math.floor(100000 + Math.random() * 900000)}`,
          procurementReferenceId: `PROC-${booking.tokenNumber}`,
          farmerId: farmer._id,
          bookingId: booking._id,
          cropType: booking.cropType,
          acceptedQuantity: finalQty,
          mspRate: mspInfo.ratePerQuintal,
          expectedPayment: expectedAmount,
          paymentStatus:
            stage === "PAYMENT_RELEASED"
              ? "RELEASED"
              : stage === "PAYMENT_PROCESSING"
                ? "PROCESSING"
                : "PENDING",
          ...(stage === "PAYMENT_RELEASED"
            ? {
                transactionReference: `UTR${Date.now().toString().slice(-8)}${Math.floor(1000 + Math.random() * 9000)}`,
                paymentDate: new Date(),
              }
            : {}),
          bankName: farmer.bankAccountDetails.bankName,
          accountNumberMasked: maskedAcc,
        });
      } else {
        payment.acceptedQuantity = finalQty;
        payment.expectedPayment = expectedAmount;
        if (stage === "PAYMENT_PROCESSING" && payment.paymentStatus === "PENDING") {
          payment.paymentStatus = "PROCESSING";
        } else if (stage === "PAYMENT_RELEASED") {
          payment.paymentStatus = "RELEASED";
          if (!payment.transactionReference) {
            payment.transactionReference = `UTR${Date.now().toString().slice(-8)}${Math.floor(1000 + Math.random() * 9000)}`;
          }
          if (!payment.paymentDate) payment.paymentDate = new Date();
        }
        await payment.save();
      }
    }

    // Trigger notification for stage change
    if (farmer) {
      const scenario = resolveSmsScenario(stage as ProcurementStage);
      if (scenario) {
        try {
          await SmsService.sendSms({
            farmerId: farmer._id,
            bookingId: booking._id,
            mobileNumber: farmer.mobileNumber,
            scenario,
            data: {
              farmerName: farmer.farmerName,
              tokenNumber: booking.tokenNumber,
              centreName: centre?.centreName || "Procurement Mandi",
              weight: booking.actualWeightKg || (booking.quantity * 100),
              quantity: booking.quantity,
              acceptedQuantity: finalQty,
              cropType: booking.cropType,
              qualityGrade: booking.qualityGrade || "A",
              grade: booking.qualityGrade === "REJECTED" ? "Rejected" : "Passed",
              amount: expectedAmount,
              utr: payment?.transactionReference,
            },
          });
        } catch (smsErr) {
          console.warn("[StageUpdate] Notification error:", smsErr);
        }
      }
    }

    res.status(200).json({
      success: true,
      message: `Procurement stage updated to ${STAGE_LABELS[stage as ProcurementStage]}`,
      data: {
        booking,
        event,
        payment,
      },
    });
  } catch (error: any) {
    next(error);
  }
};

/**
 * GET /api/procurement/history
 * Display completed and cancelled bookings for the logged-in farmer with search & filters
 */
export const getProcurementHistory = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const user = req.user;
    if (!user) {
      res.status(401).json({ success: false, message: "Authentication required" });
      return;
    }

    const farmer = await Farmer.findOne({ userId: user._id });
    if (!farmer) {
      res.status(404).json({ success: false, message: "Farmer profile not found." });
      return;
    }

    const { status = "ALL", cropType, search } = req.query;
    const filter: any = {
      farmerId: farmer._id,
      bookingStatus: { $in: ["COMPLETED", "CANCELLED"] },
    };

    if (status && status !== "ALL") {
      const upper = String(status).toUpperCase();
      if (["COMPLETED", "CANCELLED"].includes(upper)) {
        filter.bookingStatus = upper;
      }
    }

    if (cropType && cropType !== "ALL") {
      filter.cropType = new RegExp(`^${String(cropType).trim()}$`, "i");
    }

    const bookings = await Booking.find(filter)
      .populate("centreId", "code centreName location district state")
      .sort({ updatedAt: -1 });

    const payments = await Payment.find({
      bookingId: { $in: bookings.map((b) => b._id) },
    });
    const paymentByBooking = new Map(payments.map((p) => [p.bookingId.toString(), p]));

    let historyItems = bookings.map((b) => {
      const payment = paymentByBooking.get(b._id.toString());
      const centreObj = b.centreId as any;
      return {
        _id: b._id,
        bookingId: b.bookingId,
        tokenNumber: b.tokenNumber,
        cropType: b.cropType,
        quantity: b.quantity,
        acceptedQuantity: b.acceptedQuantity || b.quantity,
        centreName: centreObj?.centreName || "Procurement Centre",
        centreDistrict: centreObj?.district || "",
        bookingDate: b.bookingDate,
        timeSlot: b.timeSlot,
        completionDate: b.completedAt || b.updatedAt,
        finalStatus: b.bookingStatus,
        currentStage: b.currentStage,
        currentStageLabel: STAGE_LABELS[b.currentStage] || b.currentStage,
        paymentStatus:
          b.bookingStatus === "CANCELLED"
            ? "NOT_APPLICABLE"
            : payment?.paymentStatus || "PENDING",
        expectedPayment: payment?.expectedPayment || 0,
        paymentReferenceId: payment?.paymentReferenceId || null,
      };
    });

    if (search && String(search).trim()) {
      const term = String(search).trim().toLowerCase();
      historyItems = historyItems.filter(
        (item) =>
          item.bookingId.toLowerCase().includes(term) ||
          item.tokenNumber.toLowerCase().includes(term) ||
          item.centreName.toLowerCase().includes(term) ||
          item.cropType.toLowerCase().includes(term)
      );
    }

    res.status(200).json({
      success: true,
      message: "Procurement history retrieved successfully",
      data: historyItems,
    });
  } catch (error: any) {
    next(error);
  }
};

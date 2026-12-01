import { Request, Response, NextFunction } from "express";
import mongoose from "mongoose";
import { ProcurementCentre } from "../models/ProcurementCentre";
import { Slot } from "../models/Slot";
import { Booking, STAGE_LABELS } from "../models/Booking";
import { Farmer } from "../models/Farmer";
import { ProcurementEvent } from "../models/ProcurementEvent";
import { AuthenticatedRequest } from "../middleware/auth";
import { DEFAULT_TIME_SLOTS, seedInitialData } from "../config/seed";
import { SmsService } from "../services/smsService";

const CROP_PREFIX_MAP: Record<string, string> = {
  wheat: "WHT",
  paddy: "PDY",
  mustard: "MST",
  maize: "MZE",
  gram: "GRM",
  barley: "BRL",
};

function getTodayDateString(): string {
  return new Date().toISOString().split("T")[0];
}

async function generateUniqueTokenNumber(cropType: string): Promise<string> {
  const prefix = CROP_PREFIX_MAP[cropType.trim().toLowerCase()] || "CRP";
  for (let i = 0; i < 10; i++) {
    const num = Math.floor(1000 + Math.random() * 9000);
    const candidate = `${prefix}-${num}`;
    const exists = await Booking.exists({ tokenNumber: candidate });
    if (!exists) return candidate;
  }
  return `${prefix}-${Date.now().toString().slice(-5)}`;
}

function generateBookingCode(): string {
  const datePart = new Date().toISOString().slice(0, 10).replace(/-/g, "");
  const randPart = Math.floor(1000 + Math.random() * 9000);
  return `BKG-${datePart}-${randPart}`;
}

async function ensureSlotsForDate(centreId: mongoose.Types.ObjectId, date: string) {
  const existing = await Slot.find({ centreId, date }).sort({ timeSlot: 1 });
  if (existing.length > 0) return existing;

  const docs = DEFAULT_TIME_SLOTS.map((s) => ({
    centreId,
    date,
    timeSlot: s.timeSlot,
    maxCapacity: s.maxCapacity,
    bookedCount: 0,
    isActive: true,
  }));

  try {
    await Slot.insertMany(docs, { ordered: false });
  } catch {
    // Ignore duplicate race conditions
  }

  return Slot.find({ centreId, date }).sort({ timeSlot: 1 });
}

/**
 * GET /api/centres
 * List procurement centres with optional state/district/crop filtering
 */
export const getCentres = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    // Ensure centres exist
    const count = await ProcurementCentre.countDocuments();
    if (count === 0) {
      await seedInitialData();
    }

    const { state, district, crop } = req.query;
    const filter: any = {};
    if (state) filter.state = new RegExp(String(state).trim(), "i");
    if (district) filter.district = new RegExp(String(district).trim(), "i");
    if (crop) filter.supportedCrops = new RegExp(String(crop).trim(), "i");

    const centres = await ProcurementCentre.find(filter).sort({ centreName: 1 });

    res.status(200).json({
      success: true,
      message: "Procurement centres retrieved successfully",
      data: centres,
    });
  } catch (error: any) {
    next(error);
  }
};

/**
 * GET /api/slots/available
 * Get available booking slots for a procurement centre and date
 */
export const getAvailableSlots = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { centreId, date } = req.query;

    if (!centreId) {
      res.status(400).json({
        success: false,
        message: "centreId query parameter is required.",
      });
      return;
    }

    // Resolve centre by _id or code
    const centre = mongoose.Types.ObjectId.isValid(String(centreId))
      ? await ProcurementCentre.findById(centreId)
      : await ProcurementCentre.findOne({ code: String(centreId) });

    if (!centre) {
      res.status(404).json({
        success: false,
        message: "Procurement centre not found.",
      });
      return;
    }

    const targetDate = date ? String(date).trim() : getTodayDateString();
    if (!/^\d{4}-\d{2}-\d{2}$/.test(targetDate)) {
      res.status(400).json({
        success: false,
        message: "Invalid date format. Expected YYYY-MM-DD.",
      });
      return;
    }

    if (targetDate < getTodayDateString()) {
      res.status(400).json({
        success: false,
        message: "Cannot view or book slots for past dates.",
      });
      return;
    }

    const slots = await ensureSlotsForDate(centre._id as mongoose.Types.ObjectId, targetDate);

    res.status(200).json({
      success: true,
      message: "Available slots retrieved successfully",
      data: {
        centre,
        date: targetDate,
        slots: slots.map((s) => s.toJSON()),
      },
    });
  } catch (error: any) {
    next(error);
  }
};

/**
 * POST /api/bookings
 * Create a new procurement slot booking for the authenticated farmer
 */
export const createBooking = async (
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

    const { centreId, cropType, quantity, bookingDate, timeSlot, slotId } = req.body;

    // Resolve centre
    const centre = mongoose.Types.ObjectId.isValid(String(centreId))
      ? await ProcurementCentre.findById(centreId)
      : await ProcurementCentre.findOne({ code: String(centreId) });

    if (!centre) {
      res.status(404).json({ success: false, message: "Selected procurement centre not found." });
      return;
    }

    const cleanDate = String(bookingDate).trim();
    if (!/^\d{4}-\d{2}-\d{2}$/.test(cleanDate)) {
      res.status(400).json({ success: false, message: "bookingDate must be YYYY-MM-DD." });
      return;
    }

    if (cleanDate < getTodayDateString()) {
      res.status(400).json({
        success: false,
        message: "Cannot book a procurement slot in the past.",
      });
      return;
    }

    const cleanCrop = String(cropType).trim();
    const qtyNum = Number(quantity);
    if (isNaN(qtyNum) || qtyNum <= 0) {
      res.status(400).json({
        success: false,
        message: "Quantity must be a positive number (in quintals).",
      });
      return;
    }

    // Prevent duplicate active booking for same farmer, crop, and date
    const duplicateBooking = await Booking.findOne({
      farmerId: farmer._id,
      cropType: new RegExp(`^${cleanCrop}$`, "i"),
      bookingDate: cleanDate,
      bookingStatus: { $in: ["PENDING", "CONFIRMED", "RESCHEDULED"] },
    });

    if (duplicateBooking) {
      res.status(409).json({
        success: false,
        message: `You already have an active booking (${duplicateBooking.tokenNumber}) for ${cleanCrop} on ${cleanDate}.`,
      });
      return;
    }

    // Ensure slots exist for that date
    await ensureSlotsForDate(centre._id as mongoose.Types.ObjectId, cleanDate);

    // Find target slot and atomically reserve capacity
    const slotQuery: any = slotId
      ? { _id: slotId, centreId: centre._id, date: cleanDate, isActive: true }
      : { centreId: centre._id, date: cleanDate, timeSlot: String(timeSlot).trim(), isActive: true };

    const targetSlot = await Slot.findOne(slotQuery);
    if (!targetSlot) {
      res.status(404).json({
        success: false,
        message: "Selected time slot was not found for this centre and date.",
      });
      return;
    }

    const reservedSlot = await Slot.findOneAndUpdate(
      {
        _id: targetSlot._id,
        $expr: { $lt: ["$bookedCount", "$maxCapacity"] },
      },
      { $inc: { bookedCount: 1 } },
      { new: true }
    );

    if (!reservedSlot) {
      res.status(409).json({
        success: false,
        message: "This time slot has reached full capacity. Please select another slot.",
      });
      return;
    }

    // Update centre availableSlots summary
    await ProcurementCentre.findByIdAndUpdate(centre._id, {
      $inc: { availableSlots: -1 },
    });

    const bookingId = generateBookingCode();
    const tokenNumber = await generateUniqueTokenNumber(cleanCrop);
    const qrCodeData = JSON.stringify({
      bookingId,
      tokenNumber,
      farmerId: farmer._id.toString(),
      registrationId: farmer.registrationId,
      centreId: centre._id.toString(),
      cropType: cleanCrop,
      quantity: qtyNum,
      bookingDate: cleanDate,
      timeSlot: reservedSlot.timeSlot,
    });

    const booking = await Booking.create({
      bookingId,
      farmerId: farmer._id,
      centreId: centre._id,
      slotId: reservedSlot._id,
      cropType: cleanCrop,
      quantity: qtyNum,
      bookingDate: cleanDate,
      timeSlot: reservedSlot.timeSlot,
      bookingStatus: "CONFIRMED",
      currentStage: "BOOKING_CONFIRMED",
      tokenNumber,
      qrCodeData,
    });

    // Record initial ProcurementEvent
    await ProcurementEvent.create({
      farmerId: farmer._id,
      bookingId: booking._id,
      eventType: "BOOKING_CONFIRMED",
      stageLabel: STAGE_LABELS.BOOKING_CONFIRMED,
      description: `Slot booked at ${centre.centreName} for ${cleanDate} (${reservedSlot.timeSlot}). Token: ${tokenNumber}.`,
      performedBy: farmer.farmerName,
    });

    // Trigger Booking Confirmation SMS + In-App Notification
    try {
      await SmsService.sendSms({
        farmerId: farmer._id,
        bookingId: booking._id,
        mobileNumber: farmer.mobileNumber,
        scenario: "BOOKING_CONFIRMATION",
        data: {
          farmerName: farmer.farmerName,
          bookingId: booking.bookingId,
          tokenNumber: booking.tokenNumber,
          centreName: centre.centreName,
          bookingDate: booking.bookingDate,
          timeSlot: booking.timeSlot,
        },
      });
    } catch (smsErr) {
      console.warn("[Booking] Confirmation notification error:", smsErr);
    }

    const populated = await Booking.findById(booking._id).populate(
      "centreId",
      "code centreName location district state operatingHours"
    );

    res.status(201).json({
      success: true,
      message: "Procurement slot booked successfully",
      data: populated,
    });
  } catch (error: any) {
    next(error);
  }
};

/**
 * GET /api/bookings/my-bookings
 * Retrieve all bookings belonging to the logged-in farmer
 */
export const getMyBookings = async (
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

    const { status } = req.query;
    const filter: any = { farmerId: farmer._id };
    if (status && status !== "ALL") {
      filter.bookingStatus = String(status).toUpperCase();
    }

    const bookings = await Booking.find(filter)
      .populate("centreId", "code centreName location district state operatingHours")
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      message: "Farmer bookings retrieved successfully",
      data: bookings,
    });
  } catch (error: any) {
    next(error);
  }
};

/**
 * GET /api/bookings/:id
 * Get single booking details by _id, bookingId, or tokenNumber
 */
export const getBookingById = async (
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

    const { id } = req.params;
    const query = mongoose.Types.ObjectId.isValid(id)
      ? { _id: id }
      : { $or: [{ bookingId: id }, { tokenNumber: id.toUpperCase() }] };

    const booking = await Booking.findOne(query)
      .populate("centreId", "code centreName location district state operatingHours contactPhone")
      .populate("farmerId", "farmerName registrationId mobileNumber district state");

    if (!booking) {
      res.status(404).json({ success: false, message: "Booking not found." });
      return;
    }

    if (user.role === "FARMER") {
      const farmer = await Farmer.findOne({ userId: user._id });
      const bookingFarmerId = (booking.farmerId as any)?._id?.toString() || booking.farmerId.toString();
      if (!farmer || bookingFarmerId !== farmer._id.toString()) {
        res.status(403).json({
          success: false,
          message: "Forbidden: You are not authorized to view this booking.",
        });
        return;
      }
    }

    res.status(200).json({
      success: true,
      message: "Booking details retrieved successfully",
      data: booking,
    });
  } catch (error: any) {
    next(error);
  }
};

/**
 * PUT /api/bookings/:id/reschedule
 * Reschedule an existing booking to a new date/time slot
 */
export const rescheduleBooking = async (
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

    const { id } = req.params;
    const { bookingDate, timeSlot, slotId } = req.body;

    const query = mongoose.Types.ObjectId.isValid(id)
      ? { _id: id }
      : { $or: [{ bookingId: id }, { tokenNumber: id.toUpperCase() }] };

    const booking = await Booking.findOne(query);
    if (!booking) {
      res.status(404).json({ success: false, message: "Booking not found." });
      return;
    }

    if (booking.farmerId.toString() !== farmer._id.toString()) {
      res.status(403).json({ success: false, message: "Forbidden: Not your booking." });
      return;
    }

    if (booking.bookingStatus === "CANCELLED" || booking.bookingStatus === "COMPLETED") {
      res.status(400).json({
        success: false,
        message: `Cannot reschedule a booking that is already ${booking.bookingStatus}.`,
      });
      return;
    }

    if (booking.currentStage !== "BOOKING_CONFIRMED") {
      res.status(400).json({
        success: false,
        message: "Cannot reschedule once procurement processing has begun at the mandi.",
      });
      return;
    }

    const newDate = String(bookingDate).trim();
    if (!/^\d{4}-\d{2}-\d{2}$/.test(newDate) || newDate < getTodayDateString()) {
      res.status(400).json({
        success: false,
        message: "Please select a valid future or current YYYY-MM-DD booking date.",
      });
      return;
    }

    await ensureSlotsForDate(booking.centreId as mongoose.Types.ObjectId, newDate);

    const newSlotQuery: any = slotId
      ? { _id: slotId, centreId: booking.centreId, date: newDate, isActive: true }
      : { centreId: booking.centreId, date: newDate, timeSlot: String(timeSlot).trim(), isActive: true };

    const targetNewSlot = await Slot.findOne(newSlotQuery);
    if (!targetNewSlot) {
      res.status(404).json({ success: false, message: "Requested new slot not found." });
      return;
    }

    const reservedNewSlot = await Slot.findOneAndUpdate(
      {
        _id: targetNewSlot._id,
        $expr: { $lt: ["$bookedCount", "$maxCapacity"] },
      },
      { $inc: { bookedCount: 1 } },
      { new: true }
    );

    if (!reservedNewSlot) {
      res.status(409).json({
        success: false,
        message: "New slot is already at full capacity. Please choose another slot.",
      });
      return;
    }

    // Release old slot capacity
    if (booking.slotId) {
      await Slot.findOneAndUpdate(
        { _id: booking.slotId, bookedCount: { $gt: 0 } },
        { $inc: { bookedCount: -1 } }
      );
    }

    booking.slotId = reservedNewSlot._id as mongoose.Types.ObjectId;
    booking.bookingDate = newDate;
    booking.timeSlot = reservedNewSlot.timeSlot;
    booking.bookingStatus = "RESCHEDULED";
    await booking.save();

    const centre = await ProcurementCentre.findById(booking.centreId);

    await ProcurementEvent.create({
      farmerId: farmer._id,
      bookingId: booking._id,
      eventType: "RESCHEDULED",
      stageLabel: "Slot Rescheduled",
      description: `Booking rescheduled to ${newDate} (${reservedNewSlot.timeSlot}).`,
      performedBy: farmer.farmerName,
    });

    try {
      await SmsService.sendSms({
        farmerId: farmer._id,
        bookingId: booking._id,
        mobileNumber: farmer.mobileNumber,
        scenario: "SLOT_RESCHEDULED",
        data: {
          farmerName: farmer.farmerName,
          tokenNumber: booking.tokenNumber,
          centreName: centre?.centreName || "Procurement Mandi",
          bookingDate: newDate,
          timeSlot: reservedNewSlot.timeSlot,
        },
      });
    } catch (smsErr) {
      console.warn("[Reschedule] SMS error:", smsErr);
    }

    const populated = await Booking.findById(booking._id).populate(
      "centreId",
      "code centreName location district state"
    );

    res.status(200).json({
      success: true,
      message: "Booking rescheduled successfully",
      data: populated,
    });
  } catch (error: any) {
    next(error);
  }
};

/**
 * PATCH /api/bookings/:id/cancel
 * Cancel an active booking and restore slot capacity
 */
export const cancelBooking = async (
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

    const { id } = req.params;
    const { reason } = req.body || {};

    const query = mongoose.Types.ObjectId.isValid(id)
      ? { _id: id }
      : { $or: [{ bookingId: id }, { tokenNumber: id.toUpperCase() }] };

    const booking = await Booking.findOne(query);
    if (!booking) {
      res.status(404).json({ success: false, message: "Booking not found." });
      return;
    }

    if (booking.farmerId.toString() !== farmer._id.toString()) {
      res.status(403).json({ success: false, message: "Forbidden: Not your booking." });
      return;
    }

    if (booking.bookingStatus === "CANCELLED") {
      res.status(400).json({ success: false, message: "Booking is already cancelled." });
      return;
    }

    if (booking.bookingStatus === "COMPLETED") {
      res.status(400).json({ success: false, message: "Completed bookings cannot be cancelled." });
      return;
    }

    if (!["BOOKING_CONFIRMED", "FARMER_ARRIVED"].includes(booking.currentStage)) {
      res.status(400).json({
        success: false,
        message: "Cannot cancel booking after Gate-In has been completed.",
      });
      return;
    }

    if (booking.slotId) {
      await Slot.findOneAndUpdate(
        { _id: booking.slotId, bookedCount: { $gt: 0 } },
        { $inc: { bookedCount: -1 } }
      );
    }

    await ProcurementCentre.findByIdAndUpdate(booking.centreId, {
      $inc: { availableSlots: 1 },
    });

    booking.bookingStatus = "CANCELLED";
    booking.cancellationReason = reason ? String(reason).trim() : "Cancelled by farmer";
    await booking.save();

    const centre = await ProcurementCentre.findById(booking.centreId);

    await ProcurementEvent.create({
      farmerId: farmer._id,
      bookingId: booking._id,
      eventType: "CANCELLED",
      stageLabel: "Booking Cancelled",
      description: `Booking cancelled: ${booking.cancellationReason}`,
      performedBy: farmer.farmerName,
    });

    try {
      await SmsService.sendSms({
        farmerId: farmer._id,
        bookingId: booking._id,
        mobileNumber: farmer.mobileNumber,
        scenario: "BOOKING_CANCELLED",
        data: {
          farmerName: farmer.farmerName,
          tokenNumber: booking.tokenNumber,
          centreName: centre?.centreName || "Procurement Mandi",
        },
      });
    } catch (smsErr) {
      console.warn("[Cancel] SMS error:", smsErr);
    }

    res.status(200).json({
      success: true,
      message: "Booking cancelled successfully",
      data: booking,
    });
  } catch (error: any) {
    next(error);
  }
};

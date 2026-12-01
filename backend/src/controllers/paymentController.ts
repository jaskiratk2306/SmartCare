import { Response, NextFunction } from "express";
import mongoose from "mongoose";
import { Payment } from "../models/Payment";
import { Farmer } from "../models/Farmer";
import { AuthenticatedRequest } from "../middleware/auth";
import { MSP_RATES } from "../config/mspRates";

/**
 * GET /api/payments
 * List all MSP payments for the logged-in farmer (or filtered for operator/admin)
 */
export const getPayments = async (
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

    const filter: any = {};

    if (user.role === "FARMER") {
      const farmer = await Farmer.findOne({ userId: user._id });
      if (!farmer) {
        res.status(404).json({ success: false, message: "Farmer profile not found." });
        return;
      }
      filter.farmerId = farmer._id;
    } else if (req.query.farmerId) {
      filter.farmerId = req.query.farmerId;
    }

    const payments = await Payment.find(filter)
      .populate({
        path: "bookingId",
        select: "bookingId tokenNumber bookingDate timeSlot centreId currentStage",
        populate: { path: "centreId", select: "centreName district state" },
      })
      .sort({ createdAt: -1 });

    const totalReleased = payments
      .filter((p) => p.paymentStatus === "RELEASED")
      .reduce((sum, p) => sum + p.expectedPayment, 0);

    const totalPending = payments
      .filter((p) => p.paymentStatus === "PENDING" || p.paymentStatus === "PROCESSING")
      .reduce((sum, p) => sum + p.expectedPayment, 0);

    res.status(200).json({
      success: true,
      message: "Payments retrieved successfully",
      data: {
        summary: {
          totalPayments: payments.length,
          totalReleased,
          totalPending,
        },
        mspRates: Object.values(MSP_RATES),
        payments,
      },
    });
  } catch (error: any) {
    next(error);
  }
};

/**
 * GET /api/payments/:id
 * Retrieve single payment record by Mongo _id, paymentReferenceId, or bookingId
 */
export const getPaymentById = async (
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
      ? { $or: [{ _id: id }, { bookingId: id }] }
      : { $or: [{ paymentReferenceId: id }, { procurementReferenceId: id }] };

    const payment = await Payment.findOne(query).populate({
      path: "bookingId",
      select: "bookingId tokenNumber bookingDate timeSlot centreId",
      populate: { path: "centreId", select: "centreName district state" },
    });

    if (!payment) {
      res.status(404).json({ success: false, message: "Payment record not found." });
      return;
    }

    if (user.role === "FARMER") {
      const farmer = await Farmer.findOne({ userId: user._id });
      if (!farmer || payment.farmerId.toString() !== farmer._id.toString()) {
        res.status(403).json({
          success: false,
          message: "Forbidden: Not authorized to view this payment record.",
        });
        return;
      }
    }

    res.status(200).json({
      success: true,
      message: "Payment details retrieved successfully",
      data: payment,
    });
  } catch (error: any) {
    next(error);
  }
};

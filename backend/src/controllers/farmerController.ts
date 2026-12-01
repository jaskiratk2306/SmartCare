import { Response, NextFunction } from "express";
import mongoose from "mongoose";
import { Farmer } from "../models/Farmer";
import { User } from "../models/User";
import { Booking } from "../models/Booking";
import { Notification } from "../models/Notification";
import { Payment } from "../models/Payment";
import { AuthenticatedRequest } from "../middleware/auth";

/**
 * GET /api/farmers/profile
 * Get the logged-in farmer's profile
 */
export const getFarmerProfile = async (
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

    const farmer = await Farmer.findOne({ userId: user._id }).populate(
      "userId",
      "name email phone role isVerified createdAt"
    );
    if (!farmer) {
      res.status(404).json({
        success: false,
        message: "Farmer profile not found for this user account.",
      });
      return;
    }

    res.status(200).json({
      success: true,
      message: "Farmer profile retrieved successfully",
      data: farmer.toJSON(),
    });
  } catch (error: any) {
    next(error);
  }
};

/**
 * GET /api/farmers/details
 * Return structured farmer details, registration ID, and verification statuses
 */
export const getFarmerDetails = async (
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

    const farmer = await Farmer.findOne({ userId: user._id }).populate(
      "userId",
      "name email phone role isVerified createdAt"
    );
    if (!farmer) {
      res.status(404).json({
        success: false,
        message: "Farmer profile not found for this user account.",
      });
      return;
    }

    const safeFarmer = farmer.toJSON();

    res.status(200).json({
      success: true,
      message: "Farmer details retrieved successfully",
      data: {
        ...safeFarmer,
        email: user.email,
        phone: user.phone,
        isAccountVerified: user.isVerified,
        bankVerificationStatus: farmer.bankAccountDetails?.isVerified ? "VERIFIED" : "PENDING",
      },
    });
  } catch (error: any) {
    next(error);
  }
};

/**
 * GET /api/farmers/dashboard
 * Aggregated real-time dashboard metrics from MongoDB for the logged-in farmer
 */
export const getFarmerDashboard = async (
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
      res.status(404).json({
        success: false,
        message: "Farmer profile not found for this user account.",
      });
      return;
    }

    const [
      totalBookings,
      upcomingBooking,
      completedProcurements,
      recentNotifications,
      unreadNotificationCount,
      payments,
    ] = await Promise.all([
      Booking.countDocuments({ farmerId: farmer._id }),
      Booking.findOne({
        farmerId: farmer._id,
        bookingStatus: { $in: ["PENDING", "CONFIRMED", "RESCHEDULED"] },
      })
        .sort({ bookingDate: 1, createdAt: -1 })
        .populate("centreId", "centreName location district state"),
      Booking.countDocuments({
        farmerId: farmer._id,
        bookingStatus: "COMPLETED",
      }),
      Notification.find({ farmerId: farmer._id })
        .sort({ createdAt: -1 })
        .limit(5),
      Notification.countDocuments({ farmerId: farmer._id, isRead: false }),
      Payment.find({ farmerId: farmer._id }).sort({ createdAt: -1 }),
    ]);

    const releasedAmount = payments
      .filter((p) => p.paymentStatus === "RELEASED")
      .reduce((sum, p) => sum + p.expectedPayment, 0);
    const pendingAmount = payments
      .filter((p) => p.paymentStatus === "PENDING" || p.paymentStatus === "PROCESSING")
      .reduce((sum, p) => sum + p.expectedPayment, 0);

    const latestPayment = payments[0] || null;
    let paymentStatusLabel = "NO_PAYMENTS";
    if (latestPayment) {
      paymentStatusLabel = latestPayment.paymentStatus;
    }

    const pendingVerificationItems: string[] = [];
    if (farmer.landVerificationStatus !== "VERIFIED") pendingVerificationItems.push("Land Record");
    if (!farmer.bankAccountDetails?.isVerified) pendingVerificationItems.push("Bank Account");
    if (!user.isVerified) pendingVerificationItems.push("Account OTP");

    res.status(200).json({
      success: true,
      message: "Farmer dashboard data retrieved successfully",
      data: {
        farmer: farmer.toJSON(),
        user: user.toJSON(),
        stats: {
          totalBookings,
          completedProcurements,
          pendingVerificationCount: pendingVerificationItems.length,
          pendingVerificationItems,
          verificationStatus: farmer.verificationStatus,
          landVerificationStatus: farmer.landVerificationStatus,
          bankVerified: Boolean(farmer.bankAccountDetails?.isVerified),
          paymentStatus: paymentStatusLabel,
          releasedAmount,
          pendingAmount,
          unreadNotificationCount,
        },
        upcomingBooking,
        latestPayment,
        recentNotifications,
      },
    });
  } catch (error: any) {
    next(error);
  }
};

/**
 * PUT /api/farmers/profile
 * Update logged-in farmer's personal, address, agricultural, and bank details
 */
export const updateFarmerProfile = async (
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
      res.status(404).json({
        success: false,
        message: "Farmer profile not found for this user account.",
      });
      return;
    }

    const {
      farmerName,
      name,
      dateOfBirth,
      gender,
      address,
      state,
      district,
      village,
      pinCode,
      landRecordNumber,
      totalLandArea,
      cropDetails,
      bankAccountDetails,
    } = req.body;

    const updatedName = (farmerName || name || "").trim();
    if (updatedName) {
      farmer.farmerName = updatedName;
      await User.findByIdAndUpdate(user._id, { name: updatedName });
    }
    if (dateOfBirth !== undefined) farmer.dateOfBirth = String(dateOfBirth).trim();
    if (gender !== undefined) farmer.gender = String(gender).trim() as any;
    if (address) farmer.address = address.trim();
    if (state) farmer.state = state.trim();
    if (district) farmer.district = district.trim();
    if (village) farmer.village = village.trim();
    if (pinCode !== undefined) farmer.pinCode = String(pinCode).trim();

    if (landRecordNumber && landRecordNumber.trim() !== farmer.landRecordNumber) {
      const existingLand = await Farmer.findOne({
        landRecordNumber: landRecordNumber.trim(),
        _id: { $ne: farmer._id },
      });
      if (existingLand) {
        res.status(409).json({
          success: false,
          message: `Land record number '${landRecordNumber}' is already registered with another farmer.`,
        });
        return;
      }
      farmer.landRecordNumber = landRecordNumber.trim();
      farmer.landVerificationStatus = "PENDING";
      farmer.verificationStatus = "PENDING";
    }

    if (totalLandArea !== undefined && !isNaN(Number(totalLandArea))) {
      farmer.totalLandArea = Number(totalLandArea);
    }

    if (cropDetails && Array.isArray(cropDetails)) {
      farmer.cropDetails = cropDetails;
    }

    if (bankAccountDetails && typeof bankAccountDetails === "object") {
      const incomingAcc = String(bankAccountDetails.accountNumber || "").trim();
      const hasNewUnmaskedAccount = incomingAcc.length > 0 && !incomingAcc.includes("*");

      const accountChanged =
        hasNewUnmaskedAccount && incomingAcc !== farmer.bankAccountDetails.accountNumber;
      const ifscChanged =
        bankAccountDetails.ifscCode &&
        bankAccountDetails.ifscCode.trim().toUpperCase() !== farmer.bankAccountDetails.ifscCode;

      farmer.bankAccountDetails = {
        accountNumber: hasNewUnmaskedAccount
          ? incomingAcc
          : farmer.bankAccountDetails.accountNumber,
        ifscCode: bankAccountDetails.ifscCode
          ? bankAccountDetails.ifscCode.trim().toUpperCase()
          : farmer.bankAccountDetails.ifscCode,
        bankName: bankAccountDetails.bankName
          ? bankAccountDetails.bankName.trim()
          : farmer.bankAccountDetails.bankName,
        accountHolderName: bankAccountDetails.accountHolderName
          ? bankAccountDetails.accountHolderName.trim()
          : farmer.bankAccountDetails.accountHolderName,
        isVerified: accountChanged || ifscChanged ? false : farmer.bankAccountDetails.isVerified,
      };
    }

    await farmer.save();

    res.status(200).json({
      success: true,
      message: "Farmer profile updated successfully",
      data: farmer.toJSON(),
    });
  } catch (error: any) {
    next(error);
  }
};

/**
 * GET /api/farmers/:id
 * Retrieve authorized farmer information
 * Only accessible by OPERATOR, ADMIN, or the farmer themselves
 */
export const getFarmerById = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { id } = req.params;
    const currentUser = req.user;

    if (!currentUser) {
      res.status(401).json({ success: false, message: "Authentication required" });
      return;
    }

    if (!mongoose.Types.ObjectId.isValid(id)) {
      res.status(400).json({ success: false, message: `Invalid Farmer ID: ${id}` });
      return;
    }

    const farmer = await Farmer.findOne({
      $or: [{ _id: id }, { userId: id }],
    }).populate("userId", "name email phone role isVerified");

    if (!farmer) {
      res.status(404).json({ success: false, message: "Farmer not found" });
      return;
    }

    if (
      currentUser.role === "FARMER" &&
      farmer.userId._id.toString() !== currentUser._id.toString()
    ) {
      res.status(403).json({
        success: false,
        message: "Forbidden: You are not authorized to view another farmer's profile.",
      });
      return;
    }

    res.status(200).json({
      success: true,
      message: "Farmer details retrieved successfully",
      data: farmer.toJSON(),
    });
  } catch (error: any) {
    next(error);
  }
};

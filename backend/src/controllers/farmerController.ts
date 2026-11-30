import { Response, NextFunction } from "express";
import mongoose from "mongoose";
import { Farmer } from "../models/Farmer";
import { User } from "../models/User";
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

    const farmer = await Farmer.findOne({ userId: user._id }).populate("userId", "name email phone role isVerified");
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
 * PUT /api/farmers/profile
 * Update logged-in farmer's profile information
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
      address,
      state,
      district,
      village,
      cropDetails,
      bankAccountDetails,
    } = req.body;

    if (farmerName) {
      farmer.farmerName = farmerName.trim();
      await User.findByIdAndUpdate(user._id, { name: farmerName.trim() });
    }
    if (address) farmer.address = address.trim();
    if (state) farmer.state = state.trim();
    if (district) farmer.district = district.trim();
    if (village) farmer.village = village.trim();
    if (cropDetails && Array.isArray(cropDetails)) farmer.cropDetails = cropDetails;
    if (bankAccountDetails) {
      farmer.bankAccountDetails = {
        ...farmer.bankAccountDetails,
        ...bankAccountDetails,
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

    // Try finding by Farmer _id or userId
    const farmer = await Farmer.findOne({
      $or: [{ _id: id }, { userId: id }],
    }).populate("userId", "name email phone role isVerified");

    if (!farmer) {
      res.status(404).json({ success: false, message: "Farmer not found" });
      return;
    }

    // Authorization check: If user is FARMER, they can only view their own profile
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

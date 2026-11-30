import { Response, NextFunction } from "express";
import mongoose from "mongoose";
import { Notification } from "../models/Notification";
import { SmsService, SmsScenario } from "../services/smsService";
import { IvrService, IvrLanguage } from "../services/ivrService";
import { AuthenticatedRequest } from "../middleware/auth";

/**
 * POST /api/notifications/sms
 * Trigger an SMS notification to a farmer
 */
export const triggerSmsNotification = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { farmerId, mobileNumber, scenario, data, customMessage } = req.body;

    const result = await SmsService.sendSms({
      farmerId,
      mobileNumber,
      scenario: scenario as SmsScenario,
      data,
      customMessage,
    });

    res.status(200).json({
      success: true,
      message: "SMS notification sent successfully",
      data: {
        notificationId: result.notification._id,
        recipient: mobileNumber,
        message: result.notification.message,
        providerResult: result.providerResult,
      },
    });
  } catch (error: any) {
    next(error);
  }
};

/**
 * POST /api/notifications/ivr
 * Trigger an IVR voice call to a farmer
 */
export const triggerIvrCall = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { farmerId, mobileNumber, language = "hi", type, data } = req.body;

    const result = await IvrService.makeIvrCall({
      farmerId,
      mobileNumber,
      language: language as IvrLanguage,
      type,
      data,
    });

    res.status(200).json({
      success: true,
      message: "IVR voice notification completed successfully",
      data: {
        notificationId: result.notification._id,
        recipient: mobileNumber,
        languageUsed: language,
        providerResult: result.providerResult,
      },
    });
  } catch (error: any) {
    next(error);
  }
};

/**
 * GET /api/notifications/history/:farmerId?
 * Retrieve notification history for a farmer from MongoDB
 */
export const getNotificationHistory = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { farmerId } = req.params;
    const query: any = {};

    if (farmerId) {
      if (!mongoose.Types.ObjectId.isValid(farmerId)) {
        res.status(400).json({ success: false, message: "Invalid Farmer ID" });
        return;
      }
      query.farmerId = farmerId;
    } else if (req.user && req.user.role === "FARMER") {
      // Find Farmer record for logged in user
      const { Farmer } = await import("../models/Farmer");
      const farmer = await Farmer.findOne({ userId: req.user._id });
      if (farmer) query.farmerId = farmer._id;
    }

    const notifications = await Notification.find(query)
      .sort({ createdAt: -1 })
      .limit(50);

    res.status(200).json({
      success: true,
      message: "Notification history retrieved",
      data: {
        total: notifications.length,
        notifications,
      },
    });
  } catch (error: any) {
    next(error);
  }
};

import { Response, NextFunction } from "express";
import mongoose from "mongoose";
import { Notification } from "../models/Notification";
import { Farmer } from "../models/Farmer";
import { SmsService, SmsScenario } from "../services/smsService";
import { IvrService, IvrLanguage } from "../services/ivrService";
import { AuthenticatedRequest } from "../middleware/auth";

/**
 * GET /api/notifications
 * List notifications and unread count for the authenticated farmer
 */
export const getMyNotifications = async (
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

    const query: any = {};
    if (user.role === "FARMER") {
      const farmer = await Farmer.findOne({ userId: user._id });
      if (!farmer) {
        res.status(404).json({ success: false, message: "Farmer profile not found." });
        return;
      }
      query.farmerId = farmer._id;
    } else if (req.query.farmerId && mongoose.Types.ObjectId.isValid(String(req.query.farmerId))) {
      query.farmerId = req.query.farmerId;
    }

    const unreadFilter = { ...query, isRead: false };
    if (req.query.unreadOnly === "true") {
      query.isRead = false;
    }
    if (req.query.type && req.query.type !== "ALL") {
      query.notificationType = String(req.query.type).toUpperCase();
    }

    const [notifications, unreadCount] = await Promise.all([
      Notification.find(query).sort({ createdAt: -1 }).limit(100),
      Notification.countDocuments(unreadFilter),
    ]);

    res.status(200).json({
      success: true,
      message: "Notifications retrieved successfully",
      data: {
        total: notifications.length,
        unreadCount,
        notifications,
      },
    });
  } catch (error: any) {
    next(error);
  }
};

/**
 * PATCH /api/notifications/:id/read
 * Mark a specific notification as read
 */
export const markNotificationAsRead = async (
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
    if (!mongoose.Types.ObjectId.isValid(id)) {
      res.status(400).json({ success: false, message: "Invalid notification ID" });
      return;
    }

    const notification = await Notification.findById(id);
    if (!notification) {
      res.status(404).json({ success: false, message: "Notification not found" });
      return;
    }

    if (user.role === "FARMER") {
      const farmer = await Farmer.findOne({ userId: user._id });
      if (!farmer || notification.farmerId.toString() !== farmer._id.toString()) {
        res.status(403).json({
          success: false,
          message: "Forbidden: Not authorized to modify this notification",
        });
        return;
      }
    }

    notification.isRead = true;
    notification.readAt = new Date();
    await notification.save();

    res.status(200).json({
      success: true,
      message: "Notification marked as read",
      data: notification,
    });
  } catch (error: any) {
    next(error);
  }
};

/**
 * PATCH /api/notifications/read-all
 * Mark all notifications as read for the logged-in farmer
 */
export const markAllNotificationsAsRead = async (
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

    const result = await Notification.updateMany(
      { farmerId: farmer._id, isRead: false },
      { $set: { isRead: true, readAt: new Date() } }
    );

    res.status(200).json({
      success: true,
      message: "All notifications marked as read",
      data: {
        modifiedCount: result.modifiedCount,
      },
    });
  } catch (error: any) {
    next(error);
  }
};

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
    const { farmerId, bookingId, mobileNumber, scenario, data, customMessage, customTitle } = req.body;

    const result = await SmsService.sendSms({
      farmerId,
      bookingId,
      mobileNumber,
      scenario: scenario as SmsScenario,
      data,
      customMessage,
      customTitle,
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
    const { farmerId, bookingId, mobileNumber, language = "hi", type, data } = req.body;

    const result = await IvrService.makeIvrCall({
      farmerId,
      bookingId,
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
      const farmer = await Farmer.findOne({ userId: req.user._id });
      if (farmer) query.farmerId = farmer._id;
    }

    const notifications = await Notification.find(query).sort({ createdAt: -1 }).limit(50);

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

import { Router } from "express";
import { body } from "express-validator";
import {
  getMyNotifications,
  markNotificationAsRead,
  markAllNotificationsAsRead,
  triggerSmsNotification,
  triggerIvrCall,
  getNotificationHistory,
} from "../controllers/notificationController";
import { authenticateJWT } from "../middleware/auth";
import { validateRequest } from "../middleware/validate";

const router = Router();

// Protected farmer notification inbox endpoints
router.get("/", authenticateJWT, getMyNotifications);
router.patch("/read-all", authenticateJWT, markAllNotificationsAsRead);
router.patch("/:id/read", authenticateJWT, markNotificationAsRead);

// SMS trigger endpoint
router.post(
  "/sms",
  [
    body("farmerId").notEmpty().withMessage("farmerId is required"),
    body("mobileNumber")
      .matches(/^[0-9]{10}$/)
      .withMessage("Valid 10-digit mobileNumber is required"),
    body("scenario").notEmpty().withMessage("scenario is required"),
  ],
  validateRequest,
  triggerSmsNotification
);

// IVR trigger endpoint
router.post(
  "/ivr",
  [
    body("farmerId").notEmpty().withMessage("farmerId is required"),
    body("mobileNumber")
      .matches(/^[0-9]{10}$/)
      .withMessage("Valid 10-digit mobileNumber is required"),
    body("type").notEmpty().withMessage("type is required (e.g. BOOKING_STATUS, PROCUREMENT_STATUS)"),
  ],
  validateRequest,
  triggerIvrCall
);

// Notification history (JWT protected)
router.get("/history/:farmerId?", authenticateJWT, getNotificationHistory);

export default router;

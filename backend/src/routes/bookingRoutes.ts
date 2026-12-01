import { Router } from "express";
import { body } from "express-validator";
import {
  createBooking,
  getMyBookings,
  getBookingById,
  rescheduleBooking,
  cancelBooking,
} from "../controllers/bookingController";
import { authenticateJWT, authorizeRoles } from "../middleware/auth";
import { validateRequest } from "../middleware/validate";

const router = Router();

router.use(authenticateJWT);

const createBookingValidation = [
  body("centreId").notEmpty().withMessage("Procurement centre is required"),
  body("cropType").trim().notEmpty().withMessage("Crop type is required"),
  body("quantity")
    .isFloat({ gt: 0 })
    .withMessage("Expected crop quantity must be greater than 0 quintals"),
  body("bookingDate")
    .matches(/^\d{4}-\d{2}-\d{2}$/)
    .withMessage("Booking date must be in YYYY-MM-DD format"),
  body("timeSlot").optional().trim().notEmpty(),
];

const rescheduleValidation = [
  body("bookingDate")
    .matches(/^\d{4}-\d{2}-\d{2}$/)
    .withMessage("New booking date must be in YYYY-MM-DD format"),
];

router.post("/", authorizeRoles("FARMER"), createBookingValidation, validateRequest, createBooking);
router.get("/my-bookings", authorizeRoles("FARMER"), getMyBookings);
router.get("/:id", getBookingById);
router.put(
  "/:id/reschedule",
  authorizeRoles("FARMER"),
  rescheduleValidation,
  validateRequest,
  rescheduleBooking
);
router.patch("/:id/cancel", authorizeRoles("FARMER"), cancelBooking);

export default router;

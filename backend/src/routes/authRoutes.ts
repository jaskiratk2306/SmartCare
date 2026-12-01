import { Router } from "express";
import { body } from "express-validator";
import {
  registerFarmer,
  login,
  getCurrentUser,
  logout,
  verifyAccountOtp,
  forgotPassword,
  resetPassword,
} from "../controllers/authController";
import { authenticateJWT } from "../middleware/auth";
import { authLimiter } from "../middleware/rateLimiter";
import { validateRequest } from "../middleware/validate";

const router = Router();

const registerValidation = [
  body("name").trim().notEmpty().withMessage("Full name is required"),
  body("email").isEmail().withMessage("Valid email address is required").normalizeEmail(),
  body("phone")
    .matches(/^[0-9]{10}$/)
    .withMessage("Mobile number must be a valid 10-digit number"),
  body("password")
    .isLength({ min: 6 })
    .withMessage("Password must be at least 6 characters long"),
  body("address").trim().notEmpty().withMessage("Full address is required"),
  body("state").trim().notEmpty().withMessage("State is required"),
  body("district").trim().notEmpty().withMessage("District is required"),
  body("village").trim().notEmpty().withMessage("Village is required"),
  body("pinCode")
    .optional({ values: "falsy" })
    .matches(/^[0-9]{6}$/)
    .withMessage("PIN code must be a 6-digit number"),
  body("landRecordNumber").trim().notEmpty().withMessage("Land record / Khasra number is required"),
  body("bankAccountDetails").isObject().withMessage("Bank account details are required"),
  body("bankAccountDetails.accountNumber")
    .trim()
    .notEmpty()
    .withMessage("Bank account number is required"),
  body("bankAccountDetails.ifscCode")
    .trim()
    .isLength({ min: 11, max: 11 })
    .withMessage("IFSC code must be exactly 11 characters"),
  body("bankAccountDetails.bankName").trim().notEmpty().withMessage("Bank name is required"),
  body("bankAccountDetails.accountHolderName")
    .trim()
    .notEmpty()
    .withMessage("Account holder name is required"),
];

const loginValidation = [body("password").notEmpty().withMessage("Password is required")];

router.post("/register", authLimiter, registerValidation, validateRequest, registerFarmer);
router.post("/login", authLimiter, loginValidation, validateRequest, login);
router.post("/verify", authLimiter, verifyAccountOtp);
router.post("/forgot-password", authLimiter, forgotPassword);
router.post("/reset-password", authLimiter, resetPassword);
router.get("/me", authenticateJWT, getCurrentUser);
router.post("/logout", logout);

export default router;

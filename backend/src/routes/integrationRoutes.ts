import { Router } from "express";
import { body } from "express-validator";
import { verifyLandRecord } from "../controllers/agencyController";
import { verifyBankAccount, getMspPaymentStatus } from "../controllers/bankingController";
import { validateRequest } from "../middleware/validate";

const router = Router();

// ── Agency Integrations ──
router.post(
  "/agency/verify-land",
  [
    body("landRecordNumber").trim().notEmpty().withMessage("landRecordNumber is required"),
    body("farmerName").trim().notEmpty().withMessage("farmerName is required"),
    body("state").trim().notEmpty().withMessage("state is required"),
    body("district").trim().notEmpty().withMessage("district is required"),
    body("village").trim().notEmpty().withMessage("village is required"),
  ],
  validateRequest,
  verifyLandRecord
);

// ── Banking Integrations ──
router.post(
  "/banking/verify-account",
  [
    body("accountNumber").trim().notEmpty().withMessage("accountNumber is required"),
    body("ifscCode").trim().notEmpty().withMessage("ifscCode is required"),
    body("bankName").trim().notEmpty().withMessage("bankName is required"),
    body("accountHolderName").trim().notEmpty().withMessage("accountHolderName is required"),
  ],
  validateRequest,
  verifyBankAccount
);

router.get("/banking/msp-status/:bookingId?", getMspPaymentStatus);

export default router;

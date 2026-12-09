import { Router } from "express";
import { getPayments, getPaymentById } from "../controllers/paymentController";
import { authenticateJWT } from "../middleware/auth";

const router = Router();

router.use(authenticateJWT);

router.get("/", getPayments);
router.get("/:id", getPaymentById);

export default router;

import { Router } from "express";
import { getQueueStatus } from "../controllers/procurementController";
import { authenticateJWT } from "../middleware/auth";

const router = Router();

router.use(authenticateJWT);

router.get("/:bookingId", getQueueStatus);

export default router;

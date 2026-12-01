import { Router } from "express";
import {
  getProcurementStatus,
  updateProcurementStage,
  getProcurementHistory,
} from "../controllers/procurementController";
import { authenticateJWT, authorizeRoles } from "../middleware/auth";

const router = Router();

router.use(authenticateJWT);

// Must come before /:bookingId routes
router.get("/history", authorizeRoles("FARMER", "OPERATOR", "ADMIN"), getProcurementHistory);

router.get("/:bookingId/status", getProcurementStatus);
router.patch(
  "/:bookingId/stage",
  authorizeRoles("OPERATOR", "ADMIN"),
  updateProcurementStage
);

export default router;

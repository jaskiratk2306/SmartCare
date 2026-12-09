import { Router } from "express";
import { getAvailableSlots } from "../controllers/bookingController";

const router = Router();

router.get("/available", getAvailableSlots);

export default router;

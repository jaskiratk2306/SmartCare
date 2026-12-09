import { Router } from "express";
import { getCentres } from "../controllers/bookingController";

const router = Router();

router.get("/", getCentres);

export default router;

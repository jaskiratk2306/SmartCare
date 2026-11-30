import { Router } from "express";
import { body } from "express-validator";
import {
  getFarmerProfile,
  updateFarmerProfile,
  getFarmerById,
} from "../controllers/farmerController";
import { authenticateJWT, authorizeRoles } from "../middleware/auth";
import { validateRequest } from "../middleware/validate";

const router = Router();

const updateValidation = [
  body("cropDetails")
    .optional()
    .isArray()
    .withMessage("Crop details must be an array of crop items"),
  body("bankAccountDetails.ifscCode")
    .optional()
    .isLength({ min: 11, max: 11 })
    .withMessage("IFSC code must be 11 characters"),
];

// All farmer routes require authentication
router.use(authenticateJWT);

// Authenticated farmer's own profile routes
router.get("/profile", authorizeRoles("FARMER"), getFarmerProfile);
router.put("/profile", authorizeRoles("FARMER"), updateValidation, validateRequest, updateFarmerProfile);

// Get farmer details by ID (authorized for FARMER themselves, OPERATOR, or ADMIN)
router.get("/:id", getFarmerById);

export default router;

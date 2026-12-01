import { Router } from "express";
import { body } from "express-validator";
import {
  getFarmerProfile,
  getFarmerDetails,
  getFarmerDashboard,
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
  body("pinCode")
    .optional({ values: "falsy" })
    .matches(/^[0-9]{6}$/)
    .withMessage("PIN code must be 6 digits"),
  body("bankAccountDetails.ifscCode")
    .optional()
    .isLength({ min: 11, max: 11 })
    .withMessage("IFSC code must be 11 characters"),
];

router.use(authenticateJWT);

router.get("/profile", authorizeRoles("FARMER"), getFarmerProfile);
router.put("/profile", authorizeRoles("FARMER"), updateValidation, validateRequest, updateFarmerProfile);
router.get("/details", authorizeRoles("FARMER"), getFarmerDetails);
router.get("/dashboard", authorizeRoles("FARMER"), getFarmerDashboard);

router.get("/:id", getFarmerById);

export default router;

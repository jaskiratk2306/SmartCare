import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import { User, IUser } from "../models/User";
import { Farmer } from "../models/Farmer";
import { config } from "../config/env";
import { AuthenticatedRequest } from "../middleware/auth";
import { SmsService } from "../services/smsService";

// Helper to generate JWT token
export const generateToken = (user: IUser): string => {
  return jwt.sign(
    {
      userId: user._id.toString(),
      role: user.role,
      email: user.email,
    },
    config.jwtSecret,
    {
      expiresIn: config.jwtExpiresIn as any,
    }
  );
};

// Existing mock operators & officers demo fallback for unified compatibility
const DEMO_CREDENTIALS: Record<string, { role: "operator" | "officer"; centreId?: string; centreName?: string }> = {
  op1: { role: "operator", centreId: "centre-1", centreName: "Mandi Centre Ludhiana" },
  op2: { role: "operator", centreId: "centre-2", centreName: "Mandi Centre Amritsar" },
  op3: { role: "operator", centreId: "centre-3", centreName: "Mandi Centre Patiala" },
  officer1: { role: "officer" },
  officer2: { role: "officer" },
};

/**
 * POST /api/auth/register
 * Register a new farmer and create both User and Farmer records
 */
export const registerFarmer = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const {
      name,
      email,
      phone,
      password,
      address,
      state,
      district,
      village,
      landRecordNumber,
      cropDetails = [],
      bankAccountDetails,
    } = req.body;

    // Check duplicate email
    const existingEmail = await User.findOne({ email: email.toLowerCase().trim() });
    if (existingEmail) {
      res.status(409).json({
        success: false,
        message: "Email is already registered. Please login or use a different email.",
      });
      return;
    }

    // Check duplicate phone / mobile
    const existingPhone = await User.findOne({ phone: phone.trim() });
    if (existingPhone) {
      res.status(409).json({
        success: false,
        message: "Phone number is already registered. Please login or use a different phone number.",
      });
      return;
    }

    // Check duplicate land record
    const existingLand = await Farmer.findOne({ landRecordNumber: landRecordNumber.trim() });
    if (existingLand) {
      res.status(409).json({
        success: false,
        message: `Land record number '${landRecordNumber}' is already registered with another farmer account.`,
      });
      return;
    }

    // 1. Create User
    const user = new User({
      name: name.trim(),
      email: email.toLowerCase().trim(),
      phone: phone.trim(),
      password, // hashed by User model pre-save hook
      role: "FARMER",
      isVerified: false,
    });
    await user.save();

    // 2. Create Farmer profile
    const farmer = new Farmer({
      userId: user._id,
      farmerName: name.trim(),
      mobileNumber: phone.trim(),
      address: address.trim(),
      state: state.trim(),
      district: district.trim(),
      village: village.trim(),
      landRecordNumber: landRecordNumber.trim(),
      cropDetails,
      bankAccountDetails,
      verificationStatus: "PENDING",
    });
    await farmer.save();

    // 3. Generate JWT Token
    const token = generateToken(user);

    // 4. Send Welcome SMS notification
    try {
      await SmsService.sendSms({
        farmerId: farmer._id,
        mobileNumber: farmer.mobileNumber,
        scenario: "REGISTRATION_SUCCESS",
        data: {
          farmerName: farmer.farmerName,
        },
      });
    } catch (smsErr) {
      console.warn("[Register] Welcome SMS notification error:", smsErr);
    }

    res.status(201).json({
      success: true,
      message: "Farmer registered successfully",
      data: {
        token,
        user: user.toJSON(),
        farmer: farmer.toJSON(),
      },
    });
  } catch (error: any) {
    next(error);
  }
};

/**
 * POST /api/auth/login
 * Authenticate using email or phone and password
 */
export const login = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { email, phone, username, identifier, password } = req.body;
    const loginIdentifier = (email || phone || username || identifier || "").trim();

    if (!loginIdentifier || !password) {
      res.status(400).json({
        success: false,
        message: "Identifier (email, phone, or username) and password are required.",
      });
      return;
    }

    // 1. Check if database user exists (by email, phone, or name)
    const user = await User.findOne({
      $or: [
        { email: loginIdentifier.toLowerCase() },
        { phone: loginIdentifier },
        { name: loginIdentifier },
      ],
    }).select("+password");

    if (user) {
      const isMatch = await user.comparePassword(password);
      if (!isMatch) {
        res.status(401).json({
          success: false,
          message: "Invalid credentials. Password does not match.",
        });
        return;
      }

      const token = generateToken(user);
      const farmer = user.role === "FARMER" ? await Farmer.findOne({ userId: user._id }) : null;

      res.status(200).json({
        success: true,
        message: "Login successful",
        data: {
          token,
          role: user.role.toLowerCase(),
          username: user.name,
          user: user.toJSON(),
          ...(farmer ? { farmer: farmer.toJSON() } : {}),
        },
      });
      return;
    }

    // 2. Demo fallback for existing frontend mock operator / officer accounts
    const demoUser = DEMO_CREDENTIALS[loginIdentifier];
    if (demoUser && password === "password") {
      const mockToken = `smartcare-jwt-${loginIdentifier}-${Date.now()}`;
      res.status(200).json({
        success: true,
        message: "Login successful (Demo Operator/Officer Account)",
        data: {
          token: mockToken,
          role: demoUser.role,
          username: loginIdentifier,
          centreId: demoUser.centreId,
          centreName: demoUser.centreName,
        },
      });
      return;
    }

    res.status(401).json({
      success: false,
      message: "Invalid credentials. User not found.",
    });
  } catch (error: any) {
    next(error);
  }
};

/**
 * GET /api/auth/me
 * Retrieve profile of currently authenticated user
 */
export const getCurrentUser = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({
        success: false,
        message: "Authentication required",
      });
      return;
    }

    let farmer = null;
    if (req.user.role === "FARMER") {
      farmer = await Farmer.findOne({ userId: req.user._id });
    }

    res.status(200).json({
      success: true,
      message: "Current user profile retrieved",
      data: {
        user: req.user.toJSON(),
        ...(farmer ? { farmer: farmer.toJSON() } : {}),
      },
    });
  } catch (error: any) {
    next(error);
  }
};

/**
 * POST /api/auth/logout
 * Acknowledge user logout
 */
export const logout = async (
  _req: Request,
  res: Response
): Promise<void> => {
  res.status(200).json({
    success: true,
    message: "Logged out successfully",
  });
};

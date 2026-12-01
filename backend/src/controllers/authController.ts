import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import { User, IUser } from "../models/User";
import { Farmer } from "../models/Farmer";
import { config } from "../config/env";
import { AuthenticatedRequest } from "../middleware/auth";
import { SmsService } from "../services/smsService";

export const generateToken = (user: IUser, rememberMe = false): string => {
  return jwt.sign(
    {
      userId: user._id.toString(),
      role: user.role,
      email: user.email,
    },
    config.jwtSecret,
    {
      expiresIn: (rememberMe ? "7d" : config.jwtExpiresIn) as any,
    }
  );
};

const STAFF_CENTRE_META: Record<
  string,
  { role: "operator" | "officer"; centreId?: string; centreName?: string }
> = {
  op1: { role: "operator", centreId: "centre-1", centreName: "Mandi Centre Ludhiana" },
  op2: { role: "operator", centreId: "centre-2", centreName: "Mandi Centre Amritsar" },
  op3: { role: "operator", centreId: "centre-3", centreName: "Mandi Centre Patiala" },
  officer1: { role: "officer" },
  officer2: { role: "officer" },
};

/**
 * POST /api/auth/register
 * Register a new farmer with personal, address, agricultural, and bank details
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
      confirmPassword,
      dateOfBirth = "",
      gender = "",
      address,
      state,
      district,
      village,
      pinCode = "",
      landRecordNumber,
      totalLandArea,
      cropType,
      expectedQuantity,
      cropDetails,
      bankAccountDetails,
    } = req.body;

    if (confirmPassword !== undefined && password !== confirmPassword) {
      res.status(400).json({
        success: false,
        message: "Password and Confirm Password do not match.",
      });
      return;
    }

    const cleanEmail = email.toLowerCase().trim();
    const cleanPhone = phone.trim();
    const cleanLand = landRecordNumber.trim();

    const existingEmail = await User.findOne({ email: cleanEmail });
    if (existingEmail) {
      res.status(409).json({
        success: false,
        message: "Email is already registered. Please login or use a different email.",
      });
      return;
    }

    const existingPhone = await User.findOne({ phone: cleanPhone });
    if (existingPhone) {
      res.status(409).json({
        success: false,
        message: "Phone number is already registered. Please login or use a different phone number.",
      });
      return;
    }

    const existingLand = await Farmer.findOne({ landRecordNumber: cleanLand });
    if (existingLand) {
      res.status(409).json({
        success: false,
        message: `Land record number '${cleanLand}' is already registered with another farmer account.`,
      });
      return;
    }

    // Configurable account verification
    const requiresOtp = config.requireVerification;
    const otpCode = requiresOtp
      ? String(Math.floor(100000 + Math.random() * 900000))
      : undefined;

    const user = new User({
      name: name.trim(),
      email: cleanEmail,
      phone: cleanPhone,
      password,
      role: "FARMER",
      isVerified: !requiresOtp,
      ...(otpCode
        ? {
            verificationCode: otpCode,
            verificationCodeExpires: new Date(Date.now() + 30 * 60 * 1000),
          }
        : {}),
    });
    await user.save();

    const resolvedCrops =
      Array.isArray(cropDetails) && cropDetails.length > 0
        ? cropDetails
        : cropType
          ? [
              {
                cropType: String(cropType).trim(),
                acreage: Number(totalLandArea) || 1,
                estimatedYield: Number(expectedQuantity) || 0,
                season: "Rabi 2026",
              },
            ]
          : [];

    const resolvedLandArea =
      Number(totalLandArea) ||
      resolvedCrops.reduce((acc, c) => acc + (Number(c.acreage) || 0), 0);

    const farmer = new Farmer({
      userId: user._id,
      farmerName: name.trim(),
      mobileNumber: cleanPhone,
      dateOfBirth: String(dateOfBirth || "").trim(),
      gender: String(gender || "").trim(),
      address: address.trim(),
      state: state.trim(),
      district: district.trim(),
      village: village.trim(),
      pinCode: String(pinCode || "").trim(),
      landRecordNumber: cleanLand,
      totalLandArea: resolvedLandArea,
      cropDetails: resolvedCrops,
      bankAccountDetails,
      verificationStatus: "PENDING",
      landVerificationStatus: "PENDING",
    });
    await farmer.save();

    const token = generateToken(user);

    // Send Welcome SMS + In-App notification
    try {
      await SmsService.sendSms({
        farmerId: farmer._id,
        mobileNumber: farmer.mobileNumber,
        scenario: "REGISTRATION_SUCCESS",
        data: {
          farmerName: farmer.farmerName,
          registrationId: farmer.registrationId,
        },
      });
      if (otpCode) {
        SmsService.dispatchMockSms(
          farmer.mobileNumber,
          `SmartCare Verification OTP: ${otpCode}. Valid for 30 minutes.`
        );
      }
    } catch (smsErr) {
      console.warn("[Register] Welcome SMS notification error:", smsErr);
    }

    res.status(201).json({
      success: true,
      message: requiresOtp
        ? "Farmer registered successfully. Please verify your mobile/email OTP before logging in."
        : "Farmer registered successfully",
      data: {
        token,
        requiresVerification: requiresOtp,
        user: user.toJSON(),
        farmer: farmer.toJSON(),
      },
    });
  } catch (error: any) {
    next(error);
  }
};

/**
 * POST /api/auth/verify
 * Verify mobile/email OTP when REQUIRE_VERIFICATION=true
 */
export const verifyAccountOtp = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { identifier, email, phone, otp } = req.body;
    const lookup = (identifier || email || phone || "").trim();

    if (!lookup || !otp) {
      res.status(400).json({
        success: false,
        message: "Email or mobile number and OTP code are required.",
      });
      return;
    }

    const user = await User.findOne({
      $or: [{ email: lookup.toLowerCase() }, { phone: lookup }],
    }).select("+verificationCode +verificationCodeExpires");

    if (!user) {
      res.status(404).json({ success: false, message: "User account not found." });
      return;
    }

    if (user.isVerified) {
      res.status(200).json({ success: true, message: "Account is already verified." });
      return;
    }

    if (
      !user.verificationCode ||
      user.verificationCode !== String(otp).trim() ||
      (user.verificationCodeExpires && user.verificationCodeExpires < new Date())
    ) {
      res.status(400).json({
        success: false,
        message: "Invalid or expired verification OTP.",
      });
      return;
    }

    user.isVerified = true;
    user.verificationCode = undefined;
    user.verificationCodeExpires = undefined;
    await user.save();

    res.status(200).json({
      success: true,
      message: "Account verified successfully. You may now log in.",
      data: { user: user.toJSON() },
    });
  } catch (error: any) {
    next(error);
  }
};

/**
 * POST /api/auth/login
 * Authenticate using email, mobile number, or username and password
 */
export const login = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { email, phone, username, identifier, password, rememberMe } = req.body;
    const loginIdentifier = (email || phone || username || identifier || "").trim();

    if (!loginIdentifier || !password) {
      res.status(400).json({
        success: false,
        message: "Email, mobile number, or username and password are required.",
      });
      return;
    }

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

      if (user.role === "FARMER" && config.requireVerification && !user.isVerified) {
        res.status(403).json({
          success: false,
          message: "Account not verified. Please complete OTP verification before logging in.",
          code: "VERIFICATION_REQUIRED",
        });
        return;
      }

      const token = generateToken(user, Boolean(rememberMe));
      const farmer = user.role === "FARMER" ? await Farmer.findOne({ userId: user._id }) : null;
      const staffMeta = STAFF_CENTRE_META[user.name];

      res.status(200).json({
        success: true,
        message: "Login successful",
        data: {
          token,
          role: staffMeta ? staffMeta.role : user.role.toLowerCase(),
          username: user.name,
          ...(staffMeta?.centreId ? { centreId: staffMeta.centreId } : {}),
          ...(staffMeta?.centreName ? { centreName: staffMeta.centreName } : {}),
          user: user.toJSON(),
          ...(farmer ? { farmer: farmer.toJSON() } : {}),
        },
      });
      return;
    }

    // Fallback for demo staff accounts if not yet seeded
    const demoUser = STAFF_CENTRE_META[loginIdentifier];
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
      message: "Invalid credentials. No account found matching that email or mobile number.",
    });
  } catch (error: any) {
    next(error);
  }
};

/**
 * POST /api/auth/forgot-password
 * Generate a simulated password reset code via mock SMS
 */
export const forgotPassword = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { identifier, email, phone } = req.body;
    const lookup = (identifier || email || phone || "").trim();

    if (!lookup) {
      res.status(400).json({
        success: false,
        message: "Please provide your registered email or mobile number.",
      });
      return;
    }

    const user = await User.findOne({
      $or: [{ email: lookup.toLowerCase() }, { phone: lookup }],
    });

    if (!user) {
      res.status(404).json({
        success: false,
        message: "No account found with that email or mobile number.",
      });
      return;
    }

    const resetCode = String(Math.floor(100000 + Math.random() * 900000));
    user.resetPasswordToken = resetCode;
    user.resetPasswordExpires = new Date(Date.now() + 15 * 60 * 1000);
    await user.save();

    SmsService.dispatchMockSms(
      user.phone,
      `SmartCare Password Reset OTP: ${resetCode}. Valid for 15 minutes. Do not share with anyone.`
    );

    res.status(200).json({
      success: true,
      message: "Password reset OTP has been sent to your registered mobile number.",
      data: {
        maskedPhone: `******${user.phone.slice(-4)}`,
        ...(config.nodeEnv !== "production" ? { demoResetOtp: resetCode } : {}),
      },
    });
  } catch (error: any) {
    next(error);
  }
};

/**
 * POST /api/auth/reset-password
 * Verify reset OTP and update user password
 */
export const resetPassword = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { identifier, email, phone, otp, newPassword } = req.body;
    const lookup = (identifier || email || phone || "").trim();

    if (!lookup || !otp || !newPassword) {
      res.status(400).json({
        success: false,
        message: "Identifier, reset OTP, and new password are required.",
      });
      return;
    }

    if (String(newPassword).length < 6) {
      res.status(400).json({
        success: false,
        message: "New password must be at least 6 characters long.",
      });
      return;
    }

    const user = await User.findOne({
      $or: [{ email: lookup.toLowerCase() }, { phone: lookup }],
    }).select("+resetPasswordToken +resetPasswordExpires +password");

    if (
      !user ||
      !user.resetPasswordToken ||
      user.resetPasswordToken !== String(otp).trim() ||
      (user.resetPasswordExpires && user.resetPasswordExpires < new Date())
    ) {
      res.status(400).json({
        success: false,
        message: "Invalid or expired password reset OTP.",
      });
      return;
    }

    user.password = newPassword; // Pre-save hook hashes with bcrypt
    user.resetPasswordToken = undefined;
    user.resetPasswordExpires = undefined;
    await user.save();

    res.status(200).json({
      success: true,
      message: "Password updated successfully. You can now log in with your new password.",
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
export const logout = async (_req: Request, res: Response): Promise<void> => {
  res.status(200).json({
    success: true,
    message: "Logged out successfully",
  });
};

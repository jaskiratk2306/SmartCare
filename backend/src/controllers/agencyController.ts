import { Request, Response, NextFunction } from "express";
import { LandRecordService } from "../integrations/agency/landRecordService";
import { Farmer } from "../models/Farmer";
import { SmsService } from "../services/smsService";

/**
 * POST /api/integrations/agency/verify-land
 * Land record verification endpoint with simulated state land registry
 */
export const verifyLandRecord = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { landRecordNumber, farmerName, state, district, village, farmerId } = req.body;

    const result = await LandRecordService.verifyLandRecord({
      landRecordNumber,
      farmerName,
      state,
      district,
      village,
    });

    // If farmerId was provided and verification succeeded, update farmer record
    if (farmerId) {
      const farmer = await Farmer.findById(farmerId);
      if (farmer) {
        if (result.verified) {
          farmer.landVerificationStatus = "VERIFIED";
          farmer.landVerificationRef = result.referenceId;
          farmer.verificationStatus = "VERIFIED";
          await farmer.save();

          try {
            await SmsService.sendSms({
              farmerId: farmer._id,
              mobileNumber: farmer.mobileNumber,
              scenario: "ACCOUNT_VERIFIED",
              data: { farmerName: farmer.farmerName },
            });
          } catch (e) {
            console.warn("[Agency] Failed to send verification SMS:", e);
          }
        } else {
          farmer.landVerificationStatus = "REJECTED";
          await farmer.save();
        }
      }
    }

    res.status(200).json({
      success: result.verified,
      message: result.message,
      data: result,
    });
  } catch (error: any) {
    next(error);
  }
};

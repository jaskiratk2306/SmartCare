import { Request, Response, NextFunction } from "express";
import { BankService } from "../integrations/banking/bankService";
import { Farmer } from "../models/Farmer";

/**
 * POST /api/integrations/banking/verify-account
 * Bank account verification endpoint via simulated penny-drop and PFMS
 */
export const verifyBankAccount = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { accountNumber, ifscCode, bankName, accountHolderName, farmerId } = req.body;

    let resolvedAccountNumber = accountNumber;
    const farmer = farmerId ? await Farmer.findById(farmerId) : null;
    if (farmer && (!resolvedAccountNumber || String(resolvedAccountNumber).includes("*"))) {
      resolvedAccountNumber = farmer.bankAccountDetails.accountNumber;
    }

    const result = await BankService.verifyAccount({
      accountNumber: resolvedAccountNumber,
      ifscCode,
      bankName,
      accountHolderName,
    });

    if (result.verified && farmer) {
      farmer.bankAccountDetails.isVerified = true;
      await farmer.save();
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

/**
 * GET /api/integrations/banking/msp-status/:bookingId?
 * Query simulated MSP payment disbursement status
 */
export const getMspPaymentStatus = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { bookingId } = req.params;
    const { tokenNumber, farmerName, quantityQuintals, crop } = req.query;

    const result = await BankService.getMspPaymentStatus({
      bookingId: bookingId || (req.query.bookingId as string),
      tokenNumber: tokenNumber as string,
      farmerName: farmerName as string,
      quantityQuintals: quantityQuintals ? parseFloat(quantityQuintals as string) : undefined,
      crop: crop as string,
    });

    res.status(200).json({
      success: true,
      message: "MSP payment status retrieved",
      data: result,
    });
  } catch (error: any) {
    next(error);
  }
};

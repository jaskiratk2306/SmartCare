import { v4 as uuidv4 } from "uuid";

export interface BankVerificationRequest {
  accountNumber: string;
  ifscCode: string;
  bankName: string;
  accountHolderName: string;
}

export interface BankVerificationResult {
  verified: boolean;
  status: "ACTIVE" | "INVALID_IFSC" | "ACCOUNT_NOT_FOUND" | "NAME_MISMATCH";
  message: string;
  transactionReference: string;
  pennyDropSuccess: boolean;
  verifiedAt: string;
  maskedAccount: string;
}

export interface MspPaymentStatusResult {
  bookingId?: string;
  tokenNumber?: string;
  farmerId?: string;
  paymentStatus: "PROCESSED" | "INITIATED" | "PENDING" | "FAILED";
  amount: number;
  currency: string;
  utrNumber?: string;
  bankName: string;
  accountNumberMasked: string;
  beneficiaryName: string;
  processedAt?: string;
  disbursementMode: "PFMS_DBT" | "NEFT" | "RTGS";
}

/**
 * Mock Public Financial Management System (PFMS) & Core Banking Verification Service
 * Simulates penny-drop verification and direct benefit transfer (DBT) MSP disbursements.
 */
export class BankService {
  /**
   * Verify bank account and IFSC details via simulated penny drop
   */
  public static async verifyAccount(data: BankVerificationRequest): Promise<BankVerificationResult> {
    const { accountNumber, ifscCode, bankName, accountHolderName } = data;
    const refId = `PFMS-TXN-${uuidv4().substring(0, 8).toUpperCase()}`;
    const timestamp = new Date().toISOString();

    const cleanAcc = String(accountNumber).trim();
    const cleanIfsc = String(ifscCode).trim().toUpperCase();
    const masked =
      cleanAcc.length > 4
        ? "*".repeat(cleanAcc.length - 4) + cleanAcc.slice(-4)
        : cleanAcc;

    // Simulate invalid IFSC
    if (cleanIfsc.length !== 11 || !/^[A-Z]{4}0[A-Z0-9]{6}$/.test(cleanIfsc)) {
      return {
        verified: false,
        status: "INVALID_IFSC",
        message: `IFSC code '${cleanIfsc}' is invalid or does not correspond to an RBI-registered branch.`,
        transactionReference: refId,
        pennyDropSuccess: false,
        verifiedAt: timestamp,
        maskedAccount: masked,
      };
    }

    // Simulate rejection cases
    if (cleanAcc.startsWith("0000") || cleanAcc.toUpperCase().startsWith("INVALID")) {
      return {
        verified: false,
        status: "ACCOUNT_NOT_FOUND",
        message: `Bank account number '${masked}' was not found at ${bankName}.`,
        transactionReference: refId,
        pennyDropSuccess: false,
        verifiedAt: timestamp,
        maskedAccount: masked,
      };
    }

    if (accountHolderName.trim().toUpperCase().startsWith("MISMATCH")) {
      return {
        verified: false,
        status: "NAME_MISMATCH",
        message: `Account found, but beneficiary name registered at bank does not match '${accountHolderName}'.`,
        transactionReference: refId,
        pennyDropSuccess: false,
        verifiedAt: timestamp,
        maskedAccount: masked,
      };
    }

    // Successful penny drop & PFMS verification
    return {
      verified: true,
      status: "ACTIVE",
      message: "Bank account and IFSC verified successfully via PFMS simulated penny-drop.",
      transactionReference: refId,
      pennyDropSuccess: true,
      verifiedAt: timestamp,
      maskedAccount: masked,
    };
  }

  /**
   * Query simulated MSP payment disbursement status
   */
  public static async getMspPaymentStatus(query: {
    bookingId?: string;
    tokenNumber?: string;
    farmerName?: string;
    quantityQuintals?: number;
    crop?: string;
  }): Promise<MspPaymentStatusResult> {
    const ratePerQuintal: Record<string, number> = {
      wheat: 2275,
      paddy: 2203,
      mustard: 5650,
      default: 2200,
    };

    const cropKey = (query.crop || "wheat").toLowerCase();
    const rate = ratePerQuintal[cropKey] || ratePerQuintal.default;
    const qty = query.quantityQuintals || 25;
    const totalAmount = qty * rate;

    const utr = `UTR${Date.now().toString().slice(-8)}${Math.floor(1000 + Math.random() * 9000)}`;

    return {
      bookingId: query.bookingId || "BKG-SAMPLE-001",
      tokenNumber: query.tokenNumber || "WHT-0001",
      farmerId: query.farmerName ? `FARMER-${query.farmerName}` : "FARMER-SAMPLE",
      paymentStatus: "PROCESSED",
      amount: totalAmount,
      currency: "INR",
      utrNumber: utr,
      bankName: "State Bank of India",
      accountNumberMasked: "******4321",
      beneficiaryName: query.farmerName || "Registered Farmer",
      processedAt: new Date().toISOString(),
      disbursementMode: "PFMS_DBT",
    };
  }
}

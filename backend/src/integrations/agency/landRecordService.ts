import { v4 as uuidv4 } from "uuid";

export interface LandVerificationRequest {
  landRecordNumber: string;
  farmerName: string;
  state: string;
  district: string;
  village: string;
}

export interface LandVerificationResult {
  verified: boolean;
  status: "VERIFIED" | "REJECTED" | "RECORD_NOT_FOUND" | "NAME_MISMATCH";
  message: string;
  referenceId: string;
  verifiedAt: string;
  landDetails?: {
    khasraNumber: string;
    khatauniNumber: string;
    registeredOwner: string;
    totalAreaAcres: number;
    cultivableAreaAcres: number;
    cropClassification: string;
    soilType: string;
  };
}

/**
 * Mock Government Land Record Verification Service (e.g., Bhulekh, Jamabandi, Dharani)
 * Modular architecture to allow direct integration with state land record portals.
 */
export class LandRecordService {
  /**
   * Verify farmer land record details against simulated state land registries
   */
  public static async verifyLandRecord(
    data: LandVerificationRequest
  ): Promise<LandVerificationResult> {
    const { landRecordNumber, farmerName, state, district, village } = data;
    const refId = `LR-VERIF-${uuidv4().substring(0, 8).toUpperCase()}`;
    const timestamp = new Date().toISOString();

    // 1. Simulate rejection test cases
    if (!landRecordNumber || landRecordNumber.trim().toUpperCase().startsWith("INVALID")) {
      return {
        verified: false,
        status: "RECORD_NOT_FOUND",
        message: `Land record number '${landRecordNumber}' could not be located in ${district}, ${state} registry.`,
        referenceId: refId,
        verifiedAt: timestamp,
      };
    }

    if (landRecordNumber.trim().toUpperCase().startsWith("MISMATCH")) {
      return {
        verified: false,
        status: "NAME_MISMATCH",
        message: `Record found for ${landRecordNumber}, but registered owner name does not match '${farmerName}'.`,
        referenceId: refId,
        verifiedAt: timestamp,
        landDetails: {
          khasraNumber: "102/4",
          khatauniNumber: "45",
          registeredOwner: "Other Registered Owner",
          totalAreaAcres: 3.5,
          cultivableAreaAcres: 3.0,
          cropClassification: "Agricultural - Single Crop",
          soilType: "Alluvial",
        },
      };
    }

    // 2. Successful verification simulation
    return {
      verified: true,
      status: "VERIFIED",
      message: `Land ownership verified successfully with state registry for ${village}, ${district}, ${state}.`,
      referenceId: refId,
      verifiedAt: timestamp,
      landDetails: {
        khasraNumber: `${landRecordNumber}-KH1`,
        khatauniNumber: "78/1",
        registeredOwner: farmerName,
        totalAreaAcres: 5.2,
        cultivableAreaAcres: 4.8,
        cropClassification: "Agricultural - Multi-crop irrigated",
        soilType: "Loam / Alluvial",
      },
    };
  }
}

/**
 * Configurable Minimum Support Price (MSP) rates (INR per Quintal)
 * Based on Government of India CACP / Dept. of Agriculture official MSP schedules.
 */
export interface MspRateInfo {
  cropType: string;
  ratePerQuintal: number;
  season: string;
  marketingYear: string;
}

export const MSP_RATES: Record<string, MspRateInfo> = {
  wheat: {
    cropType: "Wheat",
    ratePerQuintal: 2275,
    season: "Rabi",
    marketingYear: "2025-26",
  },
  paddy: {
    cropType: "Paddy (Common)",
    ratePerQuintal: 2300,
    season: "Kharif",
    marketingYear: "2025-26",
  },
  mustard: {
    cropType: "Rapeseed & Mustard",
    ratePerQuintal: 5650,
    season: "Rabi",
    marketingYear: "2025-26",
  },
  maize: {
    cropType: "Maize",
    ratePerQuintal: 2225,
    season: "Kharif",
    marketingYear: "2025-26",
  },
  gram: {
    cropType: "Gram (Chana)",
    ratePerQuintal: 5440,
    season: "Rabi",
    marketingYear: "2025-26",
  },
  barley: {
    cropType: "Barley",
    ratePerQuintal: 1850,
    season: "Rabi",
    marketingYear: "2025-26",
  },
};

export function getMspRateForCrop(cropType: string): MspRateInfo {
  const key = (cropType || "").trim().toLowerCase();
  return (
    MSP_RATES[key] || {
      cropType: cropType || "Other",
      ratePerQuintal: 2200,
      season: "Rabi",
      marketingYear: "2025-26",
    }
  );
}

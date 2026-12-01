import mongoose, { Document, Schema, Model } from "mongoose";

export interface ICropDetail {
  cropType: string;
  acreage?: number;
  estimatedYield?: number;
  season?: string;
}

export interface IBankAccountDetails {
  accountNumber: string;
  ifscCode: string;
  bankName: string;
  accountHolderName: string;
  isVerified?: boolean;
}

export interface IFarmer extends Document {
  userId: mongoose.Types.ObjectId;
  registrationId: string;
  farmerName: string;
  mobileNumber: string;
  dateOfBirth?: string;
  gender?: "Male" | "Female" | "Other" | "";
  address: string;
  state: string;
  district: string;
  village: string;
  pinCode?: string;
  landRecordNumber: string;
  totalLandArea: number;
  cropDetails: ICropDetail[];
  bankAccountDetails: IBankAccountDetails;
  verificationStatus: "PENDING" | "VERIFIED" | "REJECTED";
  landVerificationStatus: "PENDING" | "VERIFIED" | "REJECTED";
  landVerificationRef?: string;
  createdAt: Date;
  updatedAt: Date;
  toJSON(): any;
}

const CropDetailSchema = new Schema<ICropDetail>(
  {
    cropType: { type: String, required: true, trim: true },
    acreage: { type: Number, default: 0 },
    estimatedYield: { type: Number, default: 0 },
    season: { type: String, default: "Rabi 2026", trim: true },
  },
  { _id: false }
);

const BankAccountSchema = new Schema<IBankAccountDetails>(
  {
    accountNumber: { type: String, required: true, trim: true },
    ifscCode: { type: String, required: true, trim: true, uppercase: true },
    bankName: { type: String, required: true, trim: true },
    accountHolderName: { type: String, required: true, trim: true },
    isVerified: { type: Boolean, default: false },
  },
  { _id: false }
);

const FarmerSchema = new Schema<IFarmer>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true,
      index: true,
    },
    registrationId: {
      type: String,
      unique: true,
      trim: true,
      index: true,
      default: () =>
        `SC-FRM-${new Date().getFullYear()}-${Math.floor(100000 + Math.random() * 900000)}`,
    },
    farmerName: {
      type: String,
      required: [true, "Farmer name is required"],
      trim: true,
    },
    mobileNumber: {
      type: String,
      required: [true, "Mobile number is required"],
      unique: true,
      trim: true,
      index: true,
    },
    dateOfBirth: {
      type: String,
      trim: true,
      default: "",
    },
    gender: {
      type: String,
      enum: ["Male", "Female", "Other", ""],
      default: "",
    },
    address: {
      type: String,
      required: [true, "Address is required"],
      trim: true,
    },
    state: {
      type: String,
      required: [true, "State is required"],
      trim: true,
    },
    district: {
      type: String,
      required: [true, "District is required"],
      trim: true,
    },
    village: {
      type: String,
      required: [true, "Village is required"],
      trim: true,
    },
    pinCode: {
      type: String,
      trim: true,
      default: "",
    },
    landRecordNumber: {
      type: String,
      required: [true, "Land record number is required"],
      unique: true,
      trim: true,
      index: true,
    },
    totalLandArea: {
      type: Number,
      default: 0,
      min: [0, "Total land area cannot be negative"],
    },
    cropDetails: {
      type: [CropDetailSchema],
      default: [],
    },
    bankAccountDetails: {
      type: BankAccountSchema,
      required: true,
    },
    verificationStatus: {
      type: String,
      enum: ["PENDING", "VERIFIED", "REJECTED"],
      default: "PENDING",
      index: true,
    },
    landVerificationStatus: {
      type: String,
      enum: ["PENDING", "VERIFIED", "REJECTED"],
      default: "PENDING",
    },
    landVerificationRef: {
      type: String,
      trim: true,
    },
  },
  {
    timestamps: true,
  }
);

// Mask sensitive bank account number when converting to JSON
FarmerSchema.methods.toJSON = function () {
  const obj = this.toObject();
  if (obj.bankAccountDetails && obj.bankAccountDetails.accountNumber) {
    const rawAcc = String(obj.bankAccountDetails.accountNumber);
    const visibleLength = Math.min(4, rawAcc.length);
    const masked =
      "*".repeat(Math.max(0, rawAcc.length - visibleLength)) + rawAcc.slice(-visibleLength);
    obj.bankAccountDetails.accountNumber = masked;
  }
  delete obj.__v;
  return obj;
};

export const Farmer: Model<IFarmer> =
  mongoose.models.Farmer || mongoose.model<IFarmer>("Farmer", FarmerSchema);

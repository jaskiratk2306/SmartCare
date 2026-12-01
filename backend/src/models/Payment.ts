import mongoose, { Document, Schema, Model } from "mongoose";

export type PaymentStatusType = "PENDING" | "PROCESSING" | "RELEASED" | "FAILED";

export interface IPayment extends Document {
  paymentReferenceId: string;
  procurementReferenceId: string;
  farmerId: mongoose.Types.ObjectId;
  bookingId: mongoose.Types.ObjectId;
  cropType: string;
  acceptedQuantity: number; // in quintals
  mspRate: number; // INR per quintal
  expectedPayment: number; // INR
  paymentStatus: PaymentStatusType;
  transactionReference?: string;
  bankName: string;
  accountNumberMasked: string;
  paymentDate?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const PaymentSchema = new Schema<IPayment>(
  {
    paymentReferenceId: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      index: true,
    },
    procurementReferenceId: {
      type: String,
      required: true,
      trim: true,
      index: true,
    },
    farmerId: {
      type: Schema.Types.ObjectId,
      ref: "Farmer",
      required: true,
      index: true,
    },
    bookingId: {
      type: Schema.Types.ObjectId,
      ref: "Booking",
      required: true,
      unique: true,
      index: true,
    },
    cropType: {
      type: String,
      required: true,
      trim: true,
    },
    acceptedQuantity: {
      type: Number,
      required: true,
      min: 0,
    },
    mspRate: {
      type: Number,
      required: true,
      min: 0,
    },
    expectedPayment: {
      type: Number,
      required: true,
      min: 0,
    },
    paymentStatus: {
      type: String,
      enum: ["PENDING", "PROCESSING", "RELEASED", "FAILED"],
      default: "PENDING",
      index: true,
    },
    transactionReference: {
      type: String,
      trim: true,
    },
    bankName: {
      type: String,
      required: true,
      trim: true,
    },
    accountNumberMasked: {
      type: String,
      required: true,
      trim: true,
    },
    paymentDate: {
      type: Date,
    },
  },
  {
    timestamps: true,
  }
);

PaymentSchema.index({ farmerId: 1, createdAt: -1 });

export const Payment: Model<IPayment> =
  mongoose.models.Payment || mongoose.model<IPayment>("Payment", PaymentSchema);

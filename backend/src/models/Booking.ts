import mongoose, { Document, Schema, Model } from "mongoose";

export type BookingStatus =
  | "PENDING"
  | "CONFIRMED"
  | "RESCHEDULED"
  | "CANCELLED"
  | "COMPLETED";

export type ProcurementStage =
  | "BOOKING_CONFIRMED"
  | "FARMER_ARRIVED"
  | "GATE_IN_COMPLETED"
  | "WEIGHMENT_IN_PROGRESS"
  | "QUALITY_INSPECTION"
  | "PRODUCE_ACCEPTED"
  | "PAYMENT_PROCESSING"
  | "PAYMENT_RELEASED";

export const PROCUREMENT_STAGES: ProcurementStage[] = [
  "BOOKING_CONFIRMED",
  "FARMER_ARRIVED",
  "GATE_IN_COMPLETED",
  "WEIGHMENT_IN_PROGRESS",
  "QUALITY_INSPECTION",
  "PRODUCE_ACCEPTED",
  "PAYMENT_PROCESSING",
  "PAYMENT_RELEASED",
];

export const STAGE_LABELS: Record<ProcurementStage, string> = {
  BOOKING_CONFIRMED: "Booking Confirmed",
  FARMER_ARRIVED: "Farmer Arrived",
  GATE_IN_COMPLETED: "Gate-In Completed",
  WEIGHMENT_IN_PROGRESS: "Weighment in Progress",
  QUALITY_INSPECTION: "Quality Inspection",
  PRODUCE_ACCEPTED: "Produce Accepted",
  PAYMENT_PROCESSING: "Payment Processing",
  PAYMENT_RELEASED: "Payment Released",
};

export interface IBooking extends Document {
  bookingId: string;
  farmerId: mongoose.Types.ObjectId;
  centreId: mongoose.Types.ObjectId;
  slotId?: mongoose.Types.ObjectId;
  cropType: string;
  quantity: number;
  bookingDate: string; // YYYY-MM-DD
  timeSlot: string;
  bookingStatus: BookingStatus;
  currentStage: ProcurementStage;
  tokenNumber: string;
  qrCodeData: string;
  actualWeightKg?: number;
  acceptedQuantity?: number;
  qualityGrade?: "A" | "B" | "C" | "REJECTED";
  qualityNotes?: string;
  completedAt?: Date;
  cancellationReason?: string;
  createdAt: Date;
  updatedAt: Date;
}

const BookingSchema = new Schema<IBooking>(
  {
    bookingId: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      index: true,
    },
    farmerId: {
      type: Schema.Types.ObjectId,
      ref: "Farmer",
      required: true,
      index: true,
    },
    centreId: {
      type: Schema.Types.ObjectId,
      ref: "ProcurementCentre",
      required: true,
      index: true,
    },
    slotId: {
      type: Schema.Types.ObjectId,
      ref: "Slot",
      index: true,
    },
    cropType: {
      type: String,
      required: true,
      trim: true,
    },
    quantity: {
      type: Number,
      required: true,
      min: [0.1, "Quantity must be greater than zero"],
    },
    bookingDate: {
      type: String,
      required: true,
      index: true,
    },
    timeSlot: {
      type: String,
      required: true,
      trim: true,
    },
    bookingStatus: {
      type: String,
      enum: ["PENDING", "CONFIRMED", "RESCHEDULED", "CANCELLED", "COMPLETED"],
      default: "CONFIRMED",
      index: true,
    },
    currentStage: {
      type: String,
      enum: PROCUREMENT_STAGES,
      default: "BOOKING_CONFIRMED",
      index: true,
    },
    tokenNumber: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      index: true,
    },
    qrCodeData: {
      type: String,
      required: true,
    },
    actualWeightKg: {
      type: Number,
    },
    acceptedQuantity: {
      type: Number,
    },
    qualityGrade: {
      type: String,
      enum: ["A", "B", "C", "REJECTED"],
    },
    qualityNotes: {
      type: String,
      trim: true,
    },
    completedAt: {
      type: Date,
    },
    cancellationReason: {
      type: String,
      trim: true,
    },
  },
  {
    timestamps: true,
  }
);

BookingSchema.index({ farmerId: 1, bookingStatus: 1, bookingDate: 1 });
BookingSchema.index({ centreId: 1, bookingDate: 1, bookingStatus: 1 });

export const Booking: Model<IBooking> =
  mongoose.models.Booking || mongoose.model<IBooking>("Booking", BookingSchema);

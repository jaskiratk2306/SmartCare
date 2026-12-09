import mongoose, { Document, Schema, Model } from "mongoose";

export interface IProcurementCentre extends Document {
  code: string;
  centreName: string;
  location: string;
  district: string;
  state: string;
  capacity: number;
  availableSlots: number;
  supportedCrops: string[];
  operatingHours: string;
  contactPhone: string;
  createdAt: Date;
  updatedAt: Date;
}

const ProcurementCentreSchema = new Schema<IProcurementCentre>(
  {
    code: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      index: true,
    },
    centreName: {
      type: String,
      required: [true, "Centre name is required"],
      trim: true,
      index: true,
    },
    location: {
      type: String,
      required: [true, "Location is required"],
      trim: true,
    },
    district: {
      type: String,
      required: [true, "District is required"],
      trim: true,
      index: true,
    },
    state: {
      type: String,
      required: [true, "State is required"],
      trim: true,
    },
    capacity: {
      type: Number,
      required: [true, "Capacity is required"],
      min: [1, "Capacity must be at least 1"],
      default: 40,
    },
    availableSlots: {
      type: Number,
      default: 40,
    },
    supportedCrops: {
      type: [String],
      default: ["Wheat", "Paddy", "Mustard"],
    },
    operatingHours: {
      type: String,
      default: "08:00 AM - 06:00 PM",
    },
    contactPhone: {
      type: String,
      default: "1800-180-1551",
    },
  },
  {
    timestamps: true,
  }
);

export const ProcurementCentre: Model<IProcurementCentre> =
  mongoose.models.ProcurementCentre ||
  mongoose.model<IProcurementCentre>("ProcurementCentre", ProcurementCentreSchema);

import mongoose, { Document, Schema, Model } from "mongoose";

export interface IProcurementCentre extends Document {
  centreName: string;
  location: string;
  district: string;
  state: string;
  capacity: number; // e.g. max tokens/quintals per day
  availableSlots: number;
  createdAt: Date;
  updatedAt: Date;
}

const ProcurementCentreSchema = new Schema<IProcurementCentre>(
  {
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
      default: 50,
    },
    availableSlots: {
      type: Number,
      default: 50,
    },
  },
  {
    timestamps: true,
  }
);

export const ProcurementCentre: Model<IProcurementCentre> =
  mongoose.models.ProcurementCentre ||
  mongoose.model<IProcurementCentre>("ProcurementCentre", ProcurementCentreSchema);

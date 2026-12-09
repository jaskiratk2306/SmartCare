import mongoose, { Document, Schema, Model } from "mongoose";
import { ProcurementStage, PROCUREMENT_STAGES } from "./Booking";

export type ProcurementEventType =
  | ProcurementStage
  | "GATE_IN"
  | "WEIGHMENT"
  | "QUALITY_CHECK"
  | "ACCEPTED"
  | "CANCELLED"
  | "RESCHEDULED";

export interface IProcurementEvent extends Document {
  farmerId: mongoose.Types.ObjectId;
  bookingId: mongoose.Types.ObjectId;
  eventType: ProcurementEventType;
  stageLabel: string;
  description: string;
  performedBy?: string;
  timestamp: Date;
  metadata?: Record<string, any>;
  createdAt: Date;
  updatedAt: Date;
}

const ProcurementEventSchema = new Schema<IProcurementEvent>(
  {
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
      index: true,
    },
    eventType: {
      type: String,
      enum: [
        ...PROCUREMENT_STAGES,
        "GATE_IN",
        "WEIGHMENT",
        "QUALITY_CHECK",
        "ACCEPTED",
        "CANCELLED",
        "RESCHEDULED",
      ],
      required: true,
      index: true,
    },
    stageLabel: {
      type: String,
      required: true,
      trim: true,
    },
    description: {
      type: String,
      required: true,
      trim: true,
    },
    performedBy: {
      type: String,
      trim: true,
      default: "System",
    },
    timestamp: {
      type: Date,
      default: Date.now,
      index: true,
    },
    metadata: {
      type: Schema.Types.Mixed,
      default: {},
    },
  },
  {
    timestamps: true,
  }
);

ProcurementEventSchema.index({ bookingId: 1, timestamp: 1 });

export const ProcurementEvent: Model<IProcurementEvent> =
  mongoose.models.ProcurementEvent ||
  mongoose.model<IProcurementEvent>("ProcurementEvent", ProcurementEventSchema);

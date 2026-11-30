import mongoose, { Document, Schema, Model } from "mongoose";

export type ProcurementEventType =
  | "GATE_IN"
  | "WEIGHMENT"
  | "QUALITY_CHECK"
  | "ACCEPTED"
  | "PAYMENT_RELEASED";

export interface IProcurementEvent extends Document {
  farmerId: mongoose.Types.ObjectId;
  bookingId: mongoose.Types.ObjectId;
  eventType: ProcurementEventType;
  description: string;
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
      enum: ["GATE_IN", "WEIGHMENT", "QUALITY_CHECK", "ACCEPTED", "PAYMENT_RELEASED"],
      required: true,
      index: true,
    },
    description: {
      type: String,
      required: true,
      trim: true,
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

export const ProcurementEvent: Model<IProcurementEvent> =
  mongoose.models.ProcurementEvent ||
  mongoose.model<IProcurementEvent>("ProcurementEvent", ProcurementEventSchema);

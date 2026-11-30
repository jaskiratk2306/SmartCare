import mongoose, { Document, Schema, Model } from "mongoose";

export type BookingStatus = "PENDING" | "CONFIRMED" | "COMPLETED" | "CANCELLED";

export interface IBooking extends Document {
  farmerId: mongoose.Types.ObjectId;
  centreId: mongoose.Types.ObjectId;
  cropType: string;
  quantity: number; // in quintals
  bookingDate: Date;
  timeSlot: string; // e.g. "09:00 - 10:00"
  bookingStatus: BookingStatus;
  tokenNumber: string; // e.g. "WHT-0101"
  createdAt: Date;
  updatedAt: Date;
}

const BookingSchema = new Schema<IBooking>(
  {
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
      type: Date,
      required: true,
    },
    timeSlot: {
      type: String,
      required: true,
      trim: true,
    },
    bookingStatus: {
      type: String,
      enum: ["PENDING", "CONFIRMED", "COMPLETED", "CANCELLED"],
      default: "CONFIRMED",
      index: true,
    },
    tokenNumber: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      index: true,
    },
  },
  {
    timestamps: true,
  }
);

export const Booking: Model<IBooking> =
  mongoose.models.Booking || mongoose.model<IBooking>("Booking", BookingSchema);

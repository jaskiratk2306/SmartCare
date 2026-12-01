import mongoose, { Document, Schema, Model } from "mongoose";

export type NotificationType = "IN_APP" | "SMS" | "IVR";
export type NotificationStatus = "QUEUED" | "SENT" | "DELIVERED" | "FAILED";
export type NotificationCategory =
  | "REGISTRATION"
  | "VERIFICATION"
  | "BOOKING_CONFIRMED"
  | "BOOKING_RESCHEDULED"
  | "BOOKING_CANCELLED"
  | "REMINDER"
  | "GATE_IN"
  | "WEIGHMENT"
  | "QUALITY_CHECK"
  | "ACCEPTED"
  | "PAYMENT_RELEASED"
  | "STAGE_UPDATE"
  | "GENERAL";

export interface INotification extends Document {
  farmerId: mongoose.Types.ObjectId;
  bookingId?: mongoose.Types.ObjectId;
  title: string;
  notificationType: NotificationType;
  channels: NotificationType[];
  category: NotificationCategory;
  message: string;
  status: NotificationStatus;
  isRead: boolean;
  readAt?: Date;
  deliveryTime: Date;
  recipientPhone?: string;
  metadata?: Record<string, any>;
  createdAt: Date;
  updatedAt: Date;
}

const NotificationSchema = new Schema<INotification>(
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
      index: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
      default: "SmartCare Notification",
    },
    notificationType: {
      type: String,
      enum: ["IN_APP", "SMS", "IVR"],
      required: true,
      default: "IN_APP",
      index: true,
    },
    channels: {
      type: [String],
      enum: ["IN_APP", "SMS", "IVR"],
      default: ["IN_APP"],
    },
    category: {
      type: String,
      enum: [
        "REGISTRATION",
        "VERIFICATION",
        "BOOKING_CONFIRMED",
        "BOOKING_RESCHEDULED",
        "BOOKING_CANCELLED",
        "REMINDER",
        "GATE_IN",
        "WEIGHMENT",
        "QUALITY_CHECK",
        "ACCEPTED",
        "PAYMENT_RELEASED",
        "STAGE_UPDATE",
        "GENERAL",
      ],
      default: "GENERAL",
      index: true,
    },
    message: {
      type: String,
      required: true,
      trim: true,
    },
    status: {
      type: String,
      enum: ["QUEUED", "SENT", "DELIVERED", "FAILED"],
      default: "DELIVERED",
      index: true,
    },
    isRead: {
      type: Boolean,
      default: false,
      index: true,
    },
    readAt: {
      type: Date,
    },
    deliveryTime: {
      type: Date,
      default: Date.now,
    },
    recipientPhone: {
      type: String,
      trim: true,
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

NotificationSchema.index({ farmerId: 1, isRead: 1, createdAt: -1 });

export const Notification: Model<INotification> =
  mongoose.models.Notification ||
  mongoose.model<INotification>("Notification", NotificationSchema);

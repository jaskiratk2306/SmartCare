import mongoose, { Document, Schema, Model } from "mongoose";

export type NotificationType = "SMS" | "IVR";
export type NotificationStatus = "QUEUED" | "SENT" | "DELIVERED" | "FAILED";

export interface INotification extends Document {
  farmerId: mongoose.Types.ObjectId;
  notificationType: NotificationType;
  message: string;
  status: NotificationStatus;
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
    notificationType: {
      type: String,
      enum: ["SMS", "IVR"],
      required: true,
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
      default: "SENT",
      index: true,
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

export const Notification: Model<INotification> =
  mongoose.models.Notification || mongoose.model<INotification>("Notification", NotificationSchema);

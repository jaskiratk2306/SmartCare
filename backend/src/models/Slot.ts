import mongoose, { Document, Schema, Model } from "mongoose";

export interface ISlot extends Document {
  centreId: mongoose.Types.ObjectId;
  date: string; // YYYY-MM-DD
  timeSlot: string; // e.g. "08:00 AM - 10:00 AM"
  maxCapacity: number;
  bookedCount: number;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
  toJSON(): any;
}

const SlotSchema = new Schema<ISlot>(
  {
    centreId: {
      type: Schema.Types.ObjectId,
      ref: "ProcurementCentre",
      required: true,
      index: true,
    },
    date: {
      type: String,
      required: true,
      trim: true,
      index: true,
    },
    timeSlot: {
      type: String,
      required: true,
      trim: true,
    },
    maxCapacity: {
      type: Number,
      required: true,
      min: [1, "Max capacity must be at least 1"],
      default: 10,
    },
    bookedCount: {
      type: Number,
      default: 0,
      min: 0,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
  }
);

SlotSchema.index({ centreId: 1, date: 1, timeSlot: 1 }, { unique: true });

SlotSchema.methods.toJSON = function () {
  const obj = this.toObject();
  obj.remainingCapacity = Math.max(0, obj.maxCapacity - obj.bookedCount);
  delete obj.__v;
  return obj;
};

export const Slot: Model<ISlot> =
  mongoose.models.Slot || mongoose.model<ISlot>("Slot", SlotSchema);

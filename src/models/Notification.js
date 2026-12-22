import mongoose from "mongoose";

const notificationSchema = new mongoose.Schema(
  {
    leadId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Lead",
      required: true,
    },
    providerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Provider",
      required: true,
    },
    assignmentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Assignment",
      required: true,
    },
    recipientEmail: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
    },
    status: {
      type: String,
      required: true,
      enum: ["PENDING", "SENT", "FAILED"],
      default: "PENDING",
    },
    attempts: {
      type: Number,
      required: true,
      default: 0,
      min: 0,
    },
    lastError: {
      type: String,
      default: null,
    },
    sentAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

// One notification record per (lead, provider) so retries reuse it without duplicating.
notificationSchema.index({ leadId: 1, providerId: 1 }, { unique: true });
notificationSchema.index({ status: 1, createdAt: 1 });

export default mongoose.models.Notification ||
  mongoose.model("Notification", notificationSchema);

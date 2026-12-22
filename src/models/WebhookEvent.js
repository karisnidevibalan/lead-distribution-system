import mongoose from "mongoose";

const webhookEventSchema = new mongoose.Schema(
  {
    // Unique event ID enforces idempotent webhook processing at the DB level.
    eventId: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    paymentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Payment",
      required: true,
    },
    eventType: {
      type: String,
      required: true,
      enum: ["payment.succeeded", "payment.failed"],
    },
    processedAt: {
      type: Date,
      required: true,
      default: Date.now,
    },
  },
  { timestamps: true }
);

export default mongoose.models.WebhookEvent ||
  mongoose.model("WebhookEvent", webhookEventSchema);

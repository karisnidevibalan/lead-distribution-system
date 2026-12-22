import mongoose from "mongoose";

const webhookLogSchema = new mongoose.Schema(
  {
    outcome: {
      type: String,
      required: true,
      enum: ["ACCEPTED", "DUPLICATE", "REJECTED"],
    },
    eventId: {
      type: String,
      default: null,
    },
    reason: {
      type: String,
      required: true,
    },
    // Truncated snippet only; payloads on REJECTED calls are untrusted.
    rawPayloadSnippet: {
      type: String,
      default: "",
    },
  },
  { timestamps: true }
);

webhookLogSchema.index({ createdAt: -1 });

export default mongoose.models.WebhookLog ||
  mongoose.model("WebhookLog", webhookLogSchema);

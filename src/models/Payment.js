import mongoose from "mongoose";

const paymentSchema = new mongoose.Schema(
  {
    providerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Provider",
      required: true,
    },
    amount: {
      type: Number,
      required: true,
      min: 1,
    },
    status: {
      type: String,
      required: true,
      enum: ["PENDING", "SUCCEEDED", "FAILED"],
      default: "PENDING",
    },
  },
  { timestamps: true }
);

paymentSchema.index({ providerId: 1, status: 1 });

export default mongoose.models.Payment ||
  mongoose.model("Payment", paymentSchema);

import mongoose from "mongoose";

const leadSchema = new mongoose.Schema(
  {
    customerName: {
      type: String,
      required: true,
      trim: true,
    },
    // Normalized 10-digit mobile number; unique per service via compound index below.
    mobile: {
      type: String,
      required: true,
      match: /^\d{10}$/,
    },
    city: {
      type: String,
      required: true,
      trim: true,
    },
    serviceId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Service",
      required: true,
    },
    serviceCode: {
      type: String,
      required: true,
      enum: ["S1", "S2", "S3"],
    },
    description: {
      type: String,
      required: true,
      trim: true,
    },
    status: {
      type: String,
      required: true,
      enum: ["PENDING", "ALLOCATED"],
      default: "PENDING",
    },
    pendingReason: {
      type: String,
      default: null,
    },
  },
  { timestamps: true }
);

// Enforces duplicate enquiry prevention at the database level even under parallel requests.
leadSchema.index({ mobile: 1, serviceId: 1 }, { unique: true });
leadSchema.index({ status: 1, createdAt: 1 });

export default mongoose.models.Lead || mongoose.model("Lead", leadSchema);

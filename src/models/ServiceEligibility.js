import mongoose from "mongoose";

const serviceEligibilitySchema = new mongoose.Schema(
  {
    serviceId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Service",
      required: true,
    },
    providerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Provider",
      required: true,
    },
    role: {
      type: String,
      required: true,
      enum: ["MANDATORY", "POOL"],
    },
    // Deterministic 0-based order for POOL rotation; null for MANDATORY providers.
    poolOrder: {
      type: Number,
      default: null,
    },
  },
  { timestamps: true }
);

serviceEligibilitySchema.index(
  { serviceId: 1, providerId: 1 },
  { unique: true }
);
serviceEligibilitySchema.index({ serviceId: 1, role: 1, poolOrder: 1 });

export default mongoose.models.ServiceEligibility ||
  mongoose.model("ServiceEligibility", serviceEligibilitySchema);

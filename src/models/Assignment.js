import mongoose from "mongoose";

const assignmentSchema = new mongoose.Schema(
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
    serviceId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Service",
      required: true,
    },
    assignedAt: {
      type: Date,
      required: true,
      default: Date.now,
    },
  },
  { timestamps: true }
);

// Guarantees no provider ever receives the same lead twice.
assignmentSchema.index({ leadId: 1, providerId: 1 }, { unique: true });
assignmentSchema.index({ providerId: 1, assignedAt: -1 });

export default mongoose.models.Assignment ||
  mongoose.model("Assignment", assignmentSchema);

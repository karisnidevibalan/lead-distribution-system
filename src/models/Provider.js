import mongoose from "mongoose";

const providerSchema = new mongoose.Schema(
  {
    code: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
    },
    email: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
    },
    isActive: {
      type: Boolean,
      required: true,
      default: true,
    },
    subscriptionStatus: {
      type: String,
      required: true,
      enum: ["ACTIVE", "INACTIVE"],
      default: "ACTIVE",
    },
    monthlyQuota: {
      type: Number,
      required: true,
      default: 10,
      min: 1,
    },
    usedQuota: {
      type: Number,
      required: true,
      default: 0,
      min: 0,
      validate: {
        validator: function (value) {
          // On document.save(), `this` is the document; on Query updates, check non-negativity here
          // and rely on conditional update filters ($lt: monthlyQuota) for upper-bound safety.
          if (typeof this.monthlyQuota === "number") {
            return value >= 0 && value <= this.monthlyQuota;
          }
          return value >= 0;
        },
        message: "usedQuota must be between 0 and monthlyQuota",
      },
    },
    // Current quota month in Asia/Kolkata ("YYYY-MM") for lazy monthly resets.
    quotaPeriod: {
      type: String,
      required: true,
      match: /^\d{4}-\d{2}$/,
    },
    // Lifetime total of leads received; never decremented or reset on subscription renewal.
    totalLeadsReceived: {
      type: Number,
      required: true,
      default: 0,
      min: 0,
    },
  },
  { timestamps: true }
);

export default mongoose.models.Provider ||
  mongoose.model("Provider", providerSchema);

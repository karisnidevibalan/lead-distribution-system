import mongoose from "mongoose";

const appSettingSchema = new mongoose.Schema(
  {
    _id: {
      type: String,
      required: true,
    },
    // Database-persisted switch used in /test-tools to simulate email delivery failures.
    forceNotificationFailure: {
      type: Boolean,
      required: true,
      default: false,
    },
  },
  { timestamps: true }
);

export default mongoose.models.AppSetting ||
  mongoose.model("AppSetting", appSettingSchema);

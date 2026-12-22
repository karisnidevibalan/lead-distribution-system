import mongoose from "mongoose";

const serviceSchema = new mongoose.Schema(
  {
    code: {
      type: String,
      required: true,
      unique: true,
      enum: ["S1", "S2", "S3"],
    },
    name: {
      type: String,
      required: true,
      trim: true,
    },
    // Stores the poolOrder of the last assigned pool provider (-1 before first assignment).
    rotationCursor: {
      type: Number,
      required: true,
      default: -1,
    },
  },
  { timestamps: true }
);

export default mongoose.models.Service ||
  mongoose.model("Service", serviceSchema);

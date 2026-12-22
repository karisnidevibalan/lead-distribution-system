import mongoose from "mongoose";

/**
 * Single-document mutex for MongoDB multi-document transactions.
 * Incrementing this shared document first inside withTransaction() forces
 * competing allocation or webhook transactions to hit a write conflict and
 * automatically retry sequentially instead of interleaving quota/cursor reads.
 */
const systemLockSchema = new mongoose.Schema({
  _id: {
    type: String,
    required: true,
  },
  seq: {
    type: Number,
    required: true,
    default: 0,
  },
});

export default mongoose.models.SystemLock ||
  mongoose.model("SystemLock", systemLockSchema);

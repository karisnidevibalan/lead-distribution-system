import mongoose from "mongoose";

/**
 * Cache the Mongoose connection on `globalThis` so Next.js dev hot-reloads
 * and warm Vercel serverless function instances reuse the same connection pool
 * instead of opening a new socket per request.
 */
let cached = globalThis.__mongooseCache;

if (!cached) {
  cached = globalThis.__mongooseCache = { conn: null, promise: null };
}

export async function dbConnect() {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    throw new Error(
      "MONGODB_URI is not set. Add it to .env.local (local) or Vercel Environment Variables."
    );
  }

  if (cached.conn) {
    return cached.conn;
  }

  if (!cached.promise) {
    // bufferCommands: false fails fast when the DB is unreachable instead of hanging requests.
    cached.promise = mongoose
      .connect(uri, {
        bufferCommands: false,
        maxPoolSize: 10,
      })
      .then((mongooseInstance) => mongooseInstance);
  }

  try {
    cached.conn = await cached.promise;
  } catch (err) {
    // Reset promise on failure so the next request can retry connecting.
    cached.promise = null;
    throw err;
  }

  return cached.conn;
}

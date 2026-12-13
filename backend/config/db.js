import mongoose from "mongoose";
import dns from "node:dns";

let cached = global.mongoose;

if (!cached) {
  cached = global.mongoose = {
    conn: null,
    promise: null
  };
}

export const connectDB = async () => {
  const mongoUri = process.env.MONGODB_URI;

  if (!mongoUri) {
    console.warn("MongoDB URI is missing.");
    return false;
  }

  try {
    // Google DNS
    dns.setServers(["8.8.8.8", "8.8.4.4"]);

    // Reuse existing connection
    if (cached.conn) {
      return true;
    }

    // Create connection only once
    if (!cached.promise) {
      cached.promise = mongoose.connect(mongoUri, {
        serverSelectionTimeoutMS: 15000,
        connectTimeoutMS: 15000
      });
    }

    await cached.promise;

    cached.conn = mongoose.connection;

    console.log("MongoDB connected successfully!");

    return true;

  } catch (error) {
    cached.promise = null;

    console.error("MongoDB connection failed:", error.message);

    return false;
  }
};

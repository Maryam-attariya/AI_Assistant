
import mongoose from "mongoose";
import dns from "node:dns";

export const connectDB = async () => {
  const mongoUri = process.env.MONGODB_URI;

  if (!mongoUri) {
    console.warn("MongoDB URI is missing.");
    return false;
  }

  try {
    // Use Google DNS
    dns.setServers(["8.8.8.8"]);

    console.log("Connecting to MongoDB Atlas...");

    await mongoose.connect(mongoUri, {
      serverSelectionTimeoutMS: 15000,
      connectTimeoutMS: 15000
    });

    console.log("MongoDB connected successfully!");
    return true;

  } catch (error) {
    console.error("MongoDB connection failed:", error.message);
    return false;
  }
};

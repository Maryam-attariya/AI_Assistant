import express from "express";
import cors from "cors";
import dotenv from "dotenv";

import { connectDB } from "./config/db.js";
import chatRoutes from "./routes/chatRoutes.js";
import authRoutes from "./routes/authRoutes.js";

import {
  notFound,
  errorHandler
} from "./middleware/errorMiddleware.js";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

// CORS
const allowedOrigins = [
  "http://localhost:5174",
  process.env.FRONTEND_URL
].filter(Boolean);

app.use(
  cors({
    origin: allowedOrigins,
    credentials: true
  })
);

app.use(express.json());

// Connect MongoDB once and reuse connection
let dbConnectionPromise;

const ensureDBConnection = async () => {
  if (!dbConnectionPromise) {
    dbConnectionPromise = connectDB().catch((error) => {
      dbConnectionPromise = null;
      throw error;
    });
  }

  const connected = await dbConnectionPromise;
  app.locals.dbConnected = connected;

  if (!connected) {
    throw new Error("MongoDB connection failed");
  }

  return connected;
};

// API routes
app.get("/", async (req, res) => {
  res.status(200).json({
    success: true,
    message: "AI Smart Assistant API is running."
  });
});

app.use("/api/auth", authRoutes);
app.use("/api/chat", chatRoutes);

// Error handling
app.use(notFound);
app.use(errorHandler);

// Vercel serverless handler
const handler = async (req, res) => {
  try {
    if (!process.env.JWT_SECRET) {
      return res.status(500).json({
        success: false,
        message: "JWT_SECRET is missing."
      });
    }

    await ensureDBConnection();

    return app(req, res);
  } catch (error) {
    console.error("Backend error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Server or database connection error."
    });
  }
};

// Local development
if (process.env.NODE_ENV !== "production") {
  const startServer = async () => {
    try {
      await ensureDBConnection();

      app.listen(PORT, () => {
        console.log(`Backend running at http://localhost:${PORT}`);
      });
    } catch (error) {
      console.error("Server startup error:", error.message);
    }
  };

  startServer();
}

export default handler;

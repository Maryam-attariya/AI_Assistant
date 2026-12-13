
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

app.use(
  cors({
    origin: "http://localhost:5174"
  })
);

app.use(express.json());

app.get("/", (req, res) => {
  res.status(200).json({
    success: true,
    message: "AI Smart Assistant API is running."
  });
});

// Signup and login
app.use("/api/auth", authRoutes);

// Protected chat routes
app.use("/api/chat", chatRoutes);

app.use(notFound);
app.use(errorHandler);

const startServer = async () => {
  try {
    if (!process.env.JWT_SECRET) {
      throw new Error("JWT_SECRET is missing in .env");
    }

    const connected = await connectDB();

    app.locals.dbConnected = connected;

    app.listen(PORT, () => {
      console.log(`Backend running at http://localhost:${PORT}`);

      console.log(
        connected
          ? "MongoDB is connected."
          : "MongoDB is unavailable."
      );
    });
  } catch (error) {
    console.error("Server startup error:", error.message);
    process.exit(1);
  }
};

startServer();

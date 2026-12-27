import express from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";

import { clerkMiddleware } from "@clerk/express";

import { env } from "./config/env.js";

// Route imports
import healthRoutes from "./routes/healthRoutes.js";
import userRoutes from "./routes/userRoutes.js";
import productRoutes from "./routes/productRoutes.js";
import categoryRoutes from "./routes/categoryRoutes.js";
import uploadRoutes from "./routes/uploadRoutes.js";

// Error middleware
import {
  notFound,
  errorHandler,
} from "./middleware/errorMiddleware.js";

// Initialize Express
const app = express();

// Security
app.disable("x-powered-by");

app.use(helmet());

// CORS configuration
app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || env.ALLOWED_ORIGINS.includes(origin)) {
        return callback(null, true);
      }

      const error = new Error("Origin not allowed by CORS");

      error.statusCode = 403;

      return callback(error);
    },

    methods: [
      "GET",
      "POST",
      "PUT",
      "PATCH",
      "DELETE",
      "OPTIONS",
    ],

    allowedHeaders: [
      "Content-Type",
      "Authorization",
    ],

    credentials: false,
  })
);

// Logging
app.use(morgan("dev"));

// JSON parser
app.use(express.json({ limit: "1mb" }));

// Root API
app.get("/", (req, res) => {
  res.status(200).json({
    success: true,
    message: "Welcome to ReCart API",
    version: "1.0.0",
  });
});

// Health APIs
app.use("/api/health", healthRoutes);

// User APIs
app.use(
  "/api/users",

  clerkMiddleware({
    publishableKey: env.CLERK_PUBLISHABLE_KEY,
    secretKey: env.CLERK_SECRET_KEY,
    authorizedParties: env.ALLOWED_ORIGINS,
  }),

  userRoutes
);

// Product APIs
app.use("/api/products", productRoutes);

// Category APIs
app.use("/api/categories", categoryRoutes);

// Cloudinary Upload APIs
app.use("/api/uploads", uploadRoutes);

// Error handling — always keep these at the end
app.use(notFound);

app.use(errorHandler);

export default app;
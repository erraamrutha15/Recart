import { Router } from "express";
import mongoose from "mongoose";

import { requireDB } from "../middleware/dbMiddleware.js";

const router = Router();

// Application health check
router.get("/", (req, res) => {
  res.status(200).json({
    success: true,
    status: "healthy",
    message: "ReCart backend is running",
    timestamp: new Date().toISOString(),
  });
});

// Database health check
router.get("/db", requireDB, async (req, res, next) => {
  try {
    await mongoose.connection.db.admin().ping();

    res.status(200).json({
      success: true,
      status: "connected",
      message: "MongoDB is connected successfully",
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    const dbError = new Error(
      "Database health check failed"
    );

    dbError.statusCode = 503;

    next(dbError);
  }
});

export default router;
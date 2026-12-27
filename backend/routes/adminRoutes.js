import express from "express";

import { clerkMiddleware } from "@clerk/express";

import { env } from "../config/env.js";

import {
  requireDB,
} from "../middleware/dbMiddleware.js";

import {
  requireAuth,
  requireUser,
} from "../middleware/authMiddleware.js";

import {
  requireAdmin,
} from "../middleware/adminMiddleware.js";

import {
  getDashboard,
  getAdminUsers,
  updateUserStatus,
  getAdminProducts,
  archiveProduct,
  getAdminOrders,
  getAdminReviews,
  moderateReview,
  getSalesAnalytics,
  getAdminLogs,
} from "../controllers/adminController.js";

const router = express.Router();

// Clerk authentication

router.use(
  clerkMiddleware({
    publishableKey:
      env.CLERK_PUBLISHABLE_KEY,

    secretKey:
      env.CLERK_SECRET_KEY,

    authorizedParties:
      env.ALLOWED_ORIGINS,
  })
);

// Authentication

router.use(requireAuth);

// Database connection

router.use(requireDB);

// Load authenticated user

router.use(requireUser);

// Admin authorization

router.use(requireAdmin);

// Dashboard

router.get(
  "/dashboard",
  getDashboard
);

// User management

router.get(
  "/users",
  getAdminUsers
);

router.patch(
  "/users/:userId/status",
  updateUserStatus
);

// Product management

router.get(
  "/products",
  getAdminProducts
);

router.patch(
  "/products/:productId/archive",
  archiveProduct
);

// Order monitoring

router.get(
  "/orders",
  getAdminOrders
);

// Review moderation

router.get(
  "/reviews",
  getAdminReviews
);

router.delete(
  "/reviews/:reviewId",
  moderateReview
);

// Analytics

router.get(
  "/analytics/sales",
  getSalesAnalytics
);

// Audit logs

router.get(
  "/logs",
  getAdminLogs
);

export default router;
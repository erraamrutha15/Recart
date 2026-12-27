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
  reviewRateLimit,
} from "../middleware/rateLimitMiddleware.js";

import {
  createReview,
  getProductReviews,
  getSellerReviews,
  getMyReviews,
  updateReview,
  deleteReview,
} from "../controllers/reviewController.js";

const router = express.Router();

// Database connection

router.use(requireDB);

// Public reviews

router.get(
  "/products/:productId",

  getProductReviews
);

router.get(
  "/sellers/:sellerId",

  getSellerReviews
);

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

// Protected routes

router.use(requireAuth);

router.use(requireUser);

// Create review

router.post(
  "/",

  reviewRateLimit,

  createReview
);

// User review history

router.get(
  "/me",

  getMyReviews
);

// Update review

router.patch(
  "/:reviewId",

  reviewRateLimit,

  updateReview
);

// Delete review

router.delete(
  "/:reviewId",

  reviewRateLimit,

  deleteReview
);

export default router;
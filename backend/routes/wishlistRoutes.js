import { Router } from "express";

import { clerkMiddleware } from "@clerk/express";

import { env } from "../config/env.js";

import {
  getWishlist,
  addToWishlist,
  removeFromWishlist,
  clearWishlist,
} from "../controllers/wishlistController.js";

import {
  requireAuth,
  requireUser,
} from "../middleware/authMiddleware.js";

import {
  requireDB,
} from "../middleware/dbMiddleware.js";

const router = Router();

router.use(
  clerkMiddleware({
    publishableKey: env.CLERK_PUBLISHABLE_KEY,

    secretKey: env.CLERK_SECRET_KEY,

    authorizedParties: env.ALLOWED_ORIGINS,
  })
);

router.use(requireAuth);

router.use(requireDB);

router.use(requireUser);

// View wishlist

router.get("/", getWishlist);

// Save product

router.put(
  "/items/:productId",
  addToWishlist
);

// Remove saved product

router.delete(
  "/items/:productId",
  removeFromWishlist
);

// Clear wishlist

router.delete("/", clearWishlist);

export default router;

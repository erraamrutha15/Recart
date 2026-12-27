import { Router } from "express";

import { clerkMiddleware } from "@clerk/express";

import { env } from "../config/env.js";

import {
  getCart,
  setCartItem,
  removeCartItem,
  clearCart,
} from "../controllers/cartController.js";

import {
  requireAuth,
  requireUser,
} from "../middleware/authMiddleware.js";

import {
  requireDB,
} from "../middleware/dbMiddleware.js";

import {
  validateBody,
} from "../middleware/validateMiddleware.js";

import {
  cartQuantitySchema,
} from "../validators/cartValidator.js";

const router = Router();

// Clerk authentication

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

// View cart

router.get("/", getCart);

// Add product or update quantity

router.put(
  "/items/:productId",
  validateBody(cartQuantitySchema),
  setCartItem
);

// Remove product

router.delete(
  "/items/:productId",
  removeCartItem
);

// Clear cart

router.delete("/", clearCart);

export default router;
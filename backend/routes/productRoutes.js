import { Router } from "express";

import { clerkMiddleware } from "@clerk/express";

import { env } from "../config/env.js";

import {
  createProduct,
  getProducts,
  getProductById,
  getMyProducts,
  updateProduct,
  restockProduct,
  archiveProduct,
} from "../controllers/productController.js";

import {
  requireAuth,
  requireUser,
  requireRole,
} from "../middleware/authMiddleware.js";

import { requireDB } from "../middleware/dbMiddleware.js";

import {
  validateBody,
} from "../middleware/validateMiddleware.js";

import {
  createProductSchema,
  updateProductSchema,
  restockSchema,
} from "../validators/productValidator.js";

const router = Router();

const sellerAuth = [
  clerkMiddleware({
    publishableKey: env.CLERK_PUBLISHABLE_KEY,
    secretKey: env.CLERK_SECRET_KEY,
    authorizedParties: env.ALLOWED_ORIGINS,
  }),

  requireAuth,

  requireDB,

  requireUser,

  requireRole("seller", "admin"),
];

// Public API

router.get("/", requireDB, getProducts);

// Seller APIs

router.get("/my-products", ...sellerAuth, getMyProducts);

router.post(
  "/",
  ...sellerAuth,
  validateBody(createProductSchema),
  createProduct
);

router.patch(
  "/:id",
  ...sellerAuth,
  validateBody(updateProductSchema),
  updateProduct
);

router.patch(
  "/:id/restock",
  ...sellerAuth,
  validateBody(restockSchema),
  restockProduct
);

router.delete(
  "/:id",
  ...sellerAuth,
  archiveProduct
);

// Public product details

router.get("/:id", requireDB, getProductById);

export default router;
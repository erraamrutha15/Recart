import { Router } from "express";

import { clerkMiddleware } from "@clerk/express";

import { env } from "../config/env.js";

import {
  createOrder,
  getMyOrders,
  getSellerOrders,
  getOrderById,
  updateOrderStatus,
  cancelOrder,
} from "../controllers/orderController.js";

import {
  requireAuth,
  requireUser,
  requireRole,
} from "../middleware/authMiddleware.js";

import {
  requireDB,
} from "../middleware/dbMiddleware.js";

import {
  validateBody,
} from "../middleware/validateMiddleware.js";

import {
  createOrderSchema,
  updateOrderStatusSchema,
} from "../validators/orderValidator.js";

const router = Router();

// Authentication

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

// Create order

router.post(
  "/",
  validateBody(createOrderSchema),
  createOrder
);

// Buyer order history

router.get(
  "/my-orders",
  getMyOrders
);

// Seller order history

router.get(
  "/seller-orders",

  requireRole("seller", "admin"),

  getSellerOrders
);

// Single order details

router.get(
  "/:id",
  getOrderById
);

// Update seller order status

router.patch(
  "/:id/status",

  requireRole("seller", "admin"),

  validateBody(updateOrderStatusSchema),

  updateOrderStatus
);

// Cancel order

router.patch(
  "/:id/cancel",
  cancelOrder
);

export default router;
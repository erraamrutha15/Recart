import { Router } from "express";

import { clerkMiddleware } from "@clerk/express";

import { env } from "../config/env.js";

import {
  getAddresses,
  addAddress,
  updateAddress,
  setDefaultAddress,
  deleteAddress,
} from "../controllers/addressController.js";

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
  createAddressSchema,
  updateAddressSchema,
} from "../validators/addressValidator.js";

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

// Get all addresses

router.get("/", getAddresses);

// Add address

router.post(
  "/",
  validateBody(createAddressSchema),
  addAddress
);

// Edit address

router.patch(
  "/:addressId",
  validateBody(updateAddressSchema),
  updateAddress
);

// Set default address

router.patch(
  "/:addressId/default",
  setDefaultAddress
);

// Delete address

router.delete(
  "/:addressId",
  deleteAddress
);

export default router;
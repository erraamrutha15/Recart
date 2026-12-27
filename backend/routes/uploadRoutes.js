import { Router } from "express";

import { clerkMiddleware } from "@clerk/express";

import { env } from "../config/env.js";

import {
  getUploadSignature,
  attachProductImage,
  removeProductImage,
} from "../controllers/uploadController.js";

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
  attachImageSchema,
} from "../validators/uploadValidator.js";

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

router.use(requireRole("seller", "admin"));

// Generate upload signature

router.post(
  "/:productId/signature",
  getUploadSignature
);

// Verify and attach image

router.post(
  "/:productId/images",
  validateBody(attachImageSchema),
  attachProductImage
);

// Remove image from listing

router.delete(
  "/:productId/images/:publicId",
  removeProductImage
);

export default router;
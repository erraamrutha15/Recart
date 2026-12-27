import { Router } from "express";

import { clerkMiddleware } from "@clerk/express";

import { env } from "../config/env.js";

import {
  makeOffer,
  getMyOffers,
  acceptOffer,
  counterOffer,
  rejectOffer,
} from "../controllers/offerController.js";

import {
  requireAuth,
  requireUser,
} from "../middleware/authMiddleware.js";

import { requireDB } from "../middleware/dbMiddleware.js";

import {
  validateBody,
} from "../middleware/validateMiddleware.js";

import {
  createOfferSchema,
  counterOfferSchema,
  respondOfferSchema,
} from "../validators/offerValidator.js";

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

// View negotiations
router.get("/", getMyOffers);

// Make offer
router.post(
  "/",

  validateBody(createOfferSchema),

  makeOffer
);

// Accept offer
router.patch(
  "/:id/accept",

  validateBody(respondOfferSchema),

  acceptOffer
);

// Counteroffer
router.patch(
  "/:id/counter",

  validateBody(counterOfferSchema),

  counterOffer
);

// Reject offer
router.patch(
  "/:id/reject",

  validateBody(respondOfferSchema),

  rejectOffer
);

export default router;
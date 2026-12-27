import { Router } from "express";

import {
  syncUser,
  getProfile,
  updateProfile,
  becomeSeller,
} from "../controllers/userController.js";

import {
  requireAuth,
  requireUser,
} from "../middleware/authMiddleware.js";

import { requireDB } from "../middleware/dbMiddleware.js";

import { validateBody } from "../middleware/validateMiddleware.js";

import { updateProfileSchema } from "../validators/userValidator.js";

const router = Router();

// All user APIs require authentication
router.use(requireAuth);

// All user APIs require MongoDB
router.use(requireDB);

// Create or synchronize profile
router.post("/sync", syncUser);

// Remaining routes require an existing active user
router.use(requireUser);

// Get profile
router.get("/me", getProfile);

// Update profile
router.patch(
  "/me",
  validateBody(updateProfileSchema),
  updateProfile
);

// Enable seller role
router.post("/become-seller", becomeSeller);

export default router;
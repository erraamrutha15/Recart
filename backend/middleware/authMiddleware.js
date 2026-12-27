import { getAuth } from "@clerk/express";

import User from "../models/User.js";
import { ApiError } from "../utils/ApiError.js";

// Verify Clerk authentication
export const requireAuth = (req, res, next) => {
  try {
    const auth = getAuth(req);

    if (!auth.userId) {
      throw new ApiError(
        401,
        "Authentication required"
      );
    }

    req.clerkUserId = auth.userId;

    next();
  } catch (error) {
    next(error);
  }
};

// Load MongoDB user
export const requireUser = async (req, res, next) => {
  try {
    const user = await User.findOne({
      clerkId: req.clerkUserId,
    });

    if (!user) {
      throw new ApiError(
        404,
        "User profile not found. Sync your profile first."
      );
    }

    if (!user.isActive) {
      throw new ApiError(
        403,
        "Your account is inactive"
      );
    }

    req.user = user;

    next();
  } catch (error) {
    next(error);
  }
};

// Check user permissions
export const requireRole = (...allowedRoles) => {
  return (req, res, next) => {
    if (!req.user) {
      return next(
        new ApiError(401, "Authentication required")
      );
    }

    const hasPermission = req.user.roles.some(
      (role) => allowedRoles.includes(role)
    );

    if (!hasPermission) {
      return next(
        new ApiError(403, "Access denied")
      );
    }

    next();
  };
};
import User from "../models/User.js";
import { syncClerkUser } from "../services/userService.js";
import { ApiError } from "../utils/ApiError.js";

// Create or synchronize user
export const syncUser = async (req, res, next) => {
  try {
    const user = await syncClerkUser(
      req.clerkUserId
    );

    res.status(200).json({
      success: true,
      message: "User synchronized successfully",
      data: user,
    });
  } catch (error) {
    next(error);
  }
};

// Get logged-in user profile
export const getProfile = async (req, res, next) => {
  try {
    res.status(200).json({
      success: true,
      data: req.user,
    });
  } catch (error) {
    next(error);
  }
};

// Update user profile
export const updateProfile = async (
  req,
  res,
  next
) => {
  try {
    const user = await User.findOneAndUpdate(
      {
        _id: req.user._id,
        isActive: true,
      },
      {
        $set: req.validatedBody,
      },
      {
        returnDocument: "after",
        runValidators: true,
      }
    );

    if (!user) {
      throw new ApiError(404, "User not found");
    }

    res.status(200).json({
      success: true,
      message: "Profile updated successfully",
      data: user,
    });
  } catch (error) {
    next(error);
  }
};

// Enable seller permissions
export const becomeSeller = async (
  req,
  res,
  next
) => {
  try {
    const user = await User.findOneAndUpdate(
      {
        _id: req.user._id,
        isActive: true,
      },
      {
        $addToSet: {
          roles: "seller",
        },
      },
      {
        returnDocument: "after",
        runValidators: true,
      }
    );

    if (!user) {
      throw new ApiError(404, "User not found");
    }

    res.status(200).json({
      success: true,
      message: "Seller account enabled",
      data: user,
    });
  } catch (error) {
    next(error);
  }
};
import mongoose from "mongoose";

import Review from "../models/Review.js";
import Order from "../models/Order.js";

import {
  objectIdSchema,
  createReviewSchema,
  updateReviewSchema,
  reviewPaginationSchema,
} from "../validators/reviewValidator.js";

// Error helper

const createError = (statusCode, message) => {
  const error = new Error(message);

  error.statusCode = statusCode;

  return error;
};

// Validation helper

const validate = (schema, data) => {
  const result = schema.safeParse(data);

  if (!result.success) {
    throw createError(
      400,

      result.error.issues
        .map((issue) => issue.message)
        .join(", ")
    );
  }

  return result.data;
};

// Create review

export const createReview = async (
  req,
  res,
  next
) => {
  try {
    const data = validate(
      createReviewSchema,
      req.body
    );

    const buyerId = req.user._id;

    // Verify purchase ownership

    const order = await Order.findOne({
      _id: data.orderId,
      buyerId,
      status: "delivered",
    });

    if (!order) {
      throw createError(
        403,
        "Only buyers with delivered orders can submit reviews"
      );
    }

    if (
      order.sellerId.toString() ===
      buyerId.toString()
    ) {
      throw createError(
        400,
        "You cannot review your own sale"
      );
    }

    let targetId;

    // Product review

    if (data.reviewType === "product") {
      const purchasedProduct =
        order.items.find(
          (item) =>
            item.productId.toString() ===
            data.productId.toLowerCase()
        );

      if (!purchasedProduct) {
        throw createError(
          400,
          "This product is not part of your order"
        );
      }

      targetId = purchasedProduct.productId;
    }

    // Seller review

    if (data.reviewType === "seller") {
      targetId = order.sellerId;
    }

    // Create verified review

    const review = await Review.create({
      orderId: order._id,

      buyerId,

      reviewType: data.reviewType,

      targetId,

      rating: data.rating,

      title: data.title || "",

      comment: data.comment,

      verifiedPurchase: true,
    });

    return res.status(201).json({
      success: true,

      message: "Review submitted successfully",

      data: review,
    });
  } catch (error) {
    if (error.code === 11000) {
      return next(
        createError(
          409,
          "You have already reviewed this purchase"
        )
      );
    }

    next(error);
  }
};

// Calculate rating statistics

const getRatingStatistics = async (
  reviewType,
  targetId
) => {
  const result = await Review.aggregate([
    {
      $match: {
        reviewType,

        targetId:
          new mongoose.Types.ObjectId(targetId),
      },
    },

    {
      $group: {
        _id: "$rating",

        count: {
          $sum: 1,
        },
      },
    },
  ]);

  const distribution = {
    1: 0,
    2: 0,
    3: 0,
    4: 0,
    5: 0,
  };

  let totalReviews = 0;

  let totalRating = 0;

  for (const item of result) {
    distribution[item._id] = item.count;

    totalReviews += item.count;

    totalRating += item._id * item.count;
  }

  const averageRating =
    totalReviews > 0
      ? Number(
          (
            totalRating / totalReviews
          ).toFixed(1)
        )
      : 0;

  return {
    averageRating,
    totalReviews,
    distribution,
  };
};

// Review sorting

const getSortOptions = (sort) => {
  switch (sort) {
    case "highest":
      return {
        rating: -1,
        createdAt: -1,
        _id: -1,
      };

    case "lowest":
      return {
        rating: 1,
        createdAt: -1,
        _id: -1,
      };

    default:
      return {
        createdAt: -1,
        _id: -1,
      };
  }
};

// Common public review handler

const getPublicReviews = async (
  req,
  res,
  next,
  reviewType,
  targetId
) => {
  try {
    validate(
      objectIdSchema,
      targetId
    );

    const {
      page,
      limit,
      sort,
    } = validate(
      reviewPaginationSchema,
      req.query
    );

    const filter = {
      reviewType,
      targetId,
    };

    const [reviews, statistics] =
      await Promise.all([
        Review.find(filter)

          // Return only public information

          .select(
            "rating title comment buyerId verifiedPurchase createdAt updatedAt"
          )

          .populate(
            "buyerId",
            "firstName lastName profileImage"
          )

          .sort(getSortOptions(sort))

          .skip((page - 1) * limit)

          .limit(limit)

          .lean(),

        getRatingStatistics(
          reviewType,
          targetId
        ),
      ]);

    return res.status(200).json({
      success: true,

      statistics,

      data: reviews,

      pagination: {
        page,
        limit,

        total: statistics.totalReviews,

        totalPages: Math.ceil(
          statistics.totalReviews / limit
        ),
      },
    });
  } catch (error) {
    next(error);
  }
};

// Get product reviews

export const getProductReviews = async (
  req,
  res,
  next
) => {
  return getPublicReviews(
    req,
    res,
    next,
    "product",
    req.params.productId
  );
};

// Get seller reviews

export const getSellerReviews = async (
  req,
  res,
  next
) => {
  return getPublicReviews(
    req,
    res,
    next,
    "seller",
    req.params.sellerId
  );
};

// Get logged-in user's reviews

export const getMyReviews = async (
  req,
  res,
  next
) => {
  try {
    const {
      page,
      limit,
      sort,
    } = validate(
      reviewPaginationSchema,
      req.query
    );

    const filter = {
      buyerId: req.user._id,
    };

    const [reviews, total] =
      await Promise.all([
        Review.find(filter)

          .sort(getSortOptions(sort))

          .skip((page - 1) * limit)

          .limit(limit)

          .lean(),

        Review.countDocuments(filter),
      ]);

    return res.status(200).json({
      success: true,

      data: reviews,

      pagination: {
        page,
        limit,
        total,

        totalPages: Math.ceil(
          total / limit
        ),
      },
    });
  } catch (error) {
    next(error);
  }
};

// Update review

export const updateReview = async (
  req,
  res,
  next
) => {
  try {
    const reviewId = validate(
      objectIdSchema,
      req.params.reviewId
    );

    const data = validate(
      updateReviewSchema,
      req.body
    );

    const review =
      await Review.findOneAndUpdate(
        {
          _id: reviewId,

          buyerId: req.user._id,
        },

        {
          $set: data,
        },

        {
          new: true,

          runValidators: true,
        }
      );

    if (!review) {
      throw createError(
        404,
        "Review not found"
      );
    }

    return res.status(200).json({
      success: true,

      message: "Review updated successfully",

      data: review,
    });
  } catch (error) {
    next(error);
  }
};

// Delete review

export const deleteReview = async (
  req,
  res,
  next
) => {
  try {
    const reviewId = validate(
      objectIdSchema,
      req.params.reviewId
    );

    const review =
      await Review.findOneAndDelete({
        _id: reviewId,

        buyerId: req.user._id,
      });

    if (!review) {
      throw createError(
        404,
        "Review not found"
      );
    }

    return res.status(200).json({
      success: true,

      message: "Review deleted successfully",
    });
  } catch (error) {
    next(error);
  }
};
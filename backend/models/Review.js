import mongoose from "mongoose";

const reviewSchema = new mongoose.Schema(
  {
    orderId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Order",
      required: true,
      immutable: true,
    },

    buyerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      immutable: true,
    },

    reviewType: {
      type: String,
      enum: ["product", "seller"],
      required: true,
      immutable: true,
    },

    targetId: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
      immutable: true,
    },

    rating: {
      type: Number,
      required: true,
      min: 1,
      max: 5,
      validate: Number.isInteger,
    },

    title: {
      type: String,
      trim: true,
      maxlength: 100,
      default: "",
    },

    comment: {
      type: String,
      required: true,
      trim: true,
      minlength: 3,
      maxlength: 2000,
    },

    verifiedPurchase: {
      type: Boolean,
      default: true,
      immutable: true,
    },
  },

  {
    timestamps: true,
    versionKey: false,
  }
);

// Prevent duplicate reviews for the same purchase

reviewSchema.index(
  {
    orderId: 1,
    reviewType: 1,
    targetId: 1,
  },
  {
    unique: true,
  }
);

// Product and seller review lookup

reviewSchema.index({
  reviewType: 1,
  targetId: 1,
  createdAt: -1,
  _id: -1,
});

// Rating aggregation

reviewSchema.index({
  reviewType: 1,
  targetId: 1,
  rating: 1,
});

// User review history

reviewSchema.index({
  buyerId: 1,
  createdAt: -1,
});

const Review =
  mongoose.models.Review ||
  mongoose.model("Review", reviewSchema);

export default Review;
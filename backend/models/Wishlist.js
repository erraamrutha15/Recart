import mongoose from "mongoose";

const wishlistSchema = new mongoose.Schema(
  {
    _id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    productIds: {
      type: [
        {
          type: mongoose.Schema.Types.ObjectId,
          ref: "Product",
        },
      ],

      default: [],
    },
  },

  {
    timestamps: true,

    optimisticConcurrency: true,
  }
);

const Wishlist =
  mongoose.models.Wishlist ||
  mongoose.model("Wishlist", wishlistSchema);

export default Wishlist;
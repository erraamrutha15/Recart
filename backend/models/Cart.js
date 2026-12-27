import mongoose from "mongoose";

const cartItemSchema = new mongoose.Schema(
  {
    productId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Product",
      required: true,
    },

    quantity: {
      type: Number,
      required: true,
      min: 1,
      max: 100,
      validate: Number.isInteger,
    },
  },

  {
    _id: false,
  }
);

const cartSchema = new mongoose.Schema(
  {
    // Use the MongoDB user ID as the cart ID
    _id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    items: {
      type: [cartItemSchema],
      default: [],
    },
  },

  {
    timestamps: true,

    optimisticConcurrency: true,
  }
);

const Cart =
  mongoose.models.Cart ||
  mongoose.model("Cart", cartSchema);

export default Cart;
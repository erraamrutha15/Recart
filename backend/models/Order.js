import mongoose from "mongoose";

// Order item snapshot

const orderItemSchema = new mongoose.Schema(
  {
    productId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Product",
      required: true,
    },

    name: {
      type: String,
      required: true,
    },

    image: {
      type: String,
      default: "",
    },

    type: {
      type: String,
      enum: ["new", "used"],
      required: true,
    },

    quantity: {
      type: Number,
      required: true,
      min: 1,
      validate: Number.isInteger,
    },

    unitPricePaise: {
      type: Number,
      required: true,
      min: 1,
      validate: Number.isSafeInteger,
    },

    subtotalPaise: {
      type: Number,
      required: true,
      min: 1,
      validate: Number.isSafeInteger,
    },
  },

  {
    _id: false,
  }
);

// Delivery address snapshot

const deliveryAddressSchema = new mongoose.Schema(
  {
    fullName: { type: String, required: true },

    phone: { type: String, required: true },

    street: { type: String, required: true },

    city: { type: String, required: true },

    state: { type: String, required: true },

    postalCode: { type: String, required: true },

    country: { type: String, required: true },
  },

  {
    _id: false,
  }
);

// Order status history

const statusHistorySchema = new mongoose.Schema(
  {
    status: {
      type: String,
      enum: [
        "placed",
        "confirmed",
        "shipped",
        "delivered",
        "cancelled",
      ],
      required: true,
    },

    updatedAt: {
      type: Date,
      default: Date.now,
    },
  },

  {
    _id: false,
  }
);

// Main order schema

const orderSchema = new mongoose.Schema(
  {
    buyerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      immutable: true,
    },

    sellerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      immutable: true,
    },

    items: {
      type: [orderItemSchema],
      required: true,

      validate: {
        validator: (items) => items.length > 0,
        message: "Order must contain at least one item",
      },
    },

    deliveryAddress: {
      type: deliveryAddressSchema,
      required: true,
    },

    subtotalPaise: {
      type: Number,
      required: true,
      min: 1,
      validate: Number.isSafeInteger,
    },

    totalPaise: {
      type: Number,
      required: true,
      min: 1,
      validate: Number.isSafeInteger,
    },

    currency: {
      type: String,
      enum: ["INR"],
      default: "INR",
    },

    paymentMethod: {
      type: String,
      enum: ["cod", "razorpay"],
      default: "cod",
    },

    paymentStatus: {
      type: String,
      enum: [
        "pending",
        "paid",
        "failed",
        "refunded",
      ],
      default: "pending",
    },

    status: {
      type: String,
      enum: [
        "placed",
        "confirmed",
        "shipped",
        "delivered",
        "cancelled",
      ],
      default: "placed",
    },

    statusHistory: {
      type: [statusHistorySchema],
      default: [],
    },

    idempotencyKey: {
      type: String,
      required: true,
      immutable: true,
    },

    requestHash: {
      type: String,
      required: true,
      immutable: true,
      select: false,
    },
  },

  {
    timestamps: true,
    versionKey: false,

    toJSON: {
      transform: (doc, ret) => {
        delete ret.requestHash;
        return ret;
      },
    },
  }
);

// Prevent duplicate orders for the same checkout request

orderSchema.index(
  {
    buyerId: 1,
    idempotencyKey: 1,
  },
  {
    unique: true,
  }
);

// Optimize order history queries

orderSchema.index({
  buyerId: 1,
  createdAt: -1,
});

orderSchema.index({
  sellerId: 1,
  createdAt: -1,
});

const Order =
  mongoose.models.Order ||
  mongoose.model("Order", orderSchema);

export default Order;
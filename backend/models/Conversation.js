import mongoose from "mongoose";

const conversationSchema = new mongoose.Schema(
  {
    productId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Product",
      required: true,
      immutable: true,
    },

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

    lastMessage: {
      type: String,
      default: "",
      maxlength: 1000,
    },

    lastMessageAt: {
      type: Date,
      default: null,
    },

    lastSequence: {
      type: Number,
      default: 0,
      min: 0,
      validate: Number.isSafeInteger,
    },

    buyerUnread: {
      type: Number,
      default: 0,
      min: 0,
    },

    sellerUnread: {
      type: Number,
      default: 0,
      min: 0,
    },
  },

  {
    timestamps: true,
    versionKey: false,
  }
);

// Prevent duplicate conversations

conversationSchema.index(
  {
    productId: 1,
    buyerId: 1,
    sellerId: 1,
  },
  {
    unique: true,
  }
);

// Buyer conversations

conversationSchema.index({
  buyerId: 1,
  updatedAt: -1,
});

// Seller conversations

conversationSchema.index({
  sellerId: 1,
  updatedAt: -1,
});

const Conversation =
  mongoose.models.Conversation ||
  mongoose.model("Conversation", conversationSchema);

export default Conversation;
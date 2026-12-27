import mongoose from "mongoose";

// Negotiation proposal history

const proposalSchema = new mongoose.Schema(
  {
    proposedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    amountPaise: {
      type: Number,
      min: 1,
      required: true,
      validate: Number.isSafeInteger,
    },

    proposedAt: {
      type: Date,
      default: Date.now,
    },
  },

  {
    _id: false,
  }
);

// Main offer schema

const offerSchema = new mongoose.Schema(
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

    proposedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    amountPaise: {
      type: Number,
      required: true,
      min: 1,
      validate: Number.isSafeInteger,
    },

    status: {
      type: String,
      enum: [
        "pending",
        "accepted",
        "rejected",
        "consumed",
      ],
      default: "pending",
    },

    revision: {
      type: Number,
      default: 0,
      min: 0,
    },

    expiresAt: {
      type: Date,
      required: true,
    },

    proposals: {
      type: [proposalSchema],
      default: [],
    },

    acceptedAt: {
      type: Date,
    },

    consumedAt: {
      type: Date,
    },
  },

  {
    timestamps: true,
    versionKey: false,
  }
);

// Indexes

offerSchema.index({
  buyerId: 1,
  createdAt: -1,
});

offerSchema.index({
  sellerId: 1,
  createdAt: -1,
});

offerSchema.index({
  productId: 1,
  status: 1,
  expiresAt: 1,
});

const Offer =
  mongoose.models.Offer ||
  mongoose.model("Offer", offerSchema);

export default Offer;
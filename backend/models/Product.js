import mongoose from "mongoose";

const productSchema = new mongoose.Schema(
  {
    sellerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      immutable: true,
    },

    categoryId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Category",
      required: true,
    },

    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 150,
    },

    description: {
      type: String,
      required: true,
      trim: true,
      maxlength: 5000,
    },

    brand: {
      type: String,
      default: "",
      trim: true,
    },

    type: {
      type: String,
      enum: ["new", "used"],
      required: true,
      immutable: true,
    },

    condition: {
      type: String,
      enum: ["new", "like-new", "good", "fair"],
      required: true,
    },

    pricePaise: {
      type: Number,
      required: true,
      min: 1,
      validate: Number.isSafeInteger,
    },

    stock: {
      type: Number,
      required: true,
      min: 0,
      validate: Number.isSafeInteger,
    },

    images: {
      type: [
        {
          publicId: String,
          url: String,
        },
      ],
      default: [],
    },

    location: {
      type: String,
      trim: true,
      default: "",
    },

    negotiable: {
      type: Boolean,
      default: false,
    },

    status: {
      type: String,
      enum: ["active", "archived"],
      default: "active",
    },

    // Product reservation for accepted offers

    reservation: {
      type: new mongoose.Schema(
        {
          offerId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Offer",
            required: true,
          },

          buyerId: {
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

          expiresAt: {
            type: Date,
            required: true,
          },
        },
        {
          _id: false,
        }
      ),

      default: undefined,
      select: false,
    },
  },

  {
    timestamps: true,
    versionKey: false,
  }
);

// Database indexes

// Product search

productSchema.index({
  name: "text",
  description: "text",
  brand: "text",
});

// Product filtering

productSchema.index({
  type: 1,
  status: 1,
  pricePaise: 1,
});

// Category-based filtering

productSchema.index({
  categoryId: 1,
  status: 1,
  createdAt: -1,
});

// Seller listings

productSchema.index({
  sellerId: 1,
  createdAt: -1,
});

// Reservation lookup

productSchema.index({
  "reservation.expiresAt": 1,
});

// Prevent model recompilation

const Product =
  mongoose.models.Product ||
  mongoose.model("Product", productSchema);

export default Product;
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
      max: 10000,
      validate: Number.isInteger,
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
  },

  {
    timestamps: true,
    versionKey: false,
  }
);

// Database indexes

productSchema.index({
  name: "text",
  description: "text",
  brand: "text",
});

productSchema.index({
  type: 1,
  status: 1,
  pricePaise: 1,
});

productSchema.index({
  categoryId: 1,
  status: 1,
  createdAt: -1,
});

productSchema.index({
  sellerId: 1,
  createdAt: -1,
});

const Product =
  mongoose.models.Product ||
  mongoose.model("Product", productSchema);

export default Product;
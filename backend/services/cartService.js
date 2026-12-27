import mongoose from "mongoose";

import Cart from "../models/Cart.js";
import Product from "../models/Product.js";

import { ApiError } from "../utils/ApiError.js";

export const MAX_CART_ITEMS = 50;

export const MAX_WISHLIST_ITEMS = 100;

// Validate MongoDB product ID

export const validateProductId = (productId) => {
  if (!mongoose.isObjectIdOrHexString(productId)) {
    throw new ApiError(400, "Invalid product ID");
  }

  return new mongoose.Types.ObjectId(productId);
};

// Reusable concurrency-safe update function

export const updateUserList = async (
  Model,
  userId,
  updateFunction
) => {
  const maxRetries = 3;

  for (let attempt = 0; attempt < maxRetries; attempt++) {
    let document = await Model.findById(userId);

    if (!document) {
      document = new Model({
        _id: userId,
      });
    }

    try {
      await updateFunction(document);

      await document.save();

      return document;
    } catch (error) {
      const isConflict =
        error.name === "VersionError" ||
        error.code === 11000;

      if (!isConflict) {
        throw error;
      }

      if (attempt === maxRetries - 1) {
        throw new ApiError(
          409,
          "Concurrent update detected. Please retry."
        );
      }
    }
  }
};

// Check product availability

export const getPurchasableProduct = async (
  productId,
  userId,
  quantity
) => {
  const product = await Product.findOne({
    _id: productId,
    status: "active",
  });

  if (!product) {
    throw new ApiError(404, "Product not found");
  }

  if (String(product.sellerId) === String(userId)) {
    throw new ApiError(
      400,
      "You cannot purchase your own product"
    );
  }

  if (product.type === "used" && quantity !== 1) {
    throw new ApiError(
      400,
      "Second-hand products allow only one unit"
    );
  }

  if (product.stock < quantity) {
    throw new ApiError(
      409,
      "Insufficient product stock"
    );
  }

  return product;
};

// Get cart and calculate current prices

export const getCartSummary = async (userId) => {
  const cart = await Cart.findById(userId).lean();

  const cartItems = cart?.items || [];

  const productIds = cartItems.map(
    (item) => item.productId
  );

  const products = await Product.find({
    _id: { $in: productIds },
    status: "active",
  })
    .select(
      "name pricePaise images stock type condition sellerId"
    )
    .lean();

  const productMap = new Map(
    products.map((product) => [
      String(product._id),
      product,
    ])
  );

  const items = cartItems.map((item) => {
    const product = productMap.get(
      String(item.productId)
    );

    const isOwnProduct =
      product &&
      String(product.sellerId) === String(userId);

    const available = Boolean(
      product &&
      !isOwnProduct &&
      product.stock >= item.quantity &&
      (
        product.type !== "used" ||
        item.quantity === 1
      )
    );

    return {
      productId: item.productId,

      product: product || null,

      quantity: item.quantity,

      available,

      subtotalPaise: available
        ? product.pricePaise * item.quantity
        : 0,
    };
  });

  const subtotalPaise = items.reduce(
    (total, item) => total + item.subtotalPaise,
    0
  );

  const totalQuantity = items.reduce(
    (total, item) => total + item.quantity,
    0
  );

  return {
    items,

    totalItems: items.length,

    totalQuantity,

    subtotalPaise,

    currency: "INR",

    canCheckout:
      items.length > 0 &&
      items.every((item) => item.available),
  };
};
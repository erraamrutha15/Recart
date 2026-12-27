import Wishlist from "../models/Wishlist.js";
import Product from "../models/Product.js";

import { ApiError } from "../utils/ApiError.js";

import {
  MAX_WISHLIST_ITEMS,
  validateProductId,
  updateUserList,
} from "../services/cartService.js";

// Reusable wishlist summary

const getWishlistData = async (userId) => {
  const wishlist = await Wishlist.findById(userId).lean();

  const productIds = wishlist?.productIds || [];

  const products = await Product.find({
    _id: { $in: productIds },
    status: "active",
  })
    .select(
      "name pricePaise images type stock condition location"
    )
    .lean();

  const productMap = new Map(
    products.map((product) => [
      String(product._id),
      product,
    ])
  );

  const items = productIds.map((productId) => {
    const product = productMap.get(
      String(productId)
    );

    return {
      productId,

      product: product || null,

      available: Boolean(
        product && product.stock > 0
      ),
    };
  });

  return {
    items,
    totalItems: items.length,
  };
};

// Get wishlist

export const getWishlist = async (req, res, next) => {
  try {
    const wishlist = await getWishlistData(
      req.user._id
    );

    res.status(200).json({
      success: true,
      data: wishlist,
    });
  } catch (error) {
    next(error);
  }
};

// Add product to wishlist

export const addToWishlist = async (
  req,
  res,
  next
) => {
  try {
    const productId = validateProductId(
      req.params.productId
    );

    const product = await Product.findOne({
      _id: productId,
      status: "active",
    });

    if (!product) {
      throw new ApiError(404, "Product not found");
    }

    await updateUserList(
      Wishlist,
      req.user._id,
      (wishlist) => {
        const alreadyExists = wishlist.productIds.some(
          (id) => String(id) === String(productId)
        );

        if (!alreadyExists) {
          if (
            wishlist.productIds.length >=
            MAX_WISHLIST_ITEMS
          ) {
            throw new ApiError(
              400,
              "Wishlist limit reached"
            );
          }

          wishlist.productIds.push(productId);
        }
      }
    );

    const wishlist = await getWishlistData(
      req.user._id
    );

    res.status(200).json({
      success: true,

      message: "Product saved to wishlist",

      data: wishlist,
    });
  } catch (error) {
    next(error);
  }
};

// Remove product from wishlist

export const removeFromWishlist = async (
  req,
  res,
  next
) => {
  try {
    const productId = validateProductId(
      req.params.productId
    );

    await updateUserList(
      Wishlist,
      req.user._id,
      (wishlist) => {
        wishlist.productIds =
          wishlist.productIds.filter(
            (id) => String(id) !== String(productId)
          );
      }
    );

    const wishlist = await getWishlistData(
      req.user._id
    );

    res.status(200).json({
      success: true,

      message: "Product removed from wishlist",

      data: wishlist,
    });
  } catch (error) {
    next(error);
  }
};

// Clear wishlist

export const clearWishlist = async (
  req,
  res,
  next
) => {
  try {
    await updateUserList(
      Wishlist,
      req.user._id,
      (wishlist) => {
        wishlist.productIds = [];
      }
    );

    res.status(200).json({
      success: true,

      message: "Wishlist cleared successfully",

      data: {
        items: [],
        totalItems: 0,
      },
    });
  } catch (error) {
    next(error);
  }
};
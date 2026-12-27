import Cart from "../models/Cart.js";

import { ApiError } from "../utils/ApiError.js";

import {
  MAX_CART_ITEMS,
  validateProductId,
  updateUserList,
  getPurchasableProduct,
  getCartSummary,
} from "../services/cartService.js";

// Get user's cart

export const getCart = async (req, res, next) => {
  try {
    const cart = await getCartSummary(req.user._id);

    res.status(200).json({
      success: true,
      data: cart,
    });
  } catch (error) {
    next(error);
  }
};

// Add product or set its quantity

export const setCartItem = async (req, res, next) => {
  try {
    const productId = validateProductId(
      req.params.productId
    );

    const { quantity } = req.validatedBody;

    await getPurchasableProduct(
      productId,
      req.user._id,
      quantity
    );

    await updateUserList(
      Cart,
      req.user._id,
      (cart) => {
        const existingItem = cart.items.find(
          (item) =>
            String(item.productId) === String(productId)
        );

        if (existingItem) {
          existingItem.quantity = quantity;
        } else {
          if (cart.items.length >= MAX_CART_ITEMS) {
            throw new ApiError(
              400,
              "Maximum cart item limit reached"
            );
          }

          cart.items.push({
            productId,
            quantity,
          });
        }
      }
    );

    const cart = await getCartSummary(req.user._id);

    res.status(200).json({
      success: true,
      message: "Cart updated successfully",
      data: cart,
    });
  } catch (error) {
    next(error);
  }
};

// Remove individual product

export const removeCartItem = async (
  req,
  res,
  next
) => {
  try {
    const productId = validateProductId(
      req.params.productId
    );

    await updateUserList(
      Cart,
      req.user._id,
      (cart) => {
        cart.items = cart.items.filter(
          (item) =>
            String(item.productId) !== String(productId)
        );
      }
    );

    const cart = await getCartSummary(req.user._id);

    res.status(200).json({
      success: true,
      message: "Product removed from cart",
      data: cart,
    });
  } catch (error) {
    next(error);
  }
};

// Clear entire cart

export const clearCart = async (req, res, next) => {
  try {
    await updateUserList(
      Cart,
      req.user._id,
      (cart) => {
        cart.items = [];
      }
    );

    const cart = await getCartSummary(req.user._id);

    res.status(200).json({
      success: true,
      message: "Cart cleared successfully",
      data: cart,
    });
  } catch (error) {
    next(error);
  }
};
import mongoose from "mongoose";

import Order from "../models/Order.js";

import { ApiError } from "../utils/ApiError.js";

import {
  placeOrder,
  cancelOrderById,
} from "../services/orderService.js";

import {
  orderQuerySchema,
} from "../validators/orderValidator.js";

// Validate MongoDB order ID

const validateOrderId = (orderId) => {
  if (!mongoose.isObjectIdOrHexString(orderId)) {
    throw new ApiError(400, "Invalid order ID");
  }
};

// Place order

export const createOrder = async (
  req,
  res,
  next
) => {
  try {
    const result = await placeOrder(
      req.user._id,
      req.validatedBody
    );

    res.status(result.reused ? 200 : 201).json({
      success: true,

      message: result.reused
        ? "Existing order returned"
        : "Order placed successfully",

      data: result.order,
    });
  } catch (error) {
    next(error);
  }
};

// Reusable order pagination function

const listOrders = async (req, res, filter) => {
  const result = orderQuerySchema.safeParse(
    req.query
  );

  if (!result.success) {
    throw new ApiError(
      400,
      "Invalid order filters"
    );
  }

  const {
    page,
    limit,
    status,
  } = result.data;

  if (status) {
    filter.status = status;
  }

  const [orders, total] = await Promise.all([
    Order.find(filter)
      .sort({ createdAt: -1, _id: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),

    Order.countDocuments(filter),
  ]);

  res.status(200).json({
    success: true,

    data: orders,

    pagination: {
      page,
      limit,
      total,

      totalPages: Math.ceil(total / limit),
    },
  });
};

// Buyer order history

export const getMyOrders = async (
  req,
  res,
  next
) => {
  try {
    await listOrders(req, res, {
      buyerId: req.user._id,
    });
  } catch (error) {
    next(error);
  }
};

// Seller order history

export const getSellerOrders = async (
  req,
  res,
  next
) => {
  try {
    await listOrders(req, res, {
      sellerId: req.user._id,
    });
  } catch (error) {
    next(error);
  }
};

// Single order details

export const getOrderById = async (
  req,
  res,
  next
) => {
  try {
    validateOrderId(req.params.id);

    const order = await Order.findOne({
      _id: req.params.id,

      $or: [
        { buyerId: req.user._id },
        { sellerId: req.user._id },
      ],
    }).lean();

    if (!order) {
      throw new ApiError(404, "Order not found");
    }

    res.status(200).json({
      success: true,
      data: order,
    });
  } catch (error) {
    next(error);
  }
};

// Seller updates order status

export const updateOrderStatus = async (
  req,
  res,
  next
) => {
  try {
    validateOrderId(req.params.id);

    const { status } = req.validatedBody;

    const previousStatuses = {
      confirmed: "placed",
      shipped: "confirmed",
      delivered: "shipped",
    };

    const order = await Order.findOneAndUpdate(
      {
        _id: req.params.id,

        sellerId: req.user._id,

        paymentMethod: "cod",

        status: previousStatuses[status],
      },

      {
        $set: {
          status,
        },

        $push: {
          statusHistory: {
            status,

            updatedAt: new Date(),
          },
        },
      },

      {
        returnDocument: "after",

        runValidators: true,
      }
    );

    if (!order) {
      throw new ApiError(
        409,
        "Invalid order status transition"
      );
    }

    res.status(200).json({
      success: true,

      message: "Order status updated successfully",

      data: order,
    });
  } catch (error) {
    next(error);
  }
};

// Cancel order

export const cancelOrder = async (
  req,
  res,
  next
) => {
  try {
    validateOrderId(req.params.id);

    const order = await cancelOrderById(
      req.params.id,
      req.user._id
    );

    res.status(200).json({
      success: true,

      message: "Order cancelled and stock restored",

      data: order,
    });
  } catch (error) {
    next(error);
  }
};
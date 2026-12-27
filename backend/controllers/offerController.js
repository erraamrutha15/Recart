import mongoose from "mongoose";

import Offer from "../models/Offer.js";

import { ApiError } from "../utils/ApiError.js";

import * as offerService from "../services/offerService.js";

import {
  offerQuerySchema,
} from "../validators/offerValidator.js";

const validateId = (id) => {
  if (!mongoose.isObjectIdOrHexString(id)) {
    throw new ApiError(400, "Invalid offer ID");
  }
};

// Create new offer

export const makeOffer = async (
  req,
  res,
  next
) => {
  try {
    const offer = await offerService.createOffer(
      req.user._id,

      req.validatedBody
    );

    res.status(201).json({
      success: true,

      message: "Offer submitted successfully",

      data: offer,
    });
  } catch (error) {
    next(error);
  }
};

// View all negotiations

export const getMyOffers = async (
  req,
  res,
  next
) => {
  try {
    const result = offerQuerySchema.safeParse(
      req.query
    );

    if (!result.success) {
      throw new ApiError(
        400,
        "Invalid pagination"
      );
    }

    const { page, limit } = result.data;

    const filter = {
      $or: [
        { buyerId: req.user._id },

        { sellerId: req.user._id },
      ],
    };

    const [offers, total] = await Promise.all([
      Offer.find(filter)

        .populate(
          "productId",
          "name images pricePaise type stock status"
        )

        .sort({
          createdAt: -1,
          _id: -1,
        })

        .skip((page - 1) * limit)

        .limit(limit)

        .lean(),

      Offer.countDocuments(filter),
    ]);

    const now = new Date();

    const data = offers.map((offer) => ({
      ...offer,

      status:
        ["pending", "accepted"].includes(
          offer.status
        ) &&
        offer.expiresAt <= now

          ? "expired"

          : offer.status,
    }));

    res.status(200).json({
      success: true,

      data,

      pagination: {
        page,
        limit,
        total,

        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    next(error);
  }
};

// Accept offer

export const acceptOffer = async (
  req,
  res,
  next
) => {
  try {
    validateId(req.params.id);

    const offer = await offerService.acceptOffer(
      req.params.id,

      req.user._id,

      req.validatedBody.revision
    );

    res.status(200).json({
      success: true,

      message: "Offer accepted. Product reserved for 30 minutes.",

      data: offer,
    });
  } catch (error) {
    next(error);
  }
};

// Counteroffer

export const counterOffer = async (
  req,
  res,
  next
) => {
  try {
    validateId(req.params.id);

    const offer =
      await offerService.createCounterOffer(
        req.params.id,

        req.user._id,

        req.validatedBody
      );

    res.status(200).json({
      success: true,

      message: "Counteroffer submitted",

      data: offer,
    });
  } catch (error) {
    next(error);
  }
};

// Reject offer

export const rejectOffer = async (
  req,
  res,
  next
) => {
  try {
    validateId(req.params.id);

    const offer = await offerService.rejectOffer(
      req.params.id,

      req.user._id,

      req.validatedBody.revision
    );

    res.status(200).json({
      success: true,

      message: "Offer rejected",

      data: offer,
    });
  } catch (error) {
    next(error);
  }
};
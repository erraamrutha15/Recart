import mongoose from "mongoose";

import Offer from "../models/Offer.js";
import Product from "../models/Product.js";
import User from "../models/User.js";

import { ApiError } from "../utils/ApiError.js";

const PENDING_DURATION = 48 * 60 * 60 * 1000;

const RESERVATION_DURATION = 30 * 60 * 1000;

// Check whether product has an active reservation

export const getActiveReservation = (
  product,
  now = new Date()
) => {
  const reservation = product?.reservation;

  if (
    reservation?.expiresAt &&
    new Date(reservation.expiresAt) > now
  ) {
    return reservation;
  }

  return null;
};

// MongoDB filter for an unreserved product

export const unreservedProductFilter = (
  now = new Date()
) => ({
  $or: [
    {
      "reservation.expiresAt": {
        $exists: false,
      },
    },

    {
      "reservation.expiresAt": {
        $lte: now,
      },
    },
  ],
});

// Check offer ownership and current revision

const responseFilter = (
  offerId,
  userId,
  revision,
  now
) => ({
  _id: offerId,

  $or: [
    { buyerId: userId },
    { sellerId: userId },
  ],

  proposedBy: {
    $ne: userId,
  },

  revision,

  status: "pending",

  expiresAt: {
    $gt: now,
  },
});

// Create buyer offer

export const createOffer = async (
  buyerId,
  data
) => {
  const product = await Product.findOne({
    _id: data.productId,

    type: "used",

    negotiable: true,

    status: "active",

    stock: 1,

    ...unreservedProductFilter(),
  });

  if (!product) {
    throw new ApiError(
      409,
      "Product is unavailable for negotiation"
    );
  }

  if (
    String(product.sellerId) === String(buyerId)
  ) {
    throw new ApiError(
      400,
      "Cannot make an offer on your own product"
    );
  }

  if (data.amountPaise > product.pricePaise) {
    throw new ApiError(
      400,
      "Offer cannot exceed the listed price"
    );
  }

  const seller = await User.findOne({
    _id: product.sellerId,

    isActive: true,

    roles: {
      $in: ["seller", "admin"],
    },
  });

  if (!seller) {
    throw new ApiError(
      409,
      "Seller is unavailable"
    );
  }

  const now = new Date();

  return Offer.create({
    productId: product._id,

    buyerId,

    sellerId: product.sellerId,

    proposedBy: buyerId,

    amountPaise: data.amountPaise,

    status: "pending",

    expiresAt: new Date(
      now.getTime() + PENDING_DURATION
    ),

    proposals: [
      {
        proposedBy: buyerId,

        amountPaise: data.amountPaise,

        proposedAt: now,
      },
    ],
  });
};

// Submit counteroffer

export const createCounterOffer = async (
  offerId,
  userId,
  data
) => {
  const now = new Date();

  const filter = responseFilter(
    offerId,

    userId,

    data.revision,

    now
  );

  const offer = await Offer.findOne(filter);

  if (!offer) {
    throw new ApiError(
      409,
      "Offer expired, changed or is unavailable"
    );
  }

  if (offer.revision >= 20) {
    throw new ApiError(
      409,
      "Negotiation limit reached"
    );
  }

  const product = await Product.findOne({
    _id: offer.productId,

    type: "used",

    negotiable: true,

    status: "active",

    stock: 1,

    ...unreservedProductFilter(now),
  });

  if (
    !product ||
    data.amountPaise > product.pricePaise
  ) {
    throw new ApiError(
      409,
      "Product unavailable or invalid offer price"
    );
  }

  const updatedOffer =
    await Offer.findOneAndUpdate(
      filter,

      {
        $set: {
          proposedBy: userId,

          amountPaise: data.amountPaise,

          expiresAt: new Date(
            now.getTime() + PENDING_DURATION
          ),
        },

        $inc: {
          revision: 1,
        },

        $push: {
          proposals: {
            proposedBy: userId,

            amountPaise: data.amountPaise,

            proposedAt: now,
          },
        },
      },

      {
        returnDocument: "after",

        runValidators: true,
      }
    );

  if (!updatedOffer) {
    throw new ApiError(
      409,
      "Offer changed. Refresh and retry."
    );
  }

  return updatedOffer;
};

// Accept offer and reserve product atomically

export const acceptOffer = async (
  offerId,
  userId,
  revision
) => {
  return mongoose.connection.transaction(
    async (session) => {
      const now = new Date();

      const filter = responseFilter(
        offerId,

        userId,

        revision,

        now
      );

      const offer = await Offer.findOne(
        filter
      ).session(session);

      if (!offer) {
        throw new ApiError(
          409,
          "Offer expired, changed or unavailable"
        );
      }

      const buyer = await User.findOne({
        _id: offer.buyerId,
        isActive: true,
      }).session(session);

      const seller = await User.findOne({
        _id: offer.sellerId,
        isActive: true,
        roles: { $in: ["seller", "admin"] },
      }).session(session);

      if (!buyer || !seller) {
        throw new ApiError(
          409,
          "Buyer or seller unavailable"
        );
      }

      const expiresAt = new Date(
        now.getTime() + RESERVATION_DURATION
      );

      // Reserve product for this particular buyer

      const product = await Product.findOneAndUpdate(
        {
          _id: offer.productId,

          sellerId: offer.sellerId,

          type: "used",

          status: "active",

          negotiable: true,

          stock: 1,

          pricePaise: {
            $gte: offer.amountPaise,
          },

          ...unreservedProductFilter(now),
        },

        {
          $set: {
            reservation: {
              offerId: offer._id,

              buyerId: offer.buyerId,

              amountPaise: offer.amountPaise,

              expiresAt,
            },
          },
        },

        {
          session,

          returnDocument: "after",
        }
      );

      if (!product) {
        throw new ApiError(
          409,
          "Product already sold, reserved or changed"
        );
      }

      const acceptedOffer =
        await Offer.findOneAndUpdate(
          filter,

          {
            $set: {
              status: "accepted",

              acceptedAt: now,

              expiresAt,
            },

            $inc: {
              revision: 1,
            },
          },

          {
            session,

            returnDocument: "after",
          }
        );

      if (!acceptedOffer) {
        throw new ApiError(
          409,
          "Offer changed while accepting"
        );
      }

      return acceptedOffer;
    }
  );
};

// Reject pending offer

export const rejectOffer = async (
  offerId,
  userId,
  revision
) => {
  const offer = await Offer.findOneAndUpdate(
    responseFilter(
      offerId,

      userId,

      revision,

      new Date()
    ),

    {
      $set: {
        status: "rejected",
      },

      $inc: {
        revision: 1,
      },
    },

    {
      returnDocument: "after",
    }
  );

  if (!offer) {
    throw new ApiError(
      409,
      "Offer is not available for rejection"
    );
  }

  return offer;
};
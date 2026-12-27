import mongoose from "mongoose";

import User from "../models/User.js";

import { ApiError } from "../utils/ApiError.js";

export const MAX_ADDRESSES = 10;

// Validate address ID

export const validateAddressId = (addressId) => {
  if (!mongoose.isObjectIdOrHexString(addressId)) {
    throw new ApiError(400, "Invalid address ID");
  }

  return new mongoose.Types.ObjectId(addressId);
};

// Find address inside user's address array

export const findAddressIndex = (
  addresses,
  addressId
) => {
  const index = addresses.findIndex(
    (address) =>
      String(address._id) === String(addressId)
  );

  if (index === -1) {
    throw new ApiError(404, "Address not found");
  }

  return index;
};

// Ensure exactly one default address when addresses exist

export const normalizeDefaultAddress = (
  addresses
) => {
  if (addresses.length === 0) {
    return [];
  }

  let defaultIndex = addresses.findIndex(
    (address) => address.isDefault === true
  );

  if (defaultIndex === -1) {
    defaultIndex = 0;
  }

  return addresses.map((address, index) => ({
    ...address,
    isDefault: index === defaultIndex,
  }));
};

// Update addresses safely during simultaneous requests

export const updateUserAddresses = async (
  userId,
  updateFunction
) => {
  const maxRetries = 3;

  for (
    let attempt = 0;
    attempt < maxRetries;
    attempt++
  ) {
    const user = await User.findOne({
      _id: userId,
      isActive: true,
    })
      .select("addresses addressVersion")
      .lean();

    if (!user) {
      throw new ApiError(404, "User not found");
    }

    const addresses = user.addresses || [];

    const version = user.addressVersion;

    const updatedAddresses =
      updateFunction(addresses);

    const normalizedAddresses =
      normalizeDefaultAddress(updatedAddresses);

    const updatedUser =
      await User.findOneAndUpdate(
        {
          _id: userId,
          isActive: true,

          // Also support older users without this field

          addressVersion:
            version === undefined
              ? { $exists: false }
              : version,
        },

        {
          $set: {
            addresses: normalizedAddresses,
          },

          $inc: {
            addressVersion: 1,
          },
        },

        {
          returnDocument: "after",
          runValidators: true,
        }
      ).select("addresses");

    if (updatedUser) {
      return updatedUser.addresses;
    }
  }

  throw new ApiError(
    409,
    "Address changed unexpectedly. Please retry."
  );
};
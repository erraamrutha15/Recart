import mongoose from "mongoose";

import User from "../models/User.js";

import { ApiError } from "../utils/ApiError.js";

import {
  MAX_ADDRESSES,
  validateAddressId,
  findAddressIndex,
  updateUserAddresses,
} from "../services/addressService.js";

// Get all saved addresses

export const getAddresses = async (
  req,
  res,
  next
) => {
  try {
    const user = await User.findOne({
      _id: req.user._id,
      isActive: true,
    })
      .select("addresses")
      .lean();

    if (!user) {
      throw new ApiError(404, "User not found");
    }

    res.status(200).json({
      success: true,
      data: user.addresses,
    });
  } catch (error) {
    next(error);
  }
};

// Add new address

export const addAddress = async (
  req,
  res,
  next
) => {
  try {
    const newAddress = {
      _id: new mongoose.Types.ObjectId(),
      ...req.validatedBody,
    };

    const addresses = await updateUserAddresses(
      req.user._id,

      (existingAddresses) => {
        if (
          existingAddresses.length >= MAX_ADDRESSES
        ) {
          throw new ApiError(
            400,
            "Maximum 10 addresses allowed"
          );
        }

        const makeDefault =
          existingAddresses.length === 0 ||
          newAddress.isDefault;

        const updatedAddresses =
          existingAddresses.map((address) => ({
            ...address,

            isDefault: makeDefault
              ? false
              : address.isDefault,
          }));

        updatedAddresses.push({
          ...newAddress,
          isDefault: makeDefault,
        });

        return updatedAddresses;
      }
    );

    res.status(201).json({
      success: true,

      message: "Address added successfully",

      data: addresses,
    });
  } catch (error) {
    next(error);
  }
};

// Update address

export const updateAddress = async (
  req,
  res,
  next
) => {
  try {
    const addressId = validateAddressId(
      req.params.addressId
    );

    const addresses = await updateUserAddresses(
      req.user._id,

      (existingAddresses) => {
        const index = findAddressIndex(
          existingAddresses,
          addressId
        );

        existingAddresses[index] = {
          ...existingAddresses[index],
          ...req.validatedBody,
        };

        return existingAddresses;
      }
    );

    res.status(200).json({
      success: true,

      message: "Address updated successfully",

      data: addresses,
    });
  } catch (error) {
    next(error);
  }
};

// Select default address

export const setDefaultAddress = async (
  req,
  res,
  next
) => {
  try {
    const addressId = validateAddressId(
      req.params.addressId
    );

    const addresses = await updateUserAddresses(
      req.user._id,

      (existingAddresses) => {
        findAddressIndex(
          existingAddresses,
          addressId
        );

        return existingAddresses.map((address) => ({
          ...address,

          isDefault:
            String(address._id) === String(addressId),
        }));
      }
    );

    res.status(200).json({
      success: true,

      message: "Default address updated successfully",

      data: addresses,
    });
  } catch (error) {
    next(error);
  }
};

// Delete address

export const deleteAddress = async (
  req,
  res,
  next
) => {
  try {
    const addressId = validateAddressId(
      req.params.addressId
    );

    const addresses = await updateUserAddresses(
      req.user._id,

      (existingAddresses) => {
        findAddressIndex(
          existingAddresses,
          addressId
        );

        return existingAddresses.filter(
          (address) =>
            String(address._id) !== String(addressId)
        );
      }
    );

    res.status(200).json({
      success: true,

      message: "Address deleted successfully",

      data: addresses,
    });
  } catch (error) {
    next(error);
  }
};
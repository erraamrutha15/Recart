import mongoose from "mongoose";

import Product from "../models/Product.js";

import { ApiError } from "../utils/ApiError.js";

import {
  MAX_IMAGES,
  generateUploadSignature,
  verifyUploadedImage,
} from "../services/uploadService.js";

// Find product belonging to logged-in seller

const findOwnedProduct = async (productId, sellerId) => {
  if (!mongoose.isObjectIdOrHexString(productId)) {
    throw new ApiError(400, "Invalid product ID");
  }

  const product = await Product.findOne({
    _id: productId,
    sellerId,
    status: "active",
  });

  if (!product) {
    throw new ApiError(404, "Product not found");
  }

  return product;
};

// Generate upload signature

export const getUploadSignature = async (
  req,
  res,
  next
) => {
  try {
    const product = await findOwnedProduct(
      req.params.productId,
      req.user._id
    );

    if (product.images.length >= MAX_IMAGES) {
      throw new ApiError(
        400,
        "Maximum 5 images allowed per product"
      );
    }

    const uploadData = await generateUploadSignature(
      req.user._id,
      product._id
    );

    res.status(200).json({
      success: true,
      data: uploadData,
    });
  } catch (error) {
    next(error);
  }
};

// Verify and attach image to product

export const attachProductImage = async (
  req,
  res,
  next
) => {
  try {
    const product = await findOwnedProduct(
      req.params.productId,
      req.user._id
    );

    const { publicId } = req.validatedBody;

    // Allow safe retries

    if (
      product.images.some(
        (image) => image.publicId === publicId
      )
    ) {
      return res.status(200).json({
        success: true,
        message: "Image already attached",
        data: product.images,
      });
    }

    if (product.images.length >= MAX_IMAGES) {
      throw new ApiError(
        400,
        "Maximum 5 images allowed per product"
      );
    }

    const image = await verifyUploadedImage(
      req.user._id,
      product._id,
      publicId
    );

    const updatedProduct = await Product.findOneAndUpdate(
      {
        _id: product._id,

        sellerId: req.user._id,

        status: "active",

        "images.publicId": {
          $ne: publicId,
        },

        $expr: {
          $lt: [
            { $size: "$images" },
            MAX_IMAGES,
          ],
        },
      },
      {
        $push: {
          images: image,
        },
      },
      {
        returnDocument: "after",
        runValidators: true,
      }
    );

    if (!updatedProduct) {
      throw new ApiError(
        409,
        "Product images changed. Refresh and retry."
      );
    }

    res.status(201).json({
      success: true,

      message: "Product image added successfully",

      data: updatedProduct.images,
    });
  } catch (error) {
    next(error);
  }
};

// Remove image from product listing

export const removeProductImage = async (
  req,
  res,
  next
) => {
  try {
    const product = await findOwnedProduct(
      req.params.productId,
      req.user._id
    );

    const { publicId } = req.params;

    const updatedProduct = await Product.findOneAndUpdate(
      {
        _id: product._id,

        sellerId: req.user._id,

        status: "active",

        "images.publicId": publicId,
      },
      {
        $pull: {
          images: {
            publicId,
          },
        },
      },
      {
        returnDocument: "after",
      }
    );

    if (!updatedProduct) {
      throw new ApiError(404, "Product image not found");
    }

    res.status(200).json({
      success: true,

      message: "Image removed from product",

      data: updatedProduct.images,
    });
  } catch (error) {
    next(error);
  }
};
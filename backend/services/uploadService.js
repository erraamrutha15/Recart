import { randomUUID } from "node:crypto";

import { getCloudinary } from "../config/cloudinary.js";
import { env } from "../config/env.js";

import UploadQuota from "../models/UploadQuota.js";

import { ApiError } from "../utils/ApiError.js";

export const MAX_IMAGES = 5;

const MAX_IMAGE_SIZE = 5 * 1024 * 1024;

const allowedFormats = ["jpg", "jpeg", "png", "webp"];

// Limit requests per seller

const consumeQuota = async (sellerId, action) => {
  const hour = Math.floor(Date.now() / 3600000);

  const limit = action === "sign" ? 20 : 40;

  const quotaId = `${sellerId}:${action}:${hour}`;

  try {
    await UploadQuota.updateOne(
      {
        _id: quotaId,
        count: { $lt: limit },
      },
      {
        $inc: { count: 1 },

        $setOnInsert: {
          expiresAt: new Date((hour + 2) * 3600000),
        },
      },
      {
        upsert: true,
        setDefaultsOnInsert: false,
      }
    );
  } catch (error) {
    if (error.code === 11000) {
      throw new ApiError(
        429,
        "Image upload request limit reached"
      );
    }

    throw error;
  }
};

// Generate a product-specific image prefix

const getImagePrefix = (sellerId, productId) => {
  return `recart_${sellerId}_${productId}_`;
};

// Generate a signed upload request

export const generateUploadSignature = async (
  sellerId,
  productId
) => {
  const cloudinary = getCloudinary();

  await consumeQuota(sellerId, "sign");

  const timestamp = Math.floor(Date.now() / 1000);

  const uniqueId = randomUUID().replaceAll("-", "");

  const publicId =
    getImagePrefix(sellerId, productId) + uniqueId;

  const params = {
    timestamp,

    public_id: publicId,

    overwrite: "false",

    allowed_formats: "jpg,jpeg,png,webp",

    type: "upload",
  };

  const signature = cloudinary.utils.api_sign_request(
    params,
    env.CLOUDINARY_API_SECRET
  );

  return {
    uploadUrl:
      `https://api.cloudinary.com/v1_1/` +
      `${env.CLOUDINARY_CLOUD_NAME}/image/upload`,

    apiKey: env.CLOUDINARY_API_KEY,

    signature,

    params,
  };
};

// Verify that an uploaded image belongs to this product

export const verifyUploadedImage = async (
  sellerId,
  productId,
  publicId
) => {
  const cloudinary = getCloudinary();

  const prefix = getImagePrefix(sellerId, productId);

  const suffix = publicId.slice(prefix.length);

  if (
    !publicId.startsWith(prefix) ||
    !/^[a-f0-9]{32}$/.test(suffix)
  ) {
    throw new ApiError(
      403,
      "Image does not belong to this product"
    );
  }

  await consumeQuota(sellerId, "verify");

  let asset;

  try {
    asset = await cloudinary.api.resource(
      publicId,
      {
        resource_type: "image",
        type: "upload",
      }
    );
  } catch (error) {
    const code =
      error.http_code || error.error?.http_code;

    if (code === 404) {
      throw new ApiError(404, "Uploaded image not found");
    }

    throw new ApiError(
      503,
      "Unable to verify uploaded image"
    );
  }

  if (
    asset.public_id !== publicId ||
    asset.resource_type !== "image" ||
    asset.type !== "upload" ||
    !allowedFormats.includes(asset.format) ||
    !Number.isFinite(asset.bytes) ||
    asset.bytes <= 0 ||
    asset.bytes > MAX_IMAGE_SIZE ||
    !asset.secure_url?.startsWith("https://")
  ) {
    throw new ApiError(
      400,
      "Unsupported image or image exceeds 5 MB"
    );
  }

  return {
    publicId: asset.public_id,
    url: asset.secure_url,
  };
};
import dotenv from "dotenv";

import { fileURLToPath } from "node:url";

// Load backend/.env during local development

dotenv.config({
  path: fileURLToPath(
    new URL("../.env", import.meta.url)
  ),

  quiet: true,
});

// Required environment variable helper

const required = (name) => {
  const value = process.env[name]?.trim();

  if (!value) {
    throw new Error(
      `Missing environment variable: ${name}`
    );
  }

  return value;
};

// Optional environment variable helper

const optional = (name) => {
  return process.env[name]?.trim() || "";
};

// Application environment

const NODE_ENV =
  process.env.NODE_ENV || "development";

const IS_PRODUCTION =
  NODE_ENV === "production" ||
  process.env.VERCEL === "1";

// Port validation

const PORT = Number(
  process.env.PORT || 5000
);

if (
  !Number.isInteger(PORT) ||
  PORT <= 0 ||
  PORT > 65535
) {
  throw new Error("Invalid PORT");
}

// Frontend URL configuration

const FRONTEND_URL = IS_PRODUCTION
  ? required("FRONTEND_URL")
  : optional("FRONTEND_URL") ||
    "http://localhost:5173";

// Convert frontend URLs into valid origins

const ALLOWED_ORIGINS = [
  ...new Set(
    FRONTEND_URL

      .split(",")

      .map((value) => value.trim())

      .filter(Boolean)

      .map((value) => {
        const url = new URL(value);

        if (
          !["http:", "https:"].includes(
            url.protocol
          ) ||
          url.username ||
          url.password ||
          url.pathname !== "/" ||
          url.search ||
          url.hash
        ) {
          throw new Error(
            "FRONTEND_URL must contain valid website origins"
          );
        }

        return url.origin;
      })
  ),
];

if (ALLOWED_ORIGINS.length === 0) {
  throw new Error(
    "At least one frontend origin is required"
  );
}

// MongoDB

const MONGODB_URI =
  required("MONGODB_URI");

if (
  !MONGODB_URI.startsWith("mongodb://") &&
  !MONGODB_URI.startsWith("mongodb+srv://")
) {
  throw new Error(
    "Invalid MongoDB connection URI"
  );
}

// Environment configuration

export const env = Object.freeze({
  NODE_ENV,

  IS_PRODUCTION,

  PORT,

  FRONTEND_URL,

  ALLOWED_ORIGINS:
    Object.freeze(ALLOWED_ORIGINS),

  // MongoDB

  MONGODB_URI,

  // Clerk

  CLERK_PUBLISHABLE_KEY:
    required("CLERK_PUBLISHABLE_KEY"),

  CLERK_SECRET_KEY:
    required("CLERK_SECRET_KEY"),

  CLERK_WEBHOOK_SECRET:
    optional("CLERK_WEBHOOK_SECRET") ||
    optional("CLERK_WEBHOOK_SIGNING_SECRET"),

  CLERK_WEBHOOK_SIGNING_SECRET:
    optional("CLERK_WEBHOOK_SIGNING_SECRET") ||
    optional("CLERK_WEBHOOK_SECRET"),

  // Cloudinary

  CLOUDINARY_CLOUD_NAME:
    optional("CLOUDINARY_CLOUD_NAME"),

  CLOUDINARY_API_KEY:
    optional("CLOUDINARY_API_KEY"),

  CLOUDINARY_API_SECRET:
    optional("CLOUDINARY_API_SECRET"),

  // Pusher

  PUSHER_APP_ID:
    optional("PUSHER_APP_ID"),

  PUSHER_KEY:
    optional("PUSHER_KEY"),

  PUSHER_SECRET:
    optional("PUSHER_SECRET"),

  PUSHER_CLUSTER:
    optional("PUSHER_CLUSTER"),

  // Upstash Redis

  UPSTASH_REDIS_REST_URL:
    optional("UPSTASH_REDIS_REST_URL"),

  UPSTASH_REDIS_REST_TOKEN:
    optional("UPSTASH_REDIS_REST_TOKEN"),

  REDIS_NAMESPACE:
    optional("REDIS_NAMESPACE"),

  // Razorpay - reserved for future integration

  RAZORPAY_KEY_ID:
    optional("RAZORPAY_KEY_ID"),

  RAZORPAY_KEY_SECRET:
    optional("RAZORPAY_KEY_SECRET"),

  RAZORPAY_WEBHOOK_SECRET:
    optional("RAZORPAY_WEBHOOK_SECRET"),
});
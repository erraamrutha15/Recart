import dotenv from "dotenv";

dotenv.config();

const requiredVariables = [
  "FRONTEND_URL",
  "MONGODB_URI",
  "CLERK_PUBLISHABLE_KEY",
  "CLERK_SECRET_KEY",
];

for (const variable of requiredVariables) {
  if (!process.env[variable]) {
    throw new Error(
      `Missing environment variable: ${variable}`
    );
  }
}

const port = Number(process.env.PORT || 5000);

if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error("Invalid PORT");
}

const allowedOrigins = process.env.FRONTEND_URL
  .split(",")
  .map((url) => new URL(url.trim()).origin);

export const env = {
  PORT: port,

  NODE_ENV: process.env.NODE_ENV || "development",

  ALLOWED_ORIGINS: allowedOrigins,

  MONGODB_URI: process.env.MONGODB_URI,

  CLERK_PUBLISHABLE_KEY:
    process.env.CLERK_PUBLISHABLE_KEY,

  CLERK_SECRET_KEY:
    process.env.CLERK_SECRET_KEY,

  CLOUDINARY_CLOUD_NAME:
    process.env.CLOUDINARY_CLOUD_NAME,

  CLOUDINARY_API_KEY:
    process.env.CLOUDINARY_API_KEY,

  CLOUDINARY_API_SECRET:
    process.env.CLOUDINARY_API_SECRET,
};
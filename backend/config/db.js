import mongoose from "mongoose";
import { env } from "./env.js";

let cached = globalThis.mongooseCache;

if (!cached) {
  cached = globalThis.mongooseCache = {
    connection: null,
    promise: null,
  };
}

export const connectDB = async () => {
  if (
    cached.connection &&
    mongoose.connection.readyState === 1
  ) {
    return cached.connection;
  }

  if (!cached.promise) {
    cached.promise = mongoose.connect(env.MONGODB_URI, {
      maxPoolSize: 5,
      minPoolSize: 0,
      serverSelectionTimeoutMS: 10000,
      bufferCommands: false,
    });
  }

  try {
    cached.connection = await cached.promise;

    console.log("MongoDB connected successfully");

    return cached.connection;
  } catch (error) {
    cached.connection = null;

    console.error(
      "MongoDB connection failed:",
      error.name
    );

    throw error;
  } finally {
    cached.promise = null;
  }
};
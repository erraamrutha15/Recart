import mongoose from "mongoose";

import { env } from "./env.js";

// Reuse MongoDB connections

let cached = globalThis.mongooseCache;

if (!cached) {
  cached = globalThis.mongooseCache = {
    connection: null,
    promise: null,
  };
}

export const connectDB = async () => {
  // Reuse existing connection

  if (
    cached.connection &&
    mongoose.connection.readyState === 1
  ) {
    return cached.connection;
  }

  // Create connection only if required

  if (!cached.promise) {
    cached.promise = mongoose.connect(
      env.MONGODB_URI,

      {
        maxPoolSize: 5,

        minPoolSize: 0,

        serverSelectionTimeoutMS: 10000,

        bufferCommands: false,

        autoIndex: !env.IS_PRODUCTION,
      }
    );
  }

  const pendingConnection = cached.promise;

  try {
    const connection =
      await pendingConnection;

    cached.connection = connection;

    return connection;
  } catch (error) {
    if (
      cached.promise === pendingConnection
    ) {
      cached.connection = null;
    }

    console.error(
      "MongoDB connection failed:",
      error.name
    );

    throw error;
  } finally {
    if (
      cached.promise === pendingConnection
    ) {
      cached.promise = null;
    }
  }
};
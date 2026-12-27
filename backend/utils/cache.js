import {
  createHash,
  randomUUID,
} from "node:crypto";

import {
  getRedis,
  redisNamespace,
} from "../config/redis.js";

const VERSION_KEY =
  `${redisNamespace}:catalog:version`;

// Limit how long we wait for optional Redis calls

const withTimeout = async (
  operation,
  timeoutMs = 1000
) => {
  let timer;

  try {
    return await Promise.race([
      operation(),

      new Promise((_, reject) => {
        timer = setTimeout(() => {
          reject(
            new Error("Redis request timed out")
          );
        }, timeoutMs);
      }),
    ]);
  } finally {
    clearTimeout(timer);
  }
};

// Generate a cache key

export const createCacheKey = async (
  resource,
  requestUrl
) => {
  try {
    const redis = getRedis();

    if (!redis) {
      return null;
    }

    const version = await withTimeout(
      () => redis.get(VERSION_KEY)
    );

    const hash = createHash("sha256")
      .update(requestUrl)
      .digest("hex");

    return `${redisNamespace}:catalog:${
      version || "initial"
    }:${resource}:${hash}`;
  } catch (error) {
    console.warn(
      "Cache key creation failed:",
      error.name
    );

    return null;
  }
};

// Get cached data

export const getCache = async (key) => {
  if (!key) {
    return null;
  }

  try {
    const redis = getRedis();

    if (!redis) {
      return null;
    }

    return await withTimeout(
      () => redis.get(key)
    );
  } catch (error) {
    console.warn(
      "Cache read failed:",
      error.name
    );

    return null;
  }
};

// Save data in Redis

export const setCache = async (
  key,
  data,
  ttlSeconds = 30
) => {
  if (!key) {
    return false;
  }

  try {
    const redis = getRedis();

    if (!redis) {
      return false;
    }

    await withTimeout(
      () =>
        redis.set(
          key,

          data,

          {
            ex: ttlSeconds,
          }
        )
    );

    return true;
  } catch (error) {
    console.warn(
      "Cache write failed:",
      error.name
    );

    return false;
  }
};

// Invalidate public catalog cache

export const invalidateCatalogCache =
  async () => {
    try {
      const redis = getRedis();

      if (!redis) {
        return false;
      }

      await withTimeout(
        () =>
          redis.set(
            VERSION_KEY,
            randomUUID()
          )
      );

      return true;
    } catch (error) {
      console.warn(
        "Cache invalidation failed:",
        error.name
      );

      return false;
    }
  };
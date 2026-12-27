import { Ratelimit } from "@upstash/ratelimit";

import { createHash } from "node:crypto";

import { isIP } from "node:net";

import {
  getRedis,
  redisNamespace,
} from "../config/redis.js";

const limiters = new Map();

// Generate a stable identifier

const hashIdentifier = (value) => {
  return createHash("sha256")
    .update(String(value))
    .digest("hex");
};

// Get client IP address

const getClientIp = (req) => {
  // Trust Vercel's forwarding header
  // only inside the Vercel environment

  if (process.env.VERCEL === "1") {
    const forwardedIp = req
      .get("x-vercel-forwarded-for")
      ?.split(",")[0]
      ?.trim();

    if (
      forwardedIp &&
      isIP(forwardedIp)
    ) {
      return forwardedIp;
    }
  }

  return (
    req.socket.remoteAddress ||
    "unknown"
  );
};

// Initialize rate limiter

const getLimiter = (
  name,
  requests,
  window
) => {
  if (limiters.has(name)) {
    return limiters.get(name);
  }

  const redis = getRedis();

  if (!redis) {
    return null;
  }

  const limiter = new Ratelimit({
    redis,

    limiter: Ratelimit.slidingWindow(
      requests,
      window
    ),

    analytics: false,

    timeout: 1500,

    prefix:
      `${redisNamespace}:ratelimit:${name}`,
  });

  limiters.set(
    name,
    limiter
  );

  return limiter;
};

// Reusable rate limit middleware

const createRateLimit = ({
  name,
  requests,
  window,
  identifier,
  failClosed = false,
}) => {
  return async (
    req,
    res,
    next
  ) => {
    if (req.method === "OPTIONS") {
      return next();
    }

    try {
      const limiter = getLimiter(
        name,
        requests,
        window
      );

      // Redis is not configured

      if (!limiter) {
        return next();
      }

      const key = hashIdentifier(
        identifier(req)
      );

      const result =
        await limiter.limit(key);

      // Handle Redis timeout

      if (result.reason === "timeout") {
        if (failClosed) {
          return res.status(503).json({
            success: false,

            message:
              "Service temporarily unavailable. Please try again.",
          });
        }

        return next();
      }

      // Rate limit response headers

      res.set(
        "X-RateLimit-Limit",
        String(result.limit)
      );

      res.set(
        "X-RateLimit-Remaining",
        String(result.remaining)
      );

      res.set(
        "X-RateLimit-Reset",

        String(
          Math.ceil(result.reset / 1000)
        )
      );

      if (!result.success) {
        const retryAfter = Math.max(
          1,

          Math.ceil(
            (result.reset - Date.now()) /
              1000
          )
        );

        res.set(
          "Retry-After",
          String(retryAfter)
        );

        return res.status(429).json({
          success: false,

          message:
            "Too many requests. Please try again later.",

          retryAfter,
        });
      }

      return next();
    } catch (error) {
      console.warn(
        "Rate limiting failed:",
        error.name
      );

      if (failClosed) {
        return res.status(503).json({
          success: false,

          message:
            "Service temporarily unavailable. Please try again.",
        });
      }

      return next();
    }
  };
};

// Global API limit per IP

export const globalRateLimit =
  createRateLimit({
    name: "global",

    requests: 120,

    window: "1 m",

    identifier: getClientIp,
  });

// Chat messages and conversation creation

export const chatRateLimit =
  createRateLimit({
    name: "chat",

    requests: 30,

    window: "1 m",

    identifier: (req) =>
      req.user._id.toString(),

    failClosed: true,
  });

// Review creation, editing and deletion

export const reviewRateLimit =
  createRateLimit({
    name: "review",

    requests: 5,

    window: "1 m",

    identifier: (req) =>
      req.user._id.toString(),

    failClosed: true,
  });
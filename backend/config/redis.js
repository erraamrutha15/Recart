import { Redis } from "@upstash/redis";

import "./env.js";

let redis = null;

// Separate local and deployed Redis keys

export const redisNamespace =
  process.env.REDIS_NAMESPACE ||
  `recart-${process.env.VERCEL_ENV ||
    process.env.NODE_ENV ||
    "development"}`;

// Initialize Redis only when required

export const getRedis = () => {
  if (redis) {
    return redis;
  }

  const {
    UPSTASH_REDIS_REST_URL,
    UPSTASH_REDIS_REST_TOKEN,
  } = process.env;

  if (
    !UPSTASH_REDIS_REST_URL ||
    !UPSTASH_REDIS_REST_TOKEN
  ) {
    return null;
  }

  redis = new Redis({
    url: UPSTASH_REDIS_REST_URL,

    token: UPSTASH_REDIS_REST_TOKEN,

    retry: {
      retries: 0,
    },
  });

  return redis;
};
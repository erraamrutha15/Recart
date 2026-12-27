import { z } from "zod";

export const adminObjectIdSchema = z
  .string()
  .regex(
    /^[a-fA-F0-9]{24}$/,
    "Invalid MongoDB ObjectId"
  );

// Pagination

export const adminPaginationSchema =
  z.object({
    page: z.coerce
      .number()
      .int()
      .min(1)
      .max(1000)
      .default(1),

    limit: z.coerce
      .number()
      .int()
      .min(1)
      .max(100)
      .default(20),
  });

// User status modification

export const userStatusSchema = z
  .object({
    isActive: z.boolean(),

    reason: z
      .string()
      .trim()
      .min(3)
      .max(500),
  })
  .strict();

// Product archival or review moderation

export const moderationSchema = z
  .object({
    reason: z
      .string()
      .trim()
      .min(3)
      .max(500),
  })
  .strict();

// Sales analytics

export const analyticsSchema = z.object({
  days: z.coerce
    .number()
    .int()
    .min(1)
    .max(365)
    .default(30),
});

// User filter

export const adminUserQuerySchema =
  adminPaginationSchema.extend({
    status: z
      .enum([
        "all",
        "active",
        "suspended",
      ])
      .default("all"),
  });

// Product filter

export const adminProductQuerySchema =
  adminPaginationSchema.extend({
    status: z
      .enum([
        "all",
        "active",
        "archived",
      ])
      .default("all"),
  });

// Order filter

export const adminOrderQuerySchema =
  adminPaginationSchema.extend({
    status: z
      .enum([
        "all",
        "placed",
        "confirmed",
        "shipped",
        "delivered",
        "cancelled",
      ])
      .default("all"),
  });
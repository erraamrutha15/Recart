import { z } from "zod";

const objectId = z
  .string()
  .regex(/^[a-fA-F0-9]{24}$/, "Invalid ID");

const amount = z
  .number()
  .int()
  .min(1)
  .max(100000000);

export const createOfferSchema = z.strictObject({
  productId: objectId,

  amountPaise: amount,
});

export const counterOfferSchema = z.strictObject({
  amountPaise: amount,

  revision: z.number().int().min(0),
});

export const respondOfferSchema = z.strictObject({
  revision: z.number().int().min(0),
});

export const offerQuerySchema = z.object({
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
import { z } from "zod";

const objectId = z
  .string()
  .regex(/^[a-fA-F0-9]{24}$/, "Invalid ID");

const productFields = {
  name: z.string().trim().min(3).max(150),

  description: z.string().trim().min(10).max(5000),

  brand: z.string().trim().max(100).default(""),

  categoryId: objectId,

  pricePaise: z.number().int().min(1).max(100000000),

  location: z.string().trim().max(100).default(""),
};

export const createProductSchema = z.discriminatedUnion(
  "type",
  [
    z.strictObject({
      ...productFields,

      type: z.literal("new"),

      condition: z.literal("new"),

      stock: z.number().int().min(1).max(10000),

      negotiable: z.literal(false).default(false),
    }),

    z.strictObject({
      ...productFields,

      type: z.literal("used"),

      condition: z.enum(["like-new", "good", "fair"]),

      stock: z.literal(1),

      location: z.string().trim().min(2).max(100),

      negotiable: z.boolean().default(true),
    }),
  ]
);

export const updateProductSchema = z
  .strictObject({
    name: z.string().trim().min(3).max(150).optional(),

    description: z
      .string()
      .trim()
      .min(10)
      .max(5000)
      .optional(),

    brand: z.string().trim().max(100).optional(),

    categoryId: objectId.optional(),

    pricePaise: z
      .number()
      .int()
      .min(1)
      .max(100000000)
      .optional(),
  })
  .refine(
    (data) => Object.keys(data).length > 0,
    "Provide at least one field to update"
  );

export const restockSchema = z.strictObject({
  quantity: z.number().int().min(1).max(1000),
});

export const productQuerySchema = z
  .object({
    search: z.string().trim().max(100).optional(),

    type: z.enum(["new", "used"]).optional(),

    categoryId: objectId.optional(),

    condition: z
      .enum(["new", "like-new", "good", "fair"])
      .optional(),

    location: z.string().trim().max(100).optional(),

    minPrice: z.coerce.number().int().min(0).optional(),

    maxPrice: z.coerce.number().int().min(0).optional(),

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

    sort: z
      .enum(["latest", "price-low", "price-high"])
      .default("latest"),
  })
  .refine(
    (data) =>
      data.minPrice === undefined ||
      data.maxPrice === undefined ||
      data.minPrice <= data.maxPrice,
    "Minimum price cannot exceed maximum price"
  );
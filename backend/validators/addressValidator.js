import { z } from "zod";

const addressFields = {
  fullName: z
    .string()
    .trim()
    .min(2)
    .max(100),

  phone: z
    .string()
    .trim()
    .regex(
      /^(?:\+91)?[6-9]\d{9}$/,
      "Enter a valid Indian mobile number"
    ),

  street: z
    .string()
    .trim()
    .min(5)
    .max(250),

  city: z
    .string()
    .trim()
    .min(2)
    .max(100),

  state: z
    .string()
    .trim()
    .min(2)
    .max(100),

  postalCode: z
    .string()
    .trim()
    .regex(
      /^[1-9]\d{5}$/,
      "Enter a valid 6-digit PIN code"
    ),

  country: z.literal("India"),
};

// Add address validation

export const createAddressSchema = z.strictObject({
  ...addressFields,

  country: z.literal("India").default("India"),

  isDefault: z.boolean().default(false),
});

// Update address validation

export const updateAddressSchema = z
  .strictObject(addressFields)
  .partial()
  .refine(
    (data) => Object.keys(data).length > 0,
    "Provide at least one field to update"
  );
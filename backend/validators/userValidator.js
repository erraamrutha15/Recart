import { z } from "zod";

export const updateProfileSchema = z.strictObject({
  phone: z
    .string()
    .trim()
    .regex(/^[+]?[0-9]{10,15}$/, {
      message: "Invalid phone number",
    })
    .optional(),

  bio: z
    .string()
    .trim()
    .max(300)
    .optional(),
}).refine(
  (data) => Object.keys(data).length > 0,
  {
    message: "Provide at least one field to update",
  }
);
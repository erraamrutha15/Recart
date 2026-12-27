import { z } from "zod";

export const attachImageSchema = z.strictObject({
  publicId: z
    .string()
    .trim()
    .min(1)
    .max(200)
    .regex(/^[a-zA-Z0-9_-]+$/, "Invalid image public ID"),
});
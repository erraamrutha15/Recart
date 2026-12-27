import { z } from "zod";

export const cartQuantitySchema = z.strictObject({
  quantity: z.number().int().min(1).max(100),
});
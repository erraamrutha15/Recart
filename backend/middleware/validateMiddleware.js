import { ApiError } from "../utils/ApiError.js";

export const validateBody = (schema) => {
  return (req, res, next) => {
    const result = schema.safeParse(req.body);

    if (!result.success) {
      const message = result.error.issues
        .map((issue) => issue.message)
        .join(", ");

      return next(
        new ApiError(400, message)
      );
    }

    req.validatedBody = result.data;

    next();
  };
};
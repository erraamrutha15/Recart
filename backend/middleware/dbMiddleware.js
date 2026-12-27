import {
  connectDB,
} from "../config/db.js";

export const requireDB = async (
  req,
  res,
  next
) => {
  try {
    await connectDB();

    return next();
  } catch (error) {
    console.error(
      "Database unavailable:",
      error.name
    );

    return res.status(503).json({
      success: false,

      message:
        "Database temporarily unavailable. Please try again.",
    });
  }
};
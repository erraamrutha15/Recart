import { connectDB } from "../config/db.js";

export const requireDB = async (req, res, next) => {
  try {
    await connectDB();
    next();
  } catch (error) {
    const dbError = new Error(
      "Database temporarily unavailable"
    );

    dbError.statusCode = 503;

    next(dbError);
  }
};
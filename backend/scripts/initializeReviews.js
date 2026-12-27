import mongoose from "mongoose";

import {
  connectDB,
} from "../config/db.js";

import Review from "../models/Review.js";

const initializeReviews = async () => {
  try {
    await connectDB();

    await Review.createIndexes();

    console.log(
      "Review indexes created successfully"
    );
  } catch (error) {
    console.error(
      "Review initialization failed:",
      error.message
    );

    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
};

initializeReviews();
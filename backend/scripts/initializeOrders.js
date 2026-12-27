import mongoose from "mongoose";

import { connectDB } from "../config/db.js";

import Order from "../models/Order.js";

const initializeOrders = async () => {
  try {
    await connectDB();

    await Order.createIndexes();

    console.log(
      "Order indexes initialized successfully"
    );
  } catch (error) {
    console.error(
      "Order initialization failed:",
      error.name
    );

    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
};

initializeOrders();
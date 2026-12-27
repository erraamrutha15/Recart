import mongoose from "mongoose";

import {
  connectDB,
} from "../config/db.js";

import User from "../models/User.js";
import AdminLog from "../models/AdminLog.js";

const createAdmin = async () => {
  try {
    const clerkId =
      process.argv[2]?.trim();

    if (
      !clerkId ||
      !clerkId.startsWith("user_")
    ) {
      throw new Error(
        "Provide a valid Clerk user ID"
      );
    }

    await connectDB();

    await AdminLog.createIndexes();

    const user =
      await User.findOneAndUpdate(
        {
          clerkId,

          isActive: true,
        },

        {
          $addToSet: {
            roles: "admin",
          },
        },

        {
          new: true,

          runValidators: true,
        }
      ).select(
        "firstName lastName email roles"
      );

    if (!user) {
      throw new Error(
        "Active user not found in MongoDB"
      );
    }

    console.log(
      "Admin role assigned successfully"
    );

    console.log(user);
  } catch (error) {
    console.error(
      "Admin creation failed:",
      error.message
    );

    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
};

createAdmin();
import { clerkClient } from "@clerk/express";

import User from "../models/User.js";
import { ApiError } from "../utils/ApiError.js";

export const syncClerkUser = async (clerkUserId) => {
  const clerkUser =
    await clerkClient.users.getUser(clerkUserId);

  const primaryEmail =
    clerkUser.emailAddresses.find(
      (email) =>
        email.id === clerkUser.primaryEmailAddressId
    );

  if (!primaryEmail) {
    throw new ApiError(
      400,
      "Primary email address not found"
    );
  }

  const user = await User.findOneAndUpdate(
    {
      clerkId: clerkUserId,
    },
    {
      $set: {
        email: primaryEmail.emailAddress,
        firstName: clerkUser.firstName || "",
        lastName: clerkUser.lastName || "",
        profileImage: clerkUser.imageUrl || "",
      },

      $setOnInsert: {
        clerkId: clerkUserId,
        roles: ["buyer"],
        isActive: true,
      },
    },
    {
      upsert: true,
      returnDocument: "after",
      runValidators: true,
      setDefaultsOnInsert: true,
    }
  );

  if (!user.isActive) {
    throw new ApiError(
      403,
      "Your account is inactive"
    );
  }

  return user;
};
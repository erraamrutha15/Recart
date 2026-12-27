import mongoose from "mongoose";

const addressSchema = new mongoose.Schema(
  {
    fullName: {
      type: String,
      required: true,
      trim: true,
    },

    phone: {
      type: String,
      required: true,
    },

    street: {
      type: String,
      required: true,
      trim: true,
    },

    city: {
      type: String,
      required: true,
      trim: true,
    },

    state: {
      type: String,
      required: true,
      trim: true,
    },

    postalCode: {
      type: String,
      required: true,
    },

    country: {
      type: String,
      default: "India",
    },

    isDefault: {
      type: Boolean,
      default: false,
    },
  }
);

const userSchema = new mongoose.Schema(
  {
    clerkId: {
      type: String,
      required: true,
      unique: true,
      immutable: true,
    },

    email: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
      index: true,
    },

    firstName: {
      type: String,
      trim: true,
      default: "",
    },

    lastName: {
      type: String,
      trim: true,
      default: "",
    },

    profileImage: {
      type: String,
      default: "",
    },

    phone: {
      type: String,
      default: "",
    },

    bio: {
      type: String,
      maxlength: 300,
      default: "",
    },

    roles: {
      type: [
        {
          type: String,
          enum: ["buyer", "seller", "admin"],
        },
      ],
      default: ["buyer"],
    },

    addresses: {
  type: [addressSchema],
  default: [],
},

addressVersion: {
  type: Number,
  default: 0,
  min: 0,
  select: false,
},

isActive: {
  type: Boolean,
  default: true,
},
  },

  {
    timestamps: true,
    versionKey: false,
  }
);

const User =
  mongoose.models.User ||
  mongoose.model("User", userSchema);

export default User;
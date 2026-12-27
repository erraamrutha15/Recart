import mongoose from "mongoose";

const adminLogSchema = new mongoose.Schema(
  {
    adminId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      immutable: true,
    },

    action: {
      type: String,
      enum: [
        "user.suspend",
        "user.activate",
        "product.archive",
        "review.delete",
      ],
      required: true,
      immutable: true,
    },

    targetId: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
      immutable: true,
    },

    reason: {
      type: String,
      required: true,
      trim: true,
      maxlength: 500,
      immutable: true,
    },
  },

  {
    timestamps: true,
    versionKey: false,
  }
);

// Admin activity history

adminLogSchema.index({
  adminId: 1,
  createdAt: -1,
});

// Search actions

adminLogSchema.index({
  action: 1,
  createdAt: -1,
});

// Target activity history

adminLogSchema.index({
  targetId: 1,
  createdAt: -1,
});

adminLogSchema.index({
  createdAt: -1,
  _id: -1,
});

const AdminLog =
  mongoose.models.AdminLog ||
  mongoose.model("AdminLog", adminLogSchema);

export default AdminLog;
import mongoose from "mongoose";

const uploadQuotaSchema = new mongoose.Schema(
  {
    _id: {
      type: String,
      required: true,
    },

    count: {
      type: Number,
      default: 0,
    },

    expiresAt: {
      type: Date,
      required: true,
    },
  },

  {
    versionKey: false,
  }
);

uploadQuotaSchema.index(
  { expiresAt: 1 },
  { expireAfterSeconds: 0 }
);

const UploadQuota =
  mongoose.models.UploadQuota ||
  mongoose.model("UploadQuota", uploadQuotaSchema);

export default UploadQuota;
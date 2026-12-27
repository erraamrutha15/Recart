import mongoose from "mongoose";

const messageSchema = new mongoose.Schema(
  {
    conversationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Conversation",
      required: true,
      immutable: true,
    },

    senderId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      immutable: true,
    },

    text: {
      type: String,
      required: true,
      trim: true,
      minlength: 1,
      maxlength: 1000,
    },

    sequence: {
      type: Number,
      required: true,
      min: 1,
      validate: Number.isSafeInteger,
    },

    clientMessageId: {
      type: String,
      required: true,
      immutable: true,
      maxlength: 100,
    },
  },

  {
    timestamps: true,
    versionKey: false,
  }
);

// Message ordering and pagination

messageSchema.index(
  {
    conversationId: 1,
    sequence: -1,
  },
  {
    unique: true,
  }
);

// Duplicate message prevention

messageSchema.index(
  {
    conversationId: 1,
    senderId: 1,
    clientMessageId: 1,
  },
  {
    unique: true,
  }
);

const Message =
  mongoose.models.Message ||
  mongoose.model("Message", messageSchema);

export default Message;
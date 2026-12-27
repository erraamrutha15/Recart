import mongoose from "mongoose";

import { connectDB } from "../config/db.js";

import Conversation from "../models/Conversation.js";
import Message from "../models/Message.js";

const initializeChat = async () => {
  try {
    await connectDB();

    await Conversation.createIndexes();

    await Message.createIndexes();

    console.log(
      "Chat indexes created successfully"
    );
  } catch (error) {
    console.error(
      "Chat initialization failed:",
      error.message
    );

    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
};

initializeChat();
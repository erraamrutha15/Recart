import express from "express";

import { clerkMiddleware } from "@clerk/express";

import { env } from "../config/env.js";

import {
  requireDB,
} from "../middleware/dbMiddleware.js";

import {
  requireAuth,
  requireUser,
} from "../middleware/authMiddleware.js";

import {
  chatRateLimit,
} from "../middleware/rateLimitMiddleware.js";

import {
  createConversation,
  getConversations,
  getMessages,
  sendMessage,
  markAsRead,
  authorizeChannel,
} from "../controllers/chatController.js";

const router = express.Router();

// Clerk authentication

router.use(
  clerkMiddleware({
    publishableKey:
      env.CLERK_PUBLISHABLE_KEY,

    secretKey:
      env.CLERK_SECRET_KEY,

    authorizedParties:
      env.ALLOWED_ORIGINS,
  })
);

// Protected chat routes

router.use(requireAuth);

router.use(requireDB);

router.use(requireUser);

// Pusher authorization

router.post(
  "/authorize",

  express.urlencoded({
    extended: false,
    limit: "10kb",
  }),

  authorizeChannel
);

// Create conversation

router.post(
  "/conversations",

  chatRateLimit,

  createConversation
);

// Get conversations

router.get(
  "/conversations",

  getConversations
);

// Get messages

router.get(
  "/conversations/:conversationId/messages",

  getMessages
);

// Send message

router.post(
  "/conversations/:conversationId/messages",

  chatRateLimit,

  sendMessage
);

// Mark messages as read

router.patch(
  "/conversations/:conversationId/read",

  markAsRead
);

export default router;
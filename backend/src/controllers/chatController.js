import asyncHandler from "express-async-handler";
import Conversation from "../models/Conversation.js";
import { getAssistantReply, generateConversationTitle } from "../utils/anthropicClient.js";

// @desc    Get all conversations for the logged in user (sidebar list)
// @route   GET /api/chat/conversations
// @access  Private
export const getConversations = asyncHandler(async (req, res) => {
  const conversations = await Conversation.find({ user: req.user._id })
    .select("title createdAt updatedAt")
    .sort({ updatedAt: -1 });

  res.json({ success: true, conversations });
});

// @desc    Get a single conversation with full message history
// @route   GET /api/chat/conversations/:id
// @access  Private
export const getConversation = asyncHandler(async (req, res) => {
  const conversation = await Conversation.findOne({
    _id: req.params.id,
    user: req.user._id,
  });

  if (!conversation) {
    res.status(404);
    throw new Error("Conversation not found");
  }

  res.json({ success: true, conversation });
});

// @desc    Create a new empty conversation
// @route   POST /api/chat/conversations
// @access  Private
export const createConversation = asyncHandler(async (req, res) => {
  const conversation = await Conversation.create({
    user: req.user._id,
    title: "New chat",
    messages: [],
  });

  res.status(201).json({ success: true, conversation });
});

// @desc    Rename a conversation
// @route   PATCH /api/chat/conversations/:id
// @access  Private
export const renameConversation = asyncHandler(async (req, res) => {
  const { title } = req.body;

  if (!title || !title.trim()) {
    res.status(400);
    throw new Error("Title is required");
  }

  const conversation = await Conversation.findOneAndUpdate(
    { _id: req.params.id, user: req.user._id },
    { title: title.trim().slice(0, 120) },
    { new: true }
  );

  if (!conversation) {
    res.status(404);
    throw new Error("Conversation not found");
  }

  res.json({ success: true, conversation });
});

// @desc    Delete a conversation
// @route   DELETE /api/chat/conversations/:id
// @access  Private
export const deleteConversation = asyncHandler(async (req, res) => {
  const conversation = await Conversation.findOneAndDelete({
    _id: req.params.id,
    user: req.user._id,
  });

  if (!conversation) {
    res.status(404);
    throw new Error("Conversation not found");
  }

  res.json({ success: true, message: "Conversation deleted" });
});

// @desc    Send a message in a conversation and get the AI reply
//          If conversationId is omitted, a new conversation is created.
// @route   POST /api/chat/message
// @access  Private
export const sendMessage = asyncHandler(async (req, res) => {
  const { conversationId, message } = req.body;

  if (!message || !message.trim()) {
    res.status(400);
    throw new Error("Message content is required");
  }

  let conversation;

  if (conversationId) {
    conversation = await Conversation.findOne({
      _id: conversationId,
      user: req.user._id,
    });

    if (!conversation) {
      res.status(404);
      throw new Error("Conversation not found");
    }
  } else {
    conversation = await Conversation.create({
      user: req.user._id,
      title: "New chat",
      messages: [],
    });
  }

  // Push the user's message
  conversation.messages.push({ role: "user", content: message.trim() });

  // Build history for the AI (cap to last 30 messages to control token usage)
  const history = conversation.messages.slice(-30).map((m) => ({
    role: m.role,
    content: m.content,
  }));

  let assistantText;
  try {
    assistantText = await getAssistantReply(history);
  } catch (error) {
    console.error("[chat] Anthropic API error:", error.message);
    res.status(502);
    throw new Error("The AI service is currently unavailable. Please try again shortly.");
  }

  conversation.messages.push({ role: "assistant", content: assistantText });

  // Auto-generate a title for new conversations based on the first message
  if (conversation.messages.length === 2 && conversation.title === "New chat") {
    conversation.title = await generateConversationTitle(message.trim());
  }

  await conversation.save();

  res.json({
    success: true,
    conversationId: conversation._id,
    title: conversation.title,
    reply: assistantText,
  });
});

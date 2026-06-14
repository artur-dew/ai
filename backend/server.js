import express from "express";
import dotenv from "dotenv";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import rateLimit from "express-rate-limit";
import OpenAI from "openai";

dotenv.config();

const app = express();

// ========================
// MEMORY DB (NO MONGO)
// ========================
const users = [];
const chats = [];

// ========================
// OPENAI INIT
// ========================
const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

// ========================
// MIDDLEWARE
// ========================
app.use(helmet());
app.use(express.json({ limit: "2mb" }));

const allowedOrigins = (process.env.CLIENT_ORIGIN || "http://localhost:5173")
  .split(",")
  .map((o) => o.trim());

app.use(
  cors({
    origin: allowedOrigins,
    credentials: true,
  })
);

if (process.env.NODE_ENV !== "production") {
  app.use(morgan("dev"));
}

// ========================
// RATE LIMIT
// ========================
app.use(
  "/api/",
  rateLimit({
    windowMs: 60 * 1000,
    max: 30,
    message: {
      success: false,
      message: "Too many requests",
    },
  })
);

// ========================
// HEALTH CHECK
// ========================
app.get("/api/health", (req, res) => {
  res.json({
    success: true,
    status: "ok",
    message: "Backend running (OPENAI MODE)",
    timestamp: new Date().toISOString(),
  });
});

// ========================
// AUTH (DEMO ONLY)
// ========================
app.post("/api/auth/register", (req, res) => {
  const { name, email, password } = req.body;

  if (users.find((u) => u.email === email)) {
    return res.status(400).json({
      success: false,
      message: "User already exists",
    });
  }

  const user = {
    id: Date.now().toString(),
    name,
    email,
    password,
  };

  users.push(user);

  res.json({
    success: true,
    user,
  });
});

app.post("/api/auth/login", (req, res) => {
  const { email, password } = req.body;

  const user = users.find(
    (u) => u.email === email && u.password === password
  );

  if (!user) {
    return res.status(401).json({
      success: false,
      message: "Invalid credentials",
    });
  }

  res.json({
    success: true,
    user,
    token: "fake-jwt-token",
  });
});

// ========================
// CHAT ROUTES
// ========================

// GET ALL CONVERSATIONS
app.get("/api/chat/conversations", (req, res) => {
  res.json({
    success: true,
    conversations: chats,
  });
});

// GET ONE CONVERSATION
app.get("/api/chat/conversations/:id", (req, res) => {
  const convo = chats.find((c) => c._id === req.params.id);

  if (!convo) {
    return res.status(404).json({
      success: false,
      message: "Conversation not found",
    });
  }

  res.json({
    success: true,
    conversation: convo,
  });
});

// DELETE CONVERSATION
app.delete("/api/chat/conversations/:id", (req, res) => {
  const index = chats.findIndex((c) => c._id === req.params.id);

  if (index === -1) {
    return res.status(404).json({
      success: false,
      message: "Not found",
    });
  }

  chats.splice(index, 1);

  res.json({
    success: true,
    message: "Deleted",
  });
});

// ========================
// CHAT WITH OPENAI
// ========================
app.post("/api/chat/message", async (req, res) => {
  try {
    const { conversationId, message } = req.body;

    if (!message) {
      return res.status(400).json({
        success: false,
        message: "Message is required",
      });
    }

    let conversation = chats.find((c) => c._id === conversationId);

    // create new conversation if not exists
    if (!conversation) {
      conversation = {
        _id: Date.now().toString(),
        title: message.slice(0, 40),
        messages: [],
      };

      chats.push(conversation);
    }

    // push user message
    conversation.messages.push({
      role: "user",
      content: message,
    });

    // OPENAI CALL
    const completion = await openai.chat.completions.create({
      model: process.env.OPENAI_MODEL || "gpt-4o-mini",
      messages: conversation.messages.filter(
        (m) => m.role && m.content
      ),
    });

    const reply = completion.choices[0].message.content;

    // push assistant reply
    conversation.messages.push({
      role: "assistant",
      content: reply,
    });

    res.json({
      success: true,
      reply,
      conversationId: conversation._id,
      title: conversation.title,
    });
  } catch (err) {
    console.error("🔥 OPENAI FULL ERROR:", err);

    res.status(500).json({
      success: false,
      message: err?.message || "OpenAI request failed",
    });

  }
});

// ========================
// START SERVER
// ========================
const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(
    `[server] AI Code Studio running on http://localhost:${PORT}`
  );
});
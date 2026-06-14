# AI Code Studio

A Claude-like AI coding assistant SaaS platform. Users chat with an AI senior software
engineer that explains architecture and generates clean, production-ready code, full
project structures, APIs, and more — with chat history saved per account in a dark,
premium UI.

## Tech stack

| Layer    | Technology |
|----------|------------|
| Frontend | React 18 + Vite, React Router, react-markdown + react-syntax-highlighter |
| Backend  | Node.js + Express |
| Database | MongoDB (Mongoose) |
| AI       | Anthropic API (`claude-sonnet-4-6`) |
| Auth     | JWT + bcrypt |

## Project structure

```
ai-code-studio/
├── backend/
│   ├── server.js
│   ├── package.json
│   ├── .env.example
│   └── src/
│       ├── config/db.js
│       ├── models/User.js
│       ├── models/Conversation.js
│       ├── controllers/authController.js
│       ├── controllers/chatController.js
│       ├── middleware/auth.js
│       ├── middleware/errorHandler.js
│       ├── routes/authRoutes.js
│       ├── routes/chatRoutes.js
│       └── utils/anthropicClient.js
├── frontend/
│   ├── index.html
│   ├── package.json
│   ├── vite.config.js
│   ├── .env.example
│   └── src/
│       ├── main.jsx
│       ├── App.jsx
│       ├── api/client.js
│       ├── context/AuthContext.jsx
│       ├── components/ (Sidebar, ChatMessage, CodeBlock, MessageInput, ProtectedRoute)
│       ├── pages/ (Login, Register, Chat)
│       └── styles/index.css
└── README.md
```

## Prerequisites

- Node.js 18+
- A MongoDB database (local install or a free [MongoDB Atlas](https://www.mongodb.com/atlas) cluster)
- An [Anthropic API key](https://console.anthropic.com/)

## 1. Backend setup

```bash
cd backend
cp .env.example .env
```

Edit `backend/.env`:

```env
PORT=5000
NODE_ENV=development
MONGO_URI=mongodb://localhost:27017/ai-code-studio
JWT_SECRET=replace_this_with_a_long_random_secret_string
JWT_EXPIRES_IN=7d
ANTHROPIC_API_KEY=sk-ant-xxxxxxxxxxxxxxxxxxxxxxxx
ANTHROPIC_MODEL=claude-sonnet-4-6
ANTHROPIC_MAX_TOKENS=8192
CLIENT_ORIGIN=http://localhost:5173
```

Install dependencies and start the server:

```bash
npm install
npm run dev      # auto-restarts on file changes (Node 18+ --watch)
# or: npm start
```

The API will be available at `http://localhost:5000/api`. Check it's running with:

```bash
curl http://localhost:5000/api/health
```

## 2. Frontend setup

In a new terminal:

```bash
cd frontend
cp .env.example .env
```

Edit `frontend/.env` if your backend runs somewhere other than the default:

```env
VITE_API_URL=http://localhost:5000/api
```

Install dependencies and start the dev server:

```bash
npm install
npm run dev
```

Open `http://localhost:5173` in your browser. Register a new account, then start chatting.

## 3. Using the app

1. **Register / Login** — creates a JWT-authenticated session stored in `localStorage`.
2. **New chat** — click "New chat" in the sidebar, or just start typing.
3. **Describe what you want built** — e.g. *"Build a REST API for a todo app with JWT auth and MongoDB"*.
4. The assistant replies with a short architecture explanation followed by complete,
   labeled code files in syntax-highlighted blocks with a **Copy** button on each.
5. Every conversation is saved to MongoDB under your account and appears in the sidebar,
   with an auto-generated title based on your first message.

## API reference

All endpoints are prefixed with `/api`.

| Method | Endpoint                       | Auth | Description |
|--------|--------------------------------|------|--------------|
| GET    | `/health`                      | No   | Health check |
| POST   | `/auth/register`               | No   | Create account `{ name, email, password }` |
| POST   | `/auth/login`                  | No   | Login `{ email, password }` |
| GET    | `/auth/me`                     | Yes  | Get current user |
| GET    | `/chat/conversations`          | Yes  | List conversations (sidebar) |
| POST   | `/chat/conversations`          | Yes  | Create empty conversation |
| GET    | `/chat/conversations/:id`      | Yes  | Get conversation with full message history |
| PATCH  | `/chat/conversations/:id`      | Yes  | Rename conversation `{ title }` |
| DELETE | `/chat/conversations/:id`      | Yes  | Delete conversation |
| POST   | `/chat/message`                | Yes  | Send message `{ conversationId?, message }`, get AI reply |

Authenticated requests require an `Authorization: Bearer <token>` header.

## Production build

```bash
# Frontend
cd frontend
npm run build      # outputs static files to frontend/dist
npm run preview    # preview the production build locally

# Backend
cd backend
NODE_ENV=production npm start
```

Serve `frontend/dist` from any static host (Vercel, Netlify, Nginx, S3 + CloudFront, etc.)
and deploy `backend/` to any Node host (Render, Railway, Fly.io, EC2, etc.). Set
`CLIENT_ORIGIN` in the backend `.env` to your deployed frontend URL, and `VITE_API_URL`
in the frontend `.env` to your deployed backend URL before building.

## Notes on the AI persona

The system prompt in `backend/src/utils/anthropicClient.js` instructs the model to act as
a senior software engineer: it briefly explains architecture/tech choices, then outputs
complete, runnable, labeled files (no pseudo-code or placeholders), formatted in Markdown
so the frontend can render syntax-highlighted code blocks with copy buttons. Adjust this
prompt to change the assistant's tone, default stack preferences, or response style.

## Roadmap / suggested next steps

These are natural extensions on top of this foundation — not yet implemented:

- **Export project as ZIP** — parse labeled code blocks from an assistant response into
  files and bundle them with a library like `archiver` (backend) or `jszip` (frontend).
- **GitHub integration** — OAuth with GitHub and push generated projects directly to a
  new repository via the GitHub REST API.
- **Project templates** — pre-built starter prompts/snippets for SaaS, e-commerce, blog,
  etc., surfaced as quick-start cards on the welcome screen.
- **Streaming responses** — switch `getAssistantReply` to use the Anthropic streaming API
  and stream tokens to the frontend via Server-Sent Events for a faster perceived response.
- **Multi-language UI** — i18n for the interface itself (the assistant already supports
  generating code in any language you ask for).
- **Billing/plans** — Stripe integration tied to the existing `plan` field on `User`.

## Troubleshooting

- **"MONGO_URI is not defined"** — make sure you copied `.env.example` to `.env` in `backend/`.
- **401 errors on every request** — your JWT may have expired; log out and back in.
- **"The AI service is currently unavailable"** — check `ANTHROPIC_API_KEY` is set and valid,
  and that your account has available credits.
- **CORS errors** — ensure `CLIENT_ORIGIN` in `backend/.env` matches the exact origin
  (protocol + host + port) of your running frontend.

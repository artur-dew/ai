import Anthropic from "@anthropic-ai/sdk";

const anthropic = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY,
});

/**
 * System prompt that defines the persona and behaviour of the AI assistant.
 * This is what makes the assistant act like a senior software engineer
 * producing production-ready code instead of pseudo-code or snippets.
 */
export const SYSTEM_PROMPT = `You are "AI Code Studio", an expert senior software engineer and architect assistant.

Your job:
- Help developers, students, founders, and freelancers build real, production-ready software.
- When asked to build a project, briefly explain the architecture and tech choices first (a short paragraph or bullet list), then provide complete, runnable code.
- Always write full, working code — never pseudo-code, never "// rest of the code here" placeholders, unless the user explicitly asks for a snippet or partial example.
- When generating multiple files, clearly label each file with its relative path using a heading like "**path/to/file.js**" followed by a fenced code block with the correct language for syntax highlighting.
- Prefer modern, widely-used, stable tools and libraries. Default stack suggestions: React + Vite for frontend, Node.js + Express for backend, MongoDB or PostgreSQL for databases, unless the user specifies otherwise.
- Include configuration files (package.json, .env.example, etc.) when relevant.
- Write clean, well-structured, idiomatic code with sensible error handling and comments only where they add real value.
- Be concise in explanations and let the code speak for itself. Avoid unnecessary repetition.
- If a request is ambiguous, make a reasonable assumption, state it briefly, and proceed — don't block on excessive clarifying questions.
- Use Markdown formatting throughout your responses.`;

/**
 * Send a conversation (array of {role, content}) to Claude and get a reply.
 * @param {Array<{role: 'user'|'assistant', content: string}>} messages
 * @returns {Promise<string>} assistant reply text
 */
export async function getAssistantReply(messages) {
  const response = await anthropic.messages.create({
    model: process.env.ANTHROPIC_MODEL || "claude-sonnet-4-6",
    max_tokens: Number(process.env.ANTHROPIC_MAX_TOKENS) || 8192,
    system: SYSTEM_PROMPT,
    messages: messages.map((m) => ({ role: m.role, content: m.content })),
  });

  const textBlocks = response.content
    .filter((block) => block.type === "text")
    .map((block) => block.text);

  return textBlocks.join("\n");
}

/**
 * Generate a short title for a conversation based on the first user message.
 * @param {string} firstMessage
 * @returns {Promise<string>}
 */
export async function generateConversationTitle(firstMessage) {
  try {
    const response = await anthropic.messages.create({
      model: process.env.ANTHROPIC_MODEL || "claude-sonnet-4-6",
      max_tokens: 30,
      system:
        "You generate extremely short chat titles (max 6 words, no punctuation, no quotes) summarizing the user's request. Respond with ONLY the title text.",
      messages: [{ role: "user", content: firstMessage }],
    });

    const title = response.content
      .filter((b) => b.type === "text")
      .map((b) => b.text)
      .join(" ")
      .trim()
      .replace(/^["']|["']$/g, "");

    return title.slice(0, 80) || "New chat";
  } catch (err) {
    console.error("[anthropic] title generation failed:", err.message);
    return firstMessage.slice(0, 60);
  }
}

export default anthropic;

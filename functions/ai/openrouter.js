const DEFAULT_MODEL = "openai/gpt-4o-mini";

export async function generateStructured({ apiKey, model, system, user, maxTokens = 2400 }) {
  if (!apiKey) throw new Error("OPENROUTER_API_KEY is not configured.");
  const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
      "HTTP-Referer": process.env.APP_URL || "https://marketingvibes-psi.vercel.app",
      "X-Title": "MarketingVibes",
    },
    body: JSON.stringify({
      model: model || process.env.OPENROUTER_MODEL || DEFAULT_MODEL,
      temperature: 0.65,
      max_tokens: maxTokens,
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: system },
        { role: "user", content: user },
      ],
    }),
  });

  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    const message = payload?.error?.message || `OpenRouter request failed (HTTP ${response.status}).`;
    throw new Error(message);
  }

  const content = payload?.choices?.[0]?.message?.content;
  if (typeof content !== "string" || !content.trim()) throw new Error("The AI provider returned an empty response.");

  let data;
  try {
    data = JSON.parse(content);
  } catch {
    throw new Error("The AI provider returned invalid JSON. Please retry the request.");
  }

  return {
    data,
    model: payload?.model || model || process.env.OPENROUTER_MODEL || DEFAULT_MODEL,
    usage: {
      promptTokens: payload?.usage?.prompt_tokens ?? null,
      completionTokens: payload?.usage?.completion_tokens ?? null,
      totalTokens: payload?.usage?.total_tokens ?? null,
      costUsd: payload?.usage?.cost ?? null,
    },
  };
}

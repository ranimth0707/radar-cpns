type LlmConfig = { key: string; base: string; model: string; temperature?: number };

function env(name: string): string {
  return process.env[name]?.trim() ?? "";
}

export function llmConfig(): LlmConfig | null {
  if (env("VIKEY_API_KEY")) {
    return {
      key: env("VIKEY_API_KEY"),
      base: env("VIKEY_BASE_URL") || "https://api.vikey.ai/v1",
      // Vikey meneruskan parameter apa adanya dan sebagian model menolak temperature.
      model: env("VIKEY_MODEL") || "anthropic/claude-sonnet-5.5",
    };
  }
  if (env("OPENAI_API_KEY")) {
    return {
      key: env("OPENAI_API_KEY"),
      base: env("OPENAI_BASE_URL") || "https://api.openai.com/v1",
      model: env("OPENAI_MODEL") || "gpt-4o-mini",
      temperature: 0.2,
    };
  }
  if (env("XAI_API_KEY")) {
    return {
      key: env("XAI_API_KEY"),
      base: "https://api.x.ai/v1",
      model: env("XAI_MODEL") || "grok-4-fast",
      temperature: 0.2,
    };
  }
  return null;
}

export type ToolCall = { id: string; type: "function"; function: { name: string; arguments: string } };
export type ChatMessage = {
  role: "system" | "user" | "assistant" | "tool";
  content: string | null;
  tool_calls?: ToolCall[];
  tool_call_id?: string;
};

/** Null berarti AI tidak tersedia atau gagal. */
export async function chat(
  messages: ChatMessage[],
  options: { tools?: unknown[]; maxTokens?: number; timeoutMs?: number } = {},
): Promise<ChatMessage | null> {
  const cfg = llmConfig();
  if (!cfg) return null;
  try {
    const res = await fetch(`${cfg.base.replace(/\/$/, "")}/chat/completions`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${cfg.key}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: cfg.model,
        temperature: cfg.temperature,
        max_tokens: options.maxTokens ?? 2000,
        tools: options.tools,
        messages,
      }),
      cache: "no-store",
      signal: AbortSignal.timeout(options.timeoutMs ?? 30_000),
    });
    if (!res.ok) {
      console.error(`AI gagal: HTTP ${res.status} (${cfg.model})`);
      return null;
    }
    const body = (await res.json()) as { choices?: { message?: ChatMessage }[] };
    const message = body.choices?.[0]?.message;
    if (!message) return null;
    return { role: "assistant", content: message.content ?? null, ...(message.tool_calls?.length ? { tool_calls: message.tool_calls } : {}) };
  } catch (error) {
    console.error("AI gagal:", error instanceof Error ? error.message : "tidak diketahui");
    return null;
  }
}

/** Null berarti pemanggil harus memakai ringkasan dari cuplikan sumber. */
export async function completeAnswer(system: string, user: string): Promise<string | null> {
  const reply = await chat([
    { role: "system", content: system },
    { role: "user", content: user },
  ]);
  return reply?.content?.trim() || null;
}

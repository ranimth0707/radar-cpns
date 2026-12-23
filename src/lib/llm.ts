export function llmConfig(): { key: string; base: string; model: string } | null {
  const openai = process.env.OPENAI_API_KEY?.trim() ?? "";
  if (openai) {
    return {
      key: openai,
      base: process.env.OPENAI_BASE_URL?.trim() || "https://api.openai.com/v1",
      model: process.env.OPENAI_MODEL?.trim() || "gpt-4o-mini",
    };
  }
  const xai = process.env.XAI_API_KEY?.trim() ?? "";
  if (xai) {
    return {
      key: xai,
      base: "https://api.x.ai/v1",
      model: process.env.XAI_MODEL?.trim() || "grok-4-fast",
    };
  }
  return null;
}

export async function completeAnswer(system: string, user: string): Promise<string | null> {
  const cfg = llmConfig();
  if (!cfg) return null;
  const res = await fetch(`${cfg.base.replace(/\/$/, "")}/chat/completions`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${cfg.key}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: cfg.model,
      temperature: 0.2,
      messages: [
        { role: "system", content: system },
        { role: "user", content: user },
      ],
    }),
    cache: "no-store",
  });
  if (!res.ok) return null;
  const body = (await res.json()) as { choices?: { message?: { content?: string } }[] };
  const content = body.choices?.[0]?.message?.content?.trim();
  return content || null;
}

import assert from "node:assert/strict";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { test } from "node:test";
import { completeAnswer, llmConfig } from "../src/lib/llm.ts";

for (const name of ["VIKEY_API_KEY", "VIKEY_BASE_URL", "VIKEY_MODEL", "OPENAI_API_KEY", "XAI_API_KEY"]) delete process.env[name];

test("tanpa kunci, AI dilewati", async () => {
  assert.equal(llmConfig(), null);
  assert.equal(await completeAnswer("s", "u"), null);
});

test("Vikey dipakai lebih dulu, dan kegagalannya tidak menjatuhkan jawaban", async () => {
  let status = 200;
  const seen: { url?: string; auth?: string; body?: Record<string, unknown> } = {};
  const server = createServer(async (req, res) => {
    let raw = "";
    for await (const chunk of req) raw += chunk;
    Object.assign(seen, { url: req.url, auth: req.headers.authorization, body: JSON.parse(raw) });
    res.writeHead(status, { "content-type": "application/json" });
    res.end(JSON.stringify({ choices: [{ message: { content: " Jawaban " } }] }));
  });
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  process.env.OPENAI_API_KEY = "uji-openai";
  process.env.VIKEY_API_KEY = "uji-vikey";
  process.env.VIKEY_BASE_URL = `http://127.0.0.1:${(server.address() as AddressInfo).port}/v1`;

  assert.equal(await completeAnswer("sistem", "tanya"), "Jawaban");
  assert.equal(seen.url, "/v1/chat/completions");
  assert.equal(seen.auth, "Bearer uji-vikey");
  assert.equal(seen.body?.model, "anthropic/claude-sonnet-5.5");
  assert.equal("temperature" in (seen.body ?? {}), false);

  status = 402;
  assert.equal(await completeAnswer("sistem", "tanya"), null);
  await new Promise((resolve) => server.close(resolve));
  assert.equal(await completeAnswer("sistem", "tanya"), null);
});

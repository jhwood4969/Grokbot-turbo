/**
 * Quick Venice AI smoke test — OpenAI-compatible chat/completions call.
 * Run: node scripts/venice-test.mjs
 * Requires VENICE_API_KEY in .env or the environment.
 */
import { readFileSync, existsSync } from "fs";
import { resolve } from "path";

// Minimal .env loader (no extra deps)
const envPath = resolve(process.cwd(), ".env");
if (existsSync(envPath)) {
  for (const line of readFileSync(envPath, "utf8").split("\n")) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|['"]$/g, "");
  }
}

const apiKey = process.env.VENICE_API_KEY;
const baseURL = (process.env.VENICE_BASE_URL || "https://api.venice.ai/api/v1").replace(/\/$/, "");
const model = process.env.VENICE_MODEL || "zai-org-glm-5-2";

if (!apiKey || apiKey.startsWith("your_")) {
  console.error("Missing VENICE_API_KEY. Add it to .env (see .env.example).");
  process.exit(1);
}

const res = await fetch(`${baseURL}/chat/completions`, {
  method: "POST",
  headers: {
    "Content-Type": "application/json",
    Authorization: `Bearer ${apiKey}`,
  },
  body: JSON.stringify({
    model,
    messages: [{ role: "user", content: "Reply with exactly: Venice OK" }],
    max_tokens: 16,
    temperature: 0,
  }),
});

if (!res.ok) {
  console.error(`Venice error ${res.status}:`, (await res.text()).slice(0, 300));
  process.exit(1);
}

const data = await res.json();
console.log("Model:", model);
console.log("Reply:", data.choices?.[0]?.message?.content ?? JSON.stringify(data).slice(0, 200));

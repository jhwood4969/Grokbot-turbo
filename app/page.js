"use client";
import { useState } from "react";

export default function Home() {
  const [input, setInput] = useState("");
  const [reply, setReply] = useState("");
  const [loading, setLoading] = useState(false);

  async function send() {
    if (!input.trim()) return;
    setLoading(true);
    setReply("");
    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: input }),
      });
      const data = await res.json();
      setReply(data.reply || data.error || "No response");
    } catch {
      setReply("Request failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main style={{ maxWidth: 700, margin: "0 auto", padding: 24 }}>
      <h1>GROKBOT TURBO</h1>
      <p>Secure starter. Set XAI_API_KEY in .env (never commit it).</p>
      <div style={{ display: "flex", gap: 8, marginTop: 16 }}>
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && send()}
          placeholder="Ask something…"
          style={{ flex: 1, padding: 10, borderRadius: 8, border: "1px solid #43516a", background: "#080d17", color: "white" }}
        />
        <button onClick={send} disabled={loading} style={{ padding: "10px 16px", borderRadius: 8, background: "#2563eb", color: "white", border: 0 }}>
          {loading ? "…" : "Send"}
        </button>
      </div>
      {reply && <pre style={{ marginTop: 16, whiteSpace: "pre-wrap", background: "#111827", padding: 12, borderRadius: 8 }}>{reply}</pre>}
    </main>
  );
}

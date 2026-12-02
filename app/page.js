"use client";
import { useState, useRef, useEffect } from "react";

export default function Home() {
  const [baseURL, setBaseURL] = useState("https://api.x.ai/v1");
  const [model, setModel] = useState("grok-4.7");
  const [apiKey, setApiKey] = useState("");
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [streaming, setStreaming] = useState(false);
  const endRef = useRef(null);

  useEffect(() => { endRef.current?.scrollIntoView({ behavior: "smooth" }); }, [messages]);

  async function send() {
    if (!input.trim() || streaming) return;
    const userMsg = { role: "user", content: input };
    const next = [...messages, userMsg];
    setMessages(next);
    setInput("");
    setStreaming(true);
    setMessages(prev => [...prev, { role: "assistant", content: "" }]);

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: next, baseURL, model, apiKey }),
      });

      if (!res.ok) {
        const err = await res.json();
        setMessages(prev => {
          const u = [...prev];
          u[u.length - 1].content = err.error || "Error";
          return u;
        });
        setStreaming(false);
        return;
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buf = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buf += decoder.decode(value, { stream: true });
        const lines = buf.split("\n");
        buf = lines.pop() || "";
        for (const line of lines) {
          if (line.startsWith("data: ")) {
            const data = line.slice(6);
            if (data === "[DONE]") continue;
            try {
              const p = JSON.parse(data);
              const c = p.choices?.[0]?.delta?.content || "";
              if (c) {
                setMessages(prev => {
                  const u = [...prev];
                  u[u.length - 1].content += c;
                  return u;
                });
              }
            } catch {}
          }
        }
      }
    } catch {
      setMessages(prev => {
        const u = [...prev];
        u[u.length - 1].content = "Stream failed";
        return u;
      });
    } finally {
      setStreaming(false);
    }
  }

  return (
    <main style={{ maxWidth: 800, margin: "0 auto", padding: 20, minHeight: "100vh", display: "flex", flexDirection: "column" }}>
      <h1>GROKBOT TURBO</h1>
      <p>Multi-provider streaming chat (xAI, Ollama, LM Studio, etc.)</p>

      <div style={{ display: "grid", gap: 8, marginBottom: 16, padding: 12, background: "#111827", borderRadius: 10 }}>
        <input value={baseURL} onChange={e => setBaseURL(e.target.value)} placeholder="Base URL" style={{ padding: 8, borderRadius: 6, background: "#080d17", color: "white", border: "1px solid #43516a" }} />
        <input value={model} onChange={e => setModel(e.target.value)} placeholder="Model" style={{ padding: 8, borderRadius: 6, background: "#080d17", color: "white", border: "1px solid #43516a" }} />
        <input type="password" value={apiKey} onChange={e => setApiKey(e.target.value)} placeholder="API key (optional for local)" style={{ padding: 8, borderRadius: 6, background: "#080d17", color: "white", border: "1px solid #43516a" }} />
      </div>

      <div style={{ flex: 1, overflowY: "auto", marginBottom: 12, padding: 10, background: "#0f172a", borderRadius: 10, minHeight: 200 }}>
        {messages.map((m, i) => (
          <div key={i} style={{ marginBottom: 10, textAlign: m.role === "user" ? "right" : "left" }}>
            <span style={{ display: "inline-block", padding: "8px 12px", borderRadius: 8, background: m.role === "user" ? "#2563eb" : "#1e293b", maxWidth: "85%", whiteSpace: "pre-wrap" }}>
              {m.content || (streaming && i === messages.length - 1 ? "…" : "")}
            </span>
          </div>
        ))}
        <div ref={endRef} />
      </div>

      <div style={{ display: "flex", gap: 8 }}>
        <input value={input} onChange={e => setInput(e.target.value)} onKeyDown={e => e.key === "Enter" && !e.shiftKey && send()} placeholder="Message…" disabled={streaming} style={{ flex: 1, padding: 10, borderRadius: 8, background: "#080d17", color: "white", border: "1px solid #43516a" }} />
        <button onClick={send} disabled={streaming || !input.trim()} style={{ padding: "10px 16px", borderRadius: 8, background: "#2563eb", color: "white", border: 0 }}>
          {streaming ? "…" : "Send"}
        </button>
      </div>
    </main>
  );
}

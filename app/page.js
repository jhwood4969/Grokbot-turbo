"use client";
import { useState, useRef, useEffect } from "react";

const PRESETS = {
  xai: { baseURL: "https://api.x.ai/v1", model: "grok-4.7" },
  ollama: { baseURL: "http://localhost:11434/v1", model: "llama3.2" },
  lmstudio: { baseURL: "http://localhost:1234/v1", model: "local-model" },
};

export default function Home() {
  const [baseURL, setBaseURL] = useState(PRESETS.xai.baseURL);
  const [model, setModel] = useState(PRESETS.xai.model);
  const [apiKey, setApiKey] = useState("");
  const [systemPrompt, setSystemPrompt] = useState("You are a helpful assistant.");
  const [temperature, setTemperature] = useState(0.7);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [streaming, setStreaming] = useState(false);
  const [testStatus, setTestStatus] = useState("");
  const [testing, setTesting] = useState(false);
  const endRef = useRef(null);

  useEffect(() => { endRef.current?.scrollIntoView({ behavior: "smooth" }); }, [messages]);

  function applyPreset(key) {
    const p = PRESETS[key];
    setBaseURL(p.baseURL);
    setModel(p.model);
    setTestStatus("");
  }

  async function testConnection() {
    setTesting(true);
    setTestStatus("Checking…");
    try {
      const r = await fetch("/api/test", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ baseURL, apiKey }),
      });
      const d = await r.json();
      if (r.ok) {
        setTestStatus(d.models?.length ? `Connected. Models: ${d.models.join(", ")}` : "Connected.");
      } else {
        setTestStatus(d.error || "Failed");
      }
    } catch {
      setTestStatus("Could not reach provider");
    } finally {
      setTesting(false);
    }
  }

  async function send() {
    if (!input.trim() || streaming) return;
    const userMsg = { role: "user", content: input };
    const next = [...messages, userMsg];
    setMessages(next);
    setInput("");
    setStreaming(true);
    setMessages(prev => [...prev, { role: "assistant", content: "" }]);

    const fullMessages = systemPrompt.trim()
      ? [{ role: "system", content: systemPrompt }, ...next]
      : next;

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: fullMessages, baseURL, model, apiKey, temperature }),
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
    <main style={{ maxWidth: 820, margin: "0 auto", padding: 16, minHeight: "100vh", display: "flex", flexDirection: "column" }}>
      <div style={{ fontSize: 12, letterSpacing: 2, color: "#91a4c4" }}>AI PERFORMANCE CONTROL</div>
      <h1 style={{ margin: "6px 0 4px", fontSize: 28 }}>GROKBOT TURBO</h1>
      <p style={{ color: "#aab6ca", marginTop: 0, marginBottom: 16 }}>Multi-provider streaming chat</p>

      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 12 }}>
        <button onClick={() => applyPreset("xai")} style={{ padding: "6px 12px", borderRadius: 6, background: "#1e293b", color: "white", border: "1px solid #334155" }}>xAI</button>
        <button onClick={() => applyPreset("ollama")} style={{ padding: "6px 12px", borderRadius: 6, background: "#1e293b", color: "white", border: "1px solid #334155" }}>Ollama</button>
        <button onClick={() => applyPreset("lmstudio")} style={{ padding: "6px 12px", borderRadius: 6, background: "#1e293b", color: "white", border: "1px solid #334155" }}>LM Studio</button>
      </div>

      <div style={{ display: "grid", gap: 8, marginBottom: 12, padding: 12, background: "#111827", borderRadius: 10 }}>
        <input value={baseURL} onChange={e => setBaseURL(e.target.value)} placeholder="Base URL" style={{ padding: 8, borderRadius: 6, background: "#080d17", color: "white", border: "1px solid #43516a" }} />
        <input value={model} onChange={e => setModel(e.target.value)} placeholder="Model" style={{ padding: 8, borderRadius: 6, background: "#080d17", color: "white", border: "1px solid #43516a" }} />
        <input type="password" value={apiKey} onChange={e => setApiKey(e.target.value)} placeholder="API key (optional for local)" style={{ padding: 8, borderRadius: 6, background: "#080d17", color: "white", border: "1px solid #43516a" }} />
        <textarea value={systemPrompt} onChange={e => setSystemPrompt(e.target.value)} placeholder="System prompt" rows={2} style={{ padding: 8, borderRadius: 6, background: "#080d17", color: "white", border: "1px solid #43516a", resize: "vertical" }} />
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <label style={{ fontSize: 13 }}>Temp {temperature}</label>
          <input type="range" min="0" max="2" step="0.1" value={temperature} onChange={e => setTemperature(parseFloat(e.target.value))} style={{ flex: 1 }} />
        </div>
        <div style={{ display: "flex", gap: 8 }}>
          <button onClick={testConnection} disabled={testing} style={{ padding: "8px 12px", borderRadius: 6, background: "#2563eb", color: "white", border: 0 }}>{testing ? "Testing…" : "Test Connection"}</button>
          <button onClick={() => setMessages([])} style={{ padding: "8px 12px", borderRadius: 6, background: "#334155", color: "white", border: 0 }}>Clear Chat</button>
        </div>
        {testStatus && <p style={{ margin: 0, fontSize: 13, color: testStatus.toLowerCase().includes("connected") ? "#4ade80" : "#f87171" }}>{testStatus}</p>}
      </div>

      <div style={{ flex: 1, overflowY: "auto", marginBottom: 12, padding: 10, background: "#0f172a", borderRadius: 10, minHeight: 180 }}>
        {messages.length === 0 && <p style={{ color: "#64748b", textAlign: "center" }}>Configure a provider and start chatting…</p>}
        {messages.map((m, i) => (
          <div key={i} style={{ marginBottom: 10, textAlign: m.role === "user" ? "right" : "left" }}>
            <span style={{ display: "inline-block", padding: "8px 12px", borderRadius: 8, background: m.role === "user" ? "#2563eb" : "#1e293b", maxWidth: "85%", whiteSpace: "pre-wrap", wordBreak: "break-word" }}>
              {m.content || (streaming && i === messages.length - 1 ? "…" : "")}
            </span>
          </div>
        ))}
        <div ref={endRef} />
      </div>

      <div style={{ display: "flex", gap: 8 }}>
        <input value={input} onChange={e => setInput(e.target.value)} onKeyDown={e => e.key === "Enter" && !e.shiftKey && send()} placeholder="Message…" disabled={streaming} style={{ flex: 1, padding: 10, borderRadius: 8, background: "#080d17", color: "white", border: "1px solid #43516a" }} />
        <button onClick={send} disabled={streaming || !input.trim()} style={{ padding: "10px 16px", borderRadius: 8, background: streaming ? "#334155" : "#2563eb", color: "white", border: 0 }}>
          {streaming ? "…" : "Send"}
        </button>
      </div>
    </main>
  );
}

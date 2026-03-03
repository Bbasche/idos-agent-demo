import { useState, useRef, useEffect } from "react";
import Message from "./Message";

const SUGGESTED_PROMPTS = [
  { label: "Verify user KYC", text: "Walk me through verifying KYC for a user" },
  { label: "List shared credentials", text: "List all shared credentials across users" },
  { label: "Check passporting options", text: "What passporting peers are available?" },
  { label: "Onboard my wallet", text: "Check my profile and onboard me if needed" },
];

export default function ChatPanel({ walletAddress }) {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [streaming, setStreaming] = useState(false);
  const scrollRef = useRef(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  async function sendMessage(text) {
    const userText = text || input.trim();
    if (!userText || streaming) return;

    setInput("");
    setStreaming(true);

    const userMsg = { id: Date.now(), role: "user", content: userText };
    const assistantMsg = {
      id: Date.now() + 1,
      role: "assistant",
      content: "",
      toolCalls: [],
    };

    setMessages((prev) => [...prev, userMsg, assistantMsg]);

    // Build conversation history for the API (only user/assistant text content)
    const apiMessages = [...messages, userMsg].map((m) => ({
      role: m.role,
      content: m.content,
    }));

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: apiMessages, walletAddress }),
      });

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const parts = buffer.split("\n\n");
        buffer = parts.pop(); // keep incomplete chunk

        for (const part of parts) {
          const eventMatch = part.match(/^event: (.+)$/m);
          const dataMatch = part.match(/^data: (.+)$/m);
          if (!eventMatch || !dataMatch) continue;

          const event = eventMatch[1];
          const data = JSON.parse(dataMatch[1]);

          setMessages((prev) => {
            const updated = [...prev];
            const last = { ...updated[updated.length - 1] };
            last.toolCalls = [...(last.toolCalls || [])];

            switch (event) {
              case "text":
                last.content += data.content;
                break;
              case "tool_start":
                last.toolCalls.push({
                  id: data.id,
                  name: data.name,
                  input: data.input,
                  output: null,
                  status: "running",
                  isError: false,
                });
                break;
              case "tool_result": {
                const idx = last.toolCalls.findIndex((tc) => tc.id === data.id);
                if (idx !== -1) {
                  last.toolCalls[idx] = {
                    ...last.toolCalls[idx],
                    output: data.output,
                    status: data.isError ? "error" : "done",
                    isError: data.isError,
                  };
                }
                break;
              }
              case "error":
                last.content += `\n\nError: ${data.message}`;
                break;
            }

            updated[updated.length - 1] = last;
            return updated;
          });
        }
      }
    } catch (err) {
      setMessages((prev) => {
        const updated = [...prev];
        const last = { ...updated[updated.length - 1] };
        last.content += `\n\nConnection error: ${err.message}`;
        updated[updated.length - 1] = last;
        return updated;
      });
    } finally {
      setStreaming(false);
    }
  }

  const showSuggestions = messages.length === 0;

  return (
    <div
      style={{
        flex: 1,
        display: "flex",
        flexDirection: "column",
        maxWidth: 800,
        margin: "0 auto",
        width: "100%",
        padding: "0 16px",
      }}
    >
      <div
        ref={scrollRef}
        style={{
          flex: 1,
          overflowY: "auto",
          padding: "24px 0",
        }}
      >
        {showSuggestions && (
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              height: "100%",
              gap: 24,
            }}
          >
            <div style={{ textAlign: "center" }}>
              <h2 style={{ fontSize: 24, fontWeight: 600, color: "#e0e0e0", marginBottom: 8 }}>
                What would you like to check?
              </h2>
              <p style={{ color: "#888", fontSize: 14 }}>
                Ask me about identity verification, credentials, or compliance on idOS.
              </p>
            </div>
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "1fr 1fr",
                gap: 12,
                maxWidth: 500,
              }}
            >
              {SUGGESTED_PROMPTS.map((p) => (
                <button
                  key={p.label}
                  onClick={() => sendMessage(p.text)}
                  style={{
                    padding: "14px 16px",
                    background: "rgba(102, 126, 234, 0.08)",
                    border: "1px solid rgba(102, 126, 234, 0.2)",
                    borderRadius: 12,
                    color: "#e0e0e0",
                    fontSize: 13,
                    cursor: "pointer",
                    textAlign: "left",
                    transition: "all 0.15s",
                  }}
                  onMouseEnter={(e) => {
                    e.target.style.background = "rgba(102, 126, 234, 0.15)";
                    e.target.style.borderColor = "rgba(102, 126, 234, 0.4)";
                  }}
                  onMouseLeave={(e) => {
                    e.target.style.background = "rgba(102, 126, 234, 0.08)";
                    e.target.style.borderColor = "rgba(102, 126, 234, 0.2)";
                  }}
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>
        )}

        {messages.map((m) => (
          <Message key={m.id} message={m} />
        ))}
      </div>

      <div
        style={{
          padding: "16px 0",
          borderTop: "1px solid rgba(102, 126, 234, 0.1)",
        }}
      >
        <div
          style={{
            display: "flex",
            gap: 8,
            background: "#1a1a2e",
            border: "1px solid rgba(102, 126, 234, 0.2)",
            borderRadius: 12,
            padding: "4px 4px 4px 16px",
            alignItems: "center",
          }}
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && sendMessage()}
            placeholder={streaming ? "Waiting for response..." : "Ask about identity, credentials, compliance..."}
            disabled={streaming}
            style={{
              flex: 1,
              background: "transparent",
              border: "none",
              outline: "none",
              color: "#e0e0e0",
              fontSize: 14,
              padding: "10px 0",
            }}
          />
          <button
            onClick={() => sendMessage()}
            disabled={streaming || !input.trim()}
            style={{
              padding: "10px 20px",
              background:
                streaming || !input.trim()
                  ? "rgba(102, 126, 234, 0.3)"
                  : "#667eea",
              border: "none",
              borderRadius: 8,
              color: "white",
              fontSize: 14,
              fontWeight: 600,
              cursor: streaming || !input.trim() ? "default" : "pointer",
              transition: "background 0.15s",
            }}
          >
            Send
          </button>
        </div>
      </div>
    </div>
  );
}

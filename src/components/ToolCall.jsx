import { useState } from "react";

export default function ToolCall({ toolCall }) {
  const [expanded, setExpanded] = useState(false);
  const { name, input, output, status } = toolCall;

  const statusIcon =
    status === "running" ? "\u25CB" : status === "error" ? "\u2717" : "\u2713";
  const statusColor =
    status === "running" ? "#667eea" : status === "error" ? "#ff6b6b" : "#2ECC71";

  return (
    <div
      style={{
        background: "rgba(102, 126, 234, 0.08)",
        border: "1px solid rgba(102, 126, 234, 0.15)",
        borderRadius: 8,
        padding: "10px 14px",
        marginTop: 8,
        fontSize: 13,
      }}
    >
      <div
        onClick={() => setExpanded(!expanded)}
        style={{
          display: "flex",
          alignItems: "center",
          gap: 8,
          cursor: "pointer",
          userSelect: "none",
        }}
      >
        <span style={{ color: statusColor, fontSize: 14, fontWeight: 700 }}>
          {statusIcon}
        </span>
        <span
          style={{
            fontFamily: "monospace",
            color: "#667eea",
            fontWeight: 600,
          }}
        >
          {name}
        </span>
        {status === "running" && (
          <span
            style={{
              color: "#888",
              fontSize: 11,
              animation: "pulse 1.5s infinite",
            }}
          >
            running...
          </span>
        )}
        <span style={{ marginLeft: "auto", color: "#666", fontSize: 11 }}>
          {expanded ? "\u25B2" : "\u25BC"}
        </span>
      </div>

      {expanded && (
        <div style={{ marginTop: 10 }}>
          {input && (
            <div style={{ marginBottom: 8 }}>
              <div style={{ color: "#888", fontSize: 11, marginBottom: 4 }}>
                INPUT
              </div>
              <pre
                style={{
                  background: "#0a0a1a",
                  padding: "8px 12px",
                  borderRadius: 6,
                  fontSize: "0.8rem",
                  fontFamily: "monospace",
                  color: "#ccc",
                  overflowX: "auto",
                  whiteSpace: "pre-wrap",
                  wordBreak: "break-word",
                  margin: 0,
                }}
              >
                {JSON.stringify(input, null, 2)}
              </pre>
            </div>
          )}
          {output && (
            <div>
              <div style={{ color: "#888", fontSize: 11, marginBottom: 4 }}>
                OUTPUT
              </div>
              <pre
                style={{
                  background: "#0a0a1a",
                  padding: "8px 12px",
                  borderRadius: 6,
                  fontSize: "0.8rem",
                  fontFamily: "monospace",
                  color: toolCall.isError ? "#ff6b6b" : "#ccc",
                  overflowX: "auto",
                  whiteSpace: "pre-wrap",
                  wordBreak: "break-word",
                  margin: 0,
                  maxHeight: 300,
                  overflow: "auto",
                }}
              >
                {output}
              </pre>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

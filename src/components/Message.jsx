import ToolCall from "./ToolCall";

export default function Message({ message }) {
  const isUser = message.role === "user";

  return (
    <div
      style={{
        display: "flex",
        justifyContent: isUser ? "flex-end" : "flex-start",
        marginBottom: 16,
      }}
    >
      <div
        style={{
          maxWidth: "80%",
          minWidth: 60,
        }}
      >
        <div
          style={{
            padding: "12px 16px",
            borderRadius: isUser ? "16px 16px 0 16px" : "16px 16px 16px 0",
            background: isUser ? "#667eea" : "#1a1a2e",
            border: isUser ? "none" : "1px solid rgba(102, 126, 234, 0.2)",
            color: isUser ? "white" : "#e0e0e0",
            fontSize: 14,
            lineHeight: 1.6,
            whiteSpace: "pre-wrap",
            wordBreak: "break-word",
          }}
        >
          {message.content}
        </div>

        {message.toolCalls?.map((tc) => (
          <ToolCall key={tc.id} toolCall={tc} />
        ))}
      </div>
    </div>
  );
}

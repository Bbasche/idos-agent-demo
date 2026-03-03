import "dotenv/config";
import express from "express";
import cors from "cors";
import path from "path";
import { fileURLToPath } from "url";
import { initMcpClient, isReady } from "./mcp-client.js";
import { handleChat } from "./chat-handler.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const PORT = process.env.PORT || 3333;

app.use(cors());
app.use(express.json());

// API routes
app.get("/api/health", (_req, res) => {
  res.json({ ok: true, mcpReady: isReady() });
});

app.post("/api/chat", handleChat);

// Serve Vite build in production
const distPath = path.resolve(__dirname, "../dist");
app.use(express.static(distPath));
app.get("*", (_req, res) => {
  res.sendFile(path.join(distPath, "index.html"));
});

async function start() {
  try {
    await initMcpClient();
    console.log("[Server] MCP client initialized");
  } catch (err) {
    console.error("[Server] MCP client failed to initialize:", err.message);
    console.error("[Server] Chat will fail until MCP is available");
  }

  app.listen(PORT, () => {
    console.log(`[Server] Listening on http://localhost:${PORT}`);
  });
}

start();

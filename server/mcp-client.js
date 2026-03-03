import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

let client = null;
let tools = [];
let ready = false;

export function isReady() {
  return ready;
}

export async function initMcpClient() {
  const serverPath = process.env.MCP_SERVER_PATH
    ? path.resolve(process.env.MCP_SERVER_PATH)
    : path.resolve(__dirname, "../mcp-server/index.js");

  console.log(`[MCP] Spawning server: ${serverPath}`);

  const transport = new StdioClientTransport({
    command: "node",
    args: [serverPath],
    env: {
      ...process.env,
      IDOS_CONSUMER_SIGNER: process.env.IDOS_CONSUMER_SIGNER,
      IDOS_ENCRYPTION_PRIVATE_KEY: process.env.IDOS_ENCRYPTION_PRIVATE_KEY,
      IDOS_NODE_URL: process.env.IDOS_NODE_URL || "https://nodes.playground.idos.network",
    },
  });

  client = new Client({ name: "idos-agent-demo", version: "1.0.0" }, {});
  await client.connect(transport);

  const { tools: mcpTools } = await client.listTools();
  tools = mcpTools;
  ready = true;

  console.log(`[MCP] Connected. ${tools.length} tools available:`);
  for (const t of tools) {
    console.log(`  - ${t.name}: ${t.description?.slice(0, 60)}`);
  }
}

export function getGeminiTools() {
  return [
    {
      functionDeclarations: tools.map((t) => ({
        name: t.name,
        description: t.description || "",
        parameters: t.inputSchema,
      })),
    },
  ];
}

export function getToolNames() {
  return tools.map((t) => t.name);
}

export async function callTool(name, args) {
  try {
    const result = await client.callTool({ name, arguments: args });

    const text = (result.content || [])
      .filter((c) => c.type === "text")
      .map((c) => c.text)
      .join("\n");

    return { text, isError: !!result.isError };
  } catch (err) {
    return { text: `Error calling ${name}: ${err.message}`, isError: true };
  }
}

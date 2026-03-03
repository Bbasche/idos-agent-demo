#!/usr/bin/env node
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { createConsumer } from "./consumer.js";
import { registerGrantTools } from "./tools/grants.js";
import { registerCredentialTools } from "./tools/credentials.js";
import { registerDiscoveryTools } from "./tools/discovery.js";
import { registerProfileTools } from "./tools/profiles.js";
import { registerReuseTools } from "./tools/reuse.js";
import { registerPrompts } from "./prompts/index.js";
const server = new McpServer({
    name: "idos-mcp-server",
    version: "0.1.0",
}, {
    capabilities: { logging: {} },
});
// Register all tool groups
registerGrantTools(server);
registerCredentialTools(server);
registerDiscoveryTools(server);
registerProfileTools(server);
registerReuseTools(server);
registerPrompts(server);
// Register resources
server.registerResource("server-config", "idos://config", {
    title: "idOS MCP Server Configuration",
    description: "Current server configuration and consumer address",
    mimeType: "application/json",
}, async (uri) => {
    try {
        const consumer = await createConsumer();
        return {
            contents: [
                {
                    uri: uri.href,
                    text: JSON.stringify({
                        consumerAddress: consumer.address,
                        encryptionPublicKey: consumer.encryptionPublicKey,
                        nodeUrl: process.env.IDOS_NODE_URL || "https://nodes.idos.network",
                    }, null, 2),
                },
            ],
        };
    }
    catch {
        return {
            contents: [
                {
                    uri: uri.href,
                    text: JSON.stringify({ error: "Consumer not configured. Set IDOS_CONSUMER_SIGNER and IDOS_ENCRYPTION_PRIVATE_KEY." }),
                },
            ],
        };
    }
});
async function main() {
    const transport = new StdioServerTransport();
    await server.connect(transport);
    console.error("idOS MCP Server running on stdio");
    console.error("Tools: idos_list_grants, idos_get_credentials_by_user, idos_get_credential_content, idos_verify_credential, idos_get_passporting_peers, idos_check_profile, idos_find_matching_credential, idos_get_reusable_credential, idos_rescind_credential");
}
main().catch((error) => {
    console.error("Fatal error:", error);
    process.exit(1);
});

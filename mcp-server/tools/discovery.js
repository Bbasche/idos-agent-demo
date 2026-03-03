import { z } from "zod";
import { createConsumer } from "../consumer.js";
export function registerDiscoveryTools(server) {
    server.registerTool("idos_get_passporting_peers", {
        title: "Get Passporting Peers",
        description: "Get the list of passporting peers — other consumers that participate in credential reuse. " +
            "Passporting allows users to share verified credentials between services without re-verification. " +
            "Use this to discover which services a user's credentials can be passported to/from.",
    }, async () => {
        try {
            const consumer = await createConsumer();
            const peers = await consumer.getPassportingPeers();
            return {
                content: [
                    {
                        type: "text",
                        text: JSON.stringify({ peers, count: peers.length }, null, 2),
                    },
                ],
            };
        }
        catch (err) {
            const error = err;
            return {
                content: [
                    {
                        type: "text",
                        text: `Error fetching passporting peers: ${error.message}`,
                    },
                ],
                isError: true,
            };
        }
    });
    server.registerTool("idos_get_grants_count", {
        title: "Get Grants Count",
        description: "Get the total number of access grants, optionally filtered by user ID. " +
            "Quick way to check if a user has shared any credentials with this consumer.",
        inputSchema: z.object({
            userId: z
                .string()
                .optional()
                .describe("Optional user ID to count grants for. If omitted, counts all grants."),
        }),
    }, async ({ userId }) => {
        try {
            const consumer = await createConsumer();
            const count = await consumer.getGrantsCount(userId ?? null);
            return {
                content: [
                    {
                        type: "text",
                        text: JSON.stringify({
                            count,
                            userId: userId ?? "all",
                        }, null, 2),
                    },
                ],
            };
        }
        catch (err) {
            const error = err;
            return {
                content: [
                    {
                        type: "text",
                        text: `Error counting grants: ${error.message}`,
                    },
                ],
                isError: true,
            };
        }
    });
}

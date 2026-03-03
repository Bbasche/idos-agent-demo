import { z } from "zod";
import { createConsumer } from "../consumer.js";
export function registerGrantTools(server) {
    server.registerTool("idos_list_grants", {
        title: "List Access Grants",
        description: "List access grants that users have given to this consumer. " +
            "Returns grant IDs, user IDs, credential IDs, and timestamps. " +
            "Use this to see which users have shared credentials with you.",
        inputSchema: z.object({
            page: z
                .number()
                .int()
                .positive()
                .optional()
                .default(1)
                .describe("Page number (default: 1)"),
            pageSize: z
                .number()
                .int()
                .positive()
                .max(100)
                .optional()
                .default(20)
                .describe("Results per page (default: 20, max: 100)"),
        }),
    }, async ({ page, pageSize }) => {
        try {
            const consumer = await createConsumer();
            const { grants, totalCount } = await consumer.getAccessGrants({
                page,
                size: pageSize,
            });
            return {
                content: [
                    {
                        type: "text",
                        text: JSON.stringify({
                            grants,
                            totalCount,
                            page,
                            pageSize,
                            totalPages: Math.ceil(totalCount / pageSize),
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
                        text: `Error listing grants: ${error.message}`,
                    },
                ],
                isError: true,
            };
        }
    });
    server.registerTool("idos_get_grants_for_credential", {
        title: "Get Grants for Credential",
        description: "Get all access grants associated with a specific credential ID. " +
            "Use this after listing grants to see which grants relate to a particular credential.",
        inputSchema: z.object({
            credentialId: z.string().describe("The credential ID to look up grants for"),
        }),
    }, async ({ credentialId }) => {
        try {
            const consumer = await createConsumer();
            const grants = await consumer.getAccessGrantsForCredential(credentialId);
            return {
                content: [
                    {
                        type: "text",
                        text: JSON.stringify({ credentialId, grants, count: grants.length }, null, 2),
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
                        text: `Error fetching grants for credential ${credentialId}: ${error.message}`,
                    },
                ],
                isError: true,
            };
        }
    });
}

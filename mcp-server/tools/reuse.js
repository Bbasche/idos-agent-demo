import { z } from "zod";
import { createConsumer } from "../consumer.js";
export function registerReuseTools(server) {
    server.registerTool("idos_find_matching_credential", {
        title: "Find Matching Credential",
        description: "Find credentials shared by a user that match specific criteria (type, level, issuer). " +
            "Fetches all credentials shared by the user, parses their public_notes JSON, " +
            "and filters by the provided criteria. Use this to find a reusable credential before passporting.",
        inputSchema: z.object({
            userId: z.string().describe("The idOS user ID to search credentials for"),
            credentialType: z
                .string()
                .optional()
                .describe("Optional: filter by credential type (e.g. 'KYC', 'AML', 'proof_of_personhood')"),
            credentialLevel: z
                .string()
                .optional()
                .describe("Optional: filter by credential level (e.g. 'basic', 'plus', 'defi')"),
            issuerAuthPublicKey: z
                .string()
                .optional()
                .describe("Optional: filter by issuer's auth public key"),
        }),
    }, async ({ userId, credentialType, credentialLevel, issuerAuthPublicKey }) => {
        try {
            const consumer = await createConsumer();
            const credentials = await consumer.getCredentialsSharedByUser(userId, issuerAuthPublicKey ?? null);
            const matches = credentials.filter((cred) => {
                let notes = {};
                try {
                    notes = JSON.parse(cred.public_notes);
                }
                catch {
                    return false;
                }
                if (credentialType && notes.type !== credentialType)
                    return false;
                if (credentialLevel && notes.level !== credentialLevel)
                    return false;
                return true;
            });
            return {
                content: [
                    {
                        type: "text",
                        text: JSON.stringify({
                            userId,
                            filters: { credentialType, credentialLevel, issuerAuthPublicKey },
                            matches,
                            matchCount: matches.length,
                            totalCredentials: credentials.length,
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
                        text: `Error finding matching credentials for user ${userId}: ${error.message}`,
                    },
                ],
                isError: true,
            };
        }
    });
    server.registerTool("idos_get_reusable_credential", {
        title: "Get Reusable Credential",
        description: "Fetch a credential via the compliant passporting flow. " +
            "This verifies the content hash matches the access grant hash, " +
            "ensuring tamper-proof credential reuse. Use after idos_find_matching_credential " +
            "identifies a suitable credential.",
        inputSchema: z.object({
            credentialId: z
                .string()
                .describe("The credential ID to fetch via compliant passporting"),
        }),
    }, async ({ credentialId }) => {
        try {
            const consumer = await createConsumer();
            const credential = await consumer.getReusableCredentialCompliantly(credentialId);
            return {
                content: [
                    {
                        type: "text",
                        text: JSON.stringify({
                            credentialId,
                            credential: {
                                id: credential.id,
                                user_id: credential.user_id,
                                public_notes: credential.public_notes,
                                issuer_auth_public_key: credential.issuer_auth_public_key,
                                original_id: credential.original_id,
                            },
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
                        text: `Error fetching reusable credential ${credentialId}: ${error.message}`,
                    },
                ],
                isError: true,
            };
        }
    });
    server.registerTool("idos_rescind_credential", {
        title: "Rescind Shared Credential",
        description: "Revoke consumer access to a previously shared credential. " +
            "After rescinding, this consumer can no longer decrypt or access the credential content. " +
            "This is irreversible — the user would need to re-share to restore access.",
        inputSchema: z.object({
            credentialId: z
                .string()
                .describe("The credential ID to rescind access for"),
        }),
    }, async ({ credentialId }) => {
        try {
            const consumer = await createConsumer();
            await consumer.rescindSharedCredential(credentialId);
            return {
                content: [
                    {
                        type: "text",
                        text: JSON.stringify({
                            credentialId,
                            status: "rescinded",
                            message: "Consumer access to this credential has been revoked.",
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
                        text: `Error rescinding credential ${credentialId}: ${error.message}`,
                    },
                ],
                isError: true,
            };
        }
    });
}

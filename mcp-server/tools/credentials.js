import { z } from "zod";
import { createConsumer } from "../consumer.js";
export function registerCredentialTools(server) {
    server.registerTool("idos_get_credentials_by_user", {
        title: "Get Credentials Shared by User",
        description: "Get all credentials that a specific user has shared with this consumer. " +
            "Returns credential metadata (ID, issuer, type, level) but NOT the encrypted content. " +
            "Use idos_get_credential_content to decrypt a specific credential.",
        inputSchema: z.object({
            userId: z.string().describe("The idOS user ID to look up shared credentials for"),
            issuerAuthPublicKey: z
                .string()
                .optional()
                .describe("Optional: filter by issuer's auth public key"),
        }),
    }, async ({ userId, issuerAuthPublicKey }) => {
        try {
            const consumer = await createConsumer();
            const credentials = await consumer.getCredentialsSharedByUser(userId, issuerAuthPublicKey ?? null);
            return {
                content: [
                    {
                        type: "text",
                        text: JSON.stringify({ userId, credentials, count: credentials.length }, null, 2),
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
                        text: `Error fetching credentials for user ${userId}: ${error.message}`,
                    },
                ],
                isError: true,
            };
        }
    });
    server.registerTool("idos_get_credential_content", {
        title: "Get Decrypted Credential Content",
        description: "Decrypt and return the full content of a shared credential. " +
            "Requires a valid access grant data ID (from idos_list_grants). " +
            "Returns the W3C Verifiable Credential as JSON including credentialSubject, issuer, and proof.",
        inputSchema: z.object({
            grantDataId: z
                .string()
                .describe("The grant data ID (dataId from an access grant) to decrypt"),
        }),
    }, async ({ grantDataId }) => {
        try {
            const consumer = await createConsumer();
            const content = await consumer.getCredentialSharedContentDecrypted(grantDataId);
            // Try to parse as JSON for pretty output
            let parsed;
            try {
                parsed = JSON.parse(content);
            }
            catch {
                parsed = null;
            }
            return {
                content: [
                    {
                        type: "text",
                        text: parsed ? JSON.stringify(parsed, null, 2) : content,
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
                        text: `Error decrypting credential: ${error.message}`,
                    },
                ],
                isError: true,
            };
        }
    });
    server.registerTool("idos_verify_credential", {
        title: "Verify Credential",
        description: "Verify the cryptographic signature of a W3C Verifiable Credential. " +
            "Pass the credential JSON and a list of trusted issuers. " +
            "Returns whether the credential is valid and any verification errors.",
        inputSchema: z.object({
            credential: z
                .string()
                .describe("The W3C Verifiable Credential as a JSON string"),
            issuers: z
                .array(z.object({
                issuer: z.string().describe("Issuer URL (e.g. https://relay.idos.network)"),
                publicKeyMultibase: z.string().describe("Issuer's public key in multibase format"),
            }))
                .describe("List of trusted issuers to verify against"),
        }),
    }, async ({ credential, issuers }) => {
        try {
            const consumer = await createConsumer();
            const parsed = JSON.parse(credential);
            const [isValid, errors] = await consumer.verifyCredential(parsed, issuers);
            return {
                content: [
                    {
                        type: "text",
                        text: JSON.stringify({
                            valid: isValid,
                            errors: errors || [],
                            credential: {
                                issuer: parsed.issuer,
                                type: parsed.type,
                                issuanceDate: parsed.issuanceDate,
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
                        text: `Error verifying credential: ${error.message}`,
                    },
                ],
                isError: true,
            };
        }
    });
}

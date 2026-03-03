import { z } from "zod";
export function registerPrompts(server) {
    server.registerPrompt("verify-user-kyc", {
        title: "Verify User KYC",
        description: "Step-by-step workflow to verify a user's KYC credentials via idOS. " +
            "Guides the agent through listing grants, fetching credentials, and verifying signatures.",
        argsSchema: {
            userId: z.string().describe("The idOS user ID to verify"),
        },
    }, ({ userId }) => ({
        messages: [
            {
                role: "user",
                content: {
                    type: "text",
                    text: [
                        `Verify the KYC status for idOS user: ${userId}`,
                        "",
                        "Follow these steps:",
                        "1. Use idos_get_grants_count to check if this user has shared any credentials",
                        "2. Use idos_get_credentials_by_user to list their shared credentials",
                        "3. For each credential, use idos_get_credential_content to decrypt it",
                        "4. Use idos_verify_credential to verify the cryptographic signature",
                        "5. Summarize: user identity details, credential validity, issuer, and KYC level",
                    ].join("\n"),
                },
            },
        ],
    }));
    server.registerPrompt("list-all-shared-credentials", {
        title: "List All Shared Credentials",
        description: "List and summarize all credentials shared with this consumer across all users.",
    }, () => ({
        messages: [
            {
                role: "user",
                content: {
                    type: "text",
                    text: [
                        "List all credentials shared with this idOS consumer.",
                        "",
                        "Steps:",
                        "1. Use idos_list_grants to get all access grants (paginate if needed)",
                        "2. Group grants by user ID",
                        "3. For each user, use idos_get_credentials_by_user to get credential metadata",
                        "4. Present a summary table: User ID | Credential Count | Latest Grant Date",
                    ].join("\n"),
                },
            },
        ],
    }));
    server.registerPrompt("check-passporting-options", {
        title: "Check Passporting Options",
        description: "Discover which services support credential passporting and explain the reuse flow.",
    }, () => ({
        messages: [
            {
                role: "user",
                content: {
                    type: "text",
                    text: [
                        "Check what credential passporting options are available.",
                        "",
                        "Steps:",
                        "1. Use idos_get_passporting_peers to discover available peers",
                        "2. Explain what passporting means (credential reuse without re-verification)",
                        "3. List available peers and what credentials can be shared",
                        "4. Explain the flow: user grants access → credentials shared compliantly between services",
                    ].join("\n"),
                },
            },
        ],
    }));
    server.registerPrompt("onboard-user", {
        title: "Onboard User",
        description: "End-to-end workflow to onboard a new user: check for an existing profile, " +
            "find reusable credentials, fetch and verify them, or guide toward Relay KYC " +
            "if no existing credential is available.",
        argsSchema: {
            address: z.string().describe("The wallet address of the user to onboard"),
        },
    }, ({ address }) => ({
        messages: [
            {
                role: "user",
                content: {
                    type: "text",
                    text: [
                        `Onboard user with wallet address: ${address}`,
                        "",
                        "Follow these steps:",
                        "",
                        "1. **Check profile**: Use idos_check_profile to see if this address has an idOS profile.",
                        "   - If no profile exists, explain that the user needs to create one via the idOS dashboard or a wallet that supports idOS.",
                        "",
                        "2. **Find matching credentials**: If the profile exists, use idos_find_matching_credential to search for KYC credentials.",
                        "   - Try filtering by credentialType 'KYC' first.",
                        "   - Note which issuers and levels are available.",
                        "",
                        "3. **Fetch reusable credential**: If a matching credential is found, use idos_get_reusable_credential to fetch it via the compliant passporting flow.",
                        "   - This verifies the content hash matches the access grant hash (tamper-proof).",
                        "",
                        "4. **Verify the credential**: Use idos_verify_credential to check the cryptographic signature against trusted issuers.",
                        "",
                        "5. **If no credential exists**: Explain the Relay alternative:",
                        "   - idOS Relay (https://relay.idos.network) is a KYC aggregation service.",
                        "   - Relay handles the full verification flow: redirect user → KYC provider → W3C VC issued → credential written to idOS.",
                        "   - The consumer receives a webhook when verification completes.",
                        "   - This is the recommended path when users don't have existing credentials to reuse.",
                        "   - See the Relay documentation for integration details.",
                        "",
                        "6. **Summarize**: Present the onboarding result — profile status, credential found (or not), verification result, and recommended next action.",
                    ].join("\n"),
                },
            },
        ],
    }));
}

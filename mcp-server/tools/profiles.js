import { z } from "zod";
import { checkProfileByAddress } from "../consumer.js";
export function registerProfileTools(server) {
    server.registerTool("idos_check_profile", {
        title: "Check Profile by Address",
        description: "Check if a wallet address has an idOS profile. " +
            "This is a lightweight check that does NOT require an access grant — " +
            "it queries the idOS network directly. Use this before attempting to fetch credentials.",
        inputSchema: z.object({
            address: z
                .string()
                .describe("The wallet address to check (e.g. 0x... for EVM, near account, etc.)"),
        }),
    }, async ({ address }) => {
        try {
            const result = await checkProfileByAddress(address);
            return {
                content: [
                    {
                        type: "text",
                        text: JSON.stringify({ address, hasProfile: result }, null, 2),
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
                        text: `Error checking profile for ${address}: ${error.message}`,
                    },
                ],
                isError: true,
            };
        }
    });
}

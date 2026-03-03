import { idOSConsumer } from "@idos-network/consumer";
import { createNodeKwilClient } from "@idos-network/kwil-infra";
import { hasProfile } from "@idos-network/kwil-infra/actions";
import nacl from "tweetnacl";
let _consumer = null;
let _kwilClient = null;
async function getKwilClient() {
    if (_kwilClient)
        return _kwilClient;
    _kwilClient = await createNodeKwilClient({
        nodeUrl: process.env.IDOS_NODE_URL || "https://nodes.idos.network",
    });
    return _kwilClient;
}
export async function createConsumer() {
    if (_consumer)
        return _consumer;
    const signerKey = process.env.IDOS_CONSUMER_SIGNER;
    const encryptionKey = process.env.IDOS_ENCRYPTION_PRIVATE_KEY;
    if (!signerKey) {
        throw new Error("IDOS_CONSUMER_SIGNER env var is required (base64-encoded NaCl signing secret key)");
    }
    if (!encryptionKey) {
        throw new Error("IDOS_ENCRYPTION_PRIVATE_KEY env var is required (base64-encoded NaCl box secret key)");
    }
    _consumer = await idOSConsumer.init({
        nodeUrl: process.env.IDOS_NODE_URL || "https://nodes.idos.network",
        consumerSigner: nacl.sign.keyPair.fromSecretKey(Buffer.from(signerKey, "base64")),
        recipientEncryptionPrivateKey: encryptionKey,
    });
    return _consumer;
}
export async function checkProfileByAddress(address) {
    const kwilClient = await getKwilClient();
    const result = await hasProfile(kwilClient, { address });
    return result.has_profile;
}

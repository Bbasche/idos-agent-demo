import { ConnectButton } from "@rainbow-me/rainbowkit";
import { useAccount } from "wagmi";
import ChatPanel from "./components/ChatPanel";

export default function App() {
  const { address } = useAccount();

  return (
    <div style={{ minHeight: "100vh", display: "flex", flexDirection: "column" }}>
      <header
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          padding: "16px 24px",
          borderBottom: "1px solid rgba(102, 126, 234, 0.15)",
          background: "rgba(15, 12, 41, 0.95)",
          backdropFilter: "blur(10px)",
          position: "sticky",
          top: 0,
          zIndex: 100,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
          <div
            style={{
              width: 32,
              height: 32,
              borderRadius: 8,
              background: "linear-gradient(135deg, #667eea 0%, #764ba2 100%)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: 16,
              fontWeight: 700,
              color: "white",
            }}
          >
            id
          </div>
          <h1 style={{ fontSize: 18, fontWeight: 600, color: "#e0e0e0" }}>
            idOS Compliance Agent
          </h1>
        </div>
        <ConnectButton />
      </header>

      <main style={{ flex: 1, display: "flex", overflow: "hidden" }}>
        <ChatPanel walletAddress={address} />
      </main>
    </div>
  );
}

import { GoogleGenerativeAI } from "@google/generative-ai";
import { getGeminiTools, callTool } from "./mcp-client.js";
import { buildSystemPrompt } from "./system-prompt.js";

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
const MAX_ITERATIONS = 10;

export async function handleChat(req, res) {
  const { messages, walletAddress } = req.body;

  if (!messages || !Array.isArray(messages)) {
    return res.status(400).json({ error: "messages array required" });
  }

  res.writeHead(200, {
    "Content-Type": "text/event-stream",
    "Cache-Control": "no-cache",
    Connection: "keep-alive",
  });

  const emit = (event, data) => {
    res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
  };

  try {
    const systemPrompt = buildSystemPrompt(walletAddress);
    const tools = getGeminiTools();

    const model = genAI.getGenerativeModel({
      model: "gemini-2.0-flash",
      systemInstruction: systemPrompt,
      tools,
    });

    // Convert frontend messages to Gemini history format
    // All messages except the last user message go into history
    const geminiHistory = [];
    for (let i = 0; i < messages.length - 1; i++) {
      const m = messages[i];
      geminiHistory.push({
        role: m.role === "assistant" ? "model" : "user",
        parts: [{ text: m.content }],
      });
    }

    const chat = model.startChat({ history: geminiHistory });

    // The last message is what we send
    const lastMessage = messages[messages.length - 1].content;
    let result = await chat.sendMessage(lastMessage);

    for (let i = 0; i < MAX_ITERATIONS; i++) {
      const response = result.response;
      const candidates = response.candidates;
      if (!candidates || candidates.length === 0) {
        emit("done", {});
        break;
      }

      const parts = candidates[0].content.parts;
      const functionCalls = [];

      // Process all parts
      for (const part of parts) {
        if (part.text) {
          emit("text", { content: part.text });
        }
        if (part.functionCall) {
          functionCalls.push(part.functionCall);
        }
      }

      // No function calls — we're done
      if (functionCalls.length === 0) {
        emit("done", {});
        break;
      }

      // Execute each function call via MCP
      const functionResponses = [];
      for (const fc of functionCalls) {
        const callId = `${fc.name}_${Date.now()}`;

        emit("tool_start", {
          id: callId,
          name: fc.name,
          input: fc.args,
        });

        const mcpResult = await callTool(fc.name, fc.args || {});

        emit("tool_result", {
          id: callId,
          name: fc.name,
          output: mcpResult.text,
          isError: mcpResult.isError,
        });

        functionResponses.push({
          functionResponse: {
            name: fc.name,
            response: { result: mcpResult.text },
          },
        });
      }

      // Send function results back to Gemini for the next iteration
      result = await chat.sendMessage(functionResponses);
    }
  } catch (err) {
    console.error("[Chat] Error:", err);
    emit("error", { message: err.message });
  } finally {
    res.end();
  }
}

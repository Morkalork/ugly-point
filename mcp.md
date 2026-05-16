# MCP

## Giving your AI context

---

## What is MCP?

**Model Context Protocol** — an open standard from Anthropic for connecting AI assistants to the data and tools they need.

Think *USB-C for AI integrations*: one protocol, many providers.

---

## Why it exists

Every assistant × every service used to need a bespoke integration.

* Slack-in-Claude, Slack-in-ChatGPT, Slack-in-Cursor — all different.
* Every new assistant meant rebuilding every integration from scratch.

With MCP, a single server speaks the protocol once and every compliant AI client can use it.

---

## The shape of it

* **MCP server** — exposes capabilities. *Your code.*
* **MCP client** — embedded in the AI app, speaks the protocol.
* **Host** — the AI assistant itself (Claude Desktop, Cursor, IDEs…).

Transport: JSON-RPC 2.0 over `stdio` (local) or HTTP+SSE (remote).

---

## Three primitives

| Primitive     | What it is                | Who initiates             |
|---------------|---------------------------|---------------------------|
| **Tools**     | Functions the AI can call | The model decides         |
| **Resources** | Data the AI can read      | Model, when it needs ctx  |
| **Prompts**   | Reusable templates        | The user (slash-commands) |

Most servers start by exposing a few **tools**.

---

## What happens at runtime

1. The host starts and spawns your MCP server.
2. Client and server handshake — capabilities and tool list exchanged.
3. The AI sees your tools alongside its built-in ones.
4. When the model decides to call one, the client sends JSON-RPC to your server.
5. Your server runs the code, returns a result.
6. The AI continues — now with that result in its context.

---

## Minimal server — setup

```typescript
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";

const server = new McpServer({
  name: "weather",
  version: "1.0.0",
});
```

Imports the SDK and names the server. Nothing exposed yet.

---

## Minimal server — one tool

```typescript
server.tool(
  "get_weather",
  "Get the current weather for a city.",
  { city: z.string() },
  async ({ city }) => ({
    content: [{ type: "text", text: `It's sunny in ${city}.` }],
  }),
);

await server.connect(new StdioServerTransport());
```

A name, a description, a schema, a handler. `stdio` is the simplest transport.

---

## Wiring it into a host

Claude Desktop reads `claude_desktop_config.json`:

```json
{
  "mcpServers": {
    "weather": {
      "command": "node",
      "args": ["/abs/path/to/server.js"]
    }
  }
}
```

Restart the host — your tool appears in the AI's tool list.

---

## What the AI sees

To the model, your tool looks exactly like a native one:

* a **name** — `get_weather`
* a **description** — used to decide *when* to call it
* an **input schema** — what arguments are valid

The model decides to invoke it; the client routes the call; your server runs.

---

## Why this matters

* AI apps become **composable** — drop in any compliant server.
* Servers are **reusable** across hosts.
* Capabilities ship **independently** of the model.

The protocol is the contract; everything else is your code.

---

## Try it

* Spec & docs — [modelcontextprotocol.io](https://modelcontextprotocol.io)
* TS SDK — `@modelcontextprotocol/sdk`
* Reference servers — `github.com/modelcontextprotocol/servers`

Go build something **ugly** and useful :rocket:

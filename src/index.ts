#!/usr/bin/env node
/**
 * Taboola Backstage MCP server (stdio).
 *
 * Exposes the entire Backstage REST API as Model Context Protocol tools.
 * Auth is OAuth2 client_credentials. Credentials are read from
 *   TABOOLA_CLIENT_ID / TABOOLA_CLIENT_SECRET (see .env.example).
 *
 * Run:
 *   node dist/index.js
 *
 * MCP client (e.g. Claude Desktop) config example:
 *   {
 *     "command": "node",
 *     "args": ["/abs/path/to/dist/index.js"],
 *     "env": {
 *       "TABOOLA_CLIENT_ID": "...",
 *       "TABOOLA_CLIENT_SECRET": "..."
 *     }
 *   }
 */

import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
  type Tool,
} from "@modelcontextprotocol/sdk/types.js";

import { loadConfig } from "./config.js";
import { TaboolaClient, TaboolaApiError } from "./client.js";
import { zodToJsonSchema, type AnyToolDefinition } from "./tools/framework.js";

import { accountTools } from "./tools/account.js";
import { dictionaryTools } from "./tools/dictionary.js";
import { campaignTools } from "./tools/campaigns.js";
import { itemTools } from "./tools/items.js";
import { audienceTools } from "./tools/audiences.js";
import { conversionTools } from "./tools/conversions.js";
import { reportTools } from "./tools/reports.js";
import { publisherTools } from "./tools/publishers.js";
import { videoTools } from "./tools/video.js";
import { genericTools } from "./tools/generic.js";

const allTools: AnyToolDefinition[] = [
  ...accountTools,
  ...dictionaryTools,
  ...campaignTools,
  ...itemTools,
  ...audienceTools,
  ...conversionTools,
  ...reportTools,
  ...publisherTools,
  ...videoTools,
  ...genericTools,
];

async function main(): Promise<void> {
  // Auto-load .env if present (best-effort; we don't depend on dotenv).
  try {
    await loadDotenvIfPresent();
  } catch {
    // swallow — env may already be configured by the MCP host
  }

  const cfg = loadConfig();
  const client = new TaboolaClient(cfg);

  const toolByName = new Map<string, AnyToolDefinition>();
  for (const t of allTools) {
    if (toolByName.has(t.name)) {
      throw new Error(`Duplicate tool name: ${t.name}`);
    }
    toolByName.set(t.name, t);
  }

  const server = new Server(
    { name: "taboola-backstage-full-mcp", version: "1.1.0" },
    { capabilities: { tools: {} } }
  );

  // Advertise the tool list.
  server.setRequestHandler(ListToolsRequestSchema, async () => {
    const tools: Tool[] = allTools.map((t) => ({
      name: t.name,
      description: t.description,
      inputSchema: zodToJsonSchema(t.schema) as Tool["inputSchema"],
    }));
    return { tools };
  });

  // Dispatch tool calls.
  server.setRequestHandler(CallToolRequestSchema, async (req) => {
    const name = req.params.name;
    const def = toolByName.get(name);
    if (!def) {
      return {
        isError: true,
        content: [
          {
            type: "text",
            text: `Unknown tool '${name}'. Call list_tools to see available tools.`,
          },
        ],
      };
    }
    const rawArgs = (req.params.arguments ?? {}) as unknown;
    const parsed = def.schema.safeParse(rawArgs);
    if (!parsed.success) {
      return {
        isError: true,
        content: [
          {
            type: "text",
            text: `Invalid arguments for ${name}: ${parsed.error.message}`,
          },
        ],
      };
    }
    try {
      const result = await def.handler(parsed.data, client);
      return {
        content: [
          {
            type: "text",
            text:
              typeof result === "string" ? result : JSON.stringify(result, null, 2),
          },
        ],
      };
    } catch (err) {
      const msg =
        err instanceof TaboolaApiError
          ? err.message
          : err instanceof Error
            ? err.message
            : String(err);
      return {
        isError: true,
        content: [{ type: "text", text: msg }],
      };
    }
  });

  const transport = new StdioServerTransport();
  await server.connect(transport);
  // Log only to stderr to keep stdout for the MCP protocol stream.
  process.stderr.write(
    `taboola-backstage-full-mcp ready. ${allTools.length} tools registered.\n`
  );
}

/**
 * Tiny .env loader. We avoid the dotenv dep to keep the install footprint
 * minimal. Only KEY=value lines are supported.
 */
async function loadDotenvIfPresent(): Promise<void> {
  const fs = await import("node:fs/promises");
  const path = await import("node:path");
  const url = await import("node:url");
  // Resolve .env relative to the running file's directory.
  const dir = path.dirname(url.fileURLToPath(import.meta.url));
  const candidates = [path.join(dir, "..", ".env"), path.join(process.cwd(), ".env")];
  for (const candidate of candidates) {
    try {
      const text = await fs.readFile(candidate, "utf8");
      for (const line of text.split(/\r?\n/)) {
        const trimmed = line.trim();
        if (!trimmed || trimmed.startsWith("#")) continue;
        const eq = trimmed.indexOf("=");
        if (eq <= 0) continue;
        const key = trimmed.slice(0, eq).trim();
        let value = trimmed.slice(eq + 1).trim();
        if (
          (value.startsWith('"') && value.endsWith('"')) ||
          (value.startsWith("'") && value.endsWith("'"))
        ) {
          value = value.slice(1, -1);
        }
        if (!(key in process.env)) process.env[key] = value;
      }
      return;
    } catch {
      // try next candidate
    }
  }
}

main().catch((err) => {
  process.stderr.write(`Fatal: ${err instanceof Error ? err.stack ?? err.message : String(err)}\n`);
  process.exit(1);
});

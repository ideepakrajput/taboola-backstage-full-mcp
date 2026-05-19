/**
 * Generic Backstage API request tool — an escape hatch for endpoints not yet
 * covered by a typed tool. Lets the model call any path the API exposes
 * without us having to ship a dedicated wrapper for every long-tail call.
 *
 * Use sparingly — typed tools provide better LLM hints and validation.
 */

import { z } from "zod";
import { tool, AnyToolDefinition } from "./framework.js";

export const genericTools: AnyToolDefinition[] = [
  tool({
    name: "taboola_call_backstage_endpoint",
    description:
      "ESCAPE HATCH. Call any Taboola Backstage API endpoint directly. Use only when no dedicated " +
      "tool exists. Parameters: `method` (GET/POST/PUT/PATCH/DELETE), `path` (relative path, e.g. " +
      "'/acme-advertiser/campaigns/123'), `query` (optional query-string object), `body` " +
      "(optional JSON request body). Returns the parsed response body.",
    schema: z.object({
      method: z.enum(["GET", "POST", "PUT", "PATCH", "DELETE"]).describe("HTTP method."),
      path: z
        .string()
        .describe(
          "Relative path under /backstage/api/1.0. Should usually start with '/' and include the account_id segment."
        ),
      query: z
        .record(z.union([z.string(), z.number(), z.boolean()]))
        .optional()
        .describe("Optional query-string parameters."),
      body: z.any().optional().describe("Optional JSON request body."),
    }),
    handler: async (a, c) =>
      c.request(a.path, {
        method: a.method,
        query: a.query,
        body: a.body as any,
      }),
  }),
];

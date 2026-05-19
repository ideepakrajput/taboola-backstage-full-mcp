/**
 * Tool framework — a small wrapper that lets each tool module declare
 * { name, description, inputSchema, handler } and have it registered with
 * the MCP server in a uniform way.
 *
 * Tools receive the shared TaboolaClient and a parsed-args object. Results
 * are returned as a single JSON-stringified `text` content block (the MCP
 * convention for structured payloads).
 */

import { z, ZodType } from "zod";
import type { TaboolaClient } from "../client.js";

export interface ToolDefinition<TSchema extends ZodType> {
  name: string;
  description: string;
  schema: TSchema;
  handler: (args: z.infer<TSchema>, client: TaboolaClient) => Promise<unknown>;
}

export type AnyToolDefinition = ToolDefinition<any>;

export function tool<TSchema extends ZodType>(def: ToolDefinition<TSchema>): AnyToolDefinition {
  return def;
}

/** Convert a Zod schema into the JSON Schema shape MCP wants on the wire. */
export function zodToJsonSchema(schema: ZodType): Record<string, unknown> {
  // Minimal Zod -> JSON Schema converter sufficient for our flat-ish schemas.
  // We avoid pulling in a separate dependency to keep the install lean.
  const def: any = (schema as any)._def;
  const typeName: string = def.typeName;
  switch (typeName) {
    case "ZodString": {
      const out: any = { type: "string" };
      if (def.description) out.description = def.description;
      return out;
    }
    case "ZodNumber":
      return { type: "number", ...(def.description ? { description: def.description } : {}) };
    case "ZodBoolean":
      return { type: "boolean", ...(def.description ? { description: def.description } : {}) };
    case "ZodArray":
      return {
        type: "array",
        items: zodToJsonSchema(def.type),
        ...(def.description ? { description: def.description } : {}),
      };
    case "ZodObject": {
      const shape = def.shape();
      const props: Record<string, unknown> = {};
      const required: string[] = [];
      for (const [k, v] of Object.entries(shape) as [string, ZodType][]) {
        props[k] = zodToJsonSchema(v);
        if (!(v as any).isOptional()) required.push(k);
      }
      const out: Record<string, unknown> = { type: "object", properties: props };
      if (required.length) out.required = required;
      if (def.description) out.description = def.description;
      return out;
    }
    case "ZodOptional":
      return zodToJsonSchema(def.innerType);
    case "ZodNullable":
      return zodToJsonSchema(def.innerType);
    case "ZodDefault":
      return zodToJsonSchema(def.innerType);
    case "ZodEnum":
      return {
        type: "string",
        enum: def.values,
        ...(def.description ? { description: def.description } : {}),
      };
    case "ZodLiteral":
      return { const: def.value };
    case "ZodUnion":
      return { anyOf: def.options.map((o: ZodType) => zodToJsonSchema(o)) };
    case "ZodRecord":
      return { type: "object", additionalProperties: zodToJsonSchema(def.valueType) };
    case "ZodAny":
    case "ZodUnknown":
      return {};
    default:
      // Best-effort fallback
      return {};
  }
}

export const z2 = z;

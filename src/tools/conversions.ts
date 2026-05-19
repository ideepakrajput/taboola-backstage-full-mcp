/**
 * Conversion rules (Universal Pixel).
 *
 * Backstage exposes these under `/universal_pixel/conversion_rule`. There is
 * no DELETE — "delete" is performed by updating the rule with status='ARCHIVED'.
 */

import { z } from "zod";
import { tool, AnyToolDefinition } from "./framework.js";

const acc = () =>
  z
    .string()
    .optional()
    .describe("Alphabetic account_id. Defaults to TABOOLA_DEFAULT_ACCOUNT_ID if omitted.");

export const conversionTools: AnyToolDefinition[] = [
  tool({
    name: "taboola_get_all_conversion_rules",
    description:
      "READ. List all conversion rules available to the account, including network-level rules. " +
      "Calls GET /{account_id}/universal_pixel/conversion_rule.",
    schema: z.object({ account_id: acc() }),
    handler: async (a, c) =>
      c.request(
        `/${encodeURIComponent(c.resolveAccountId(a.account_id))}/universal_pixel/conversion_rule`
      ),
  }),
  tool({
    name: "taboola_get_all_conversion_rules_plus_data",
    description:
      "READ. List all conversion rules with their performance stats (total_actions, last_activity, " +
      "…). Calls GET /{account_id}/universal_pixel/conversion_rule/data.",
    schema: z.object({ account_id: acc() }),
    handler: async (a, c) =>
      c.request(
        `/${encodeURIComponent(c.resolveAccountId(a.account_id))}/universal_pixel/conversion_rule/data`
      ),
  }),
  tool({
    name: "taboola_get_conversion_rule",
    description:
      "READ. Get a single conversion rule by id. Calls GET " +
      "/{account_id}/universal_pixel/conversion_rule/{rule_id}.",
    schema: z.object({
      account_id: acc(),
      rule_id: z.string().describe("Conversion rule ID."),
    }),
    handler: async (a, c) =>
      c.request(
        `/${encodeURIComponent(c.resolveAccountId(a.account_id))}/universal_pixel/conversion_rule/${encodeURIComponent(
          a.rule_id
        )}`
      ),
  }),
  tool({
    name: "taboola_create_conversion_rule",
    description:
      "WRITE. Create a conversion rule. Body example: {display_name, category, type, event_name?, " +
      "condition:{...}, effects?, look_back_window?, description?}. Calls POST " +
      "/{account_id}/universal_pixel/conversion_rule.",
    schema: z.object({ account_id: acc(), rule: z.record(z.any()) }),
    handler: async (a, c) =>
      c.request(
        `/${encodeURIComponent(c.resolveAccountId(a.account_id))}/universal_pixel/conversion_rule`,
        { method: "POST", body: a.rule as any }
      ),
  }),
  tool({
    name: "taboola_update_conversion_rule",
    description:
      "WRITE. Update a conversion rule. To 'delete' a rule, send {status:'ARCHIVED'}. Calls POST " +
      "/{account_id}/universal_pixel/conversion_rule/{rule_id}.",
    schema: z.object({
      account_id: acc(),
      rule_id: z.string(),
      rule: z.record(z.any()),
    }),
    handler: async (a, c) =>
      c.request(
        `/${encodeURIComponent(c.resolveAccountId(a.account_id))}/universal_pixel/conversion_rule/${encodeURIComponent(
          a.rule_id
        )}`,
        { method: "POST", body: a.rule as any }
      ),
  }),
  tool({
    name: "taboola_archive_conversion_rule",
    description:
      "WRITE. Archive (soft-delete) a conversion rule. Convenience wrapper that calls update with " +
      "{status:'ARCHIVED'}. Calls POST /{account_id}/universal_pixel/conversion_rule/{rule_id}.",
    schema: z.object({ account_id: acc(), rule_id: z.string() }),
    handler: async (a, c) =>
      c.request(
        `/${encodeURIComponent(c.resolveAccountId(a.account_id))}/universal_pixel/conversion_rule/${encodeURIComponent(
          a.rule_id
        )}`,
        { method: "POST", body: { status: "ARCHIVED" } as any }
      ),
  }),
];

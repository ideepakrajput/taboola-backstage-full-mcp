/**
 * Publisher / site-blocking tools.
 *
 * Backstage has only an EXCLUDE list at the account level (no INCLUDE list).
 * Campaign-level blocking is handled via the campaign's `publisher_targeting`
 * — see taboola_patch_campaign_collection in campaigns.ts.
 */

import { z } from "zod";
import { tool, AnyToolDefinition } from "./framework.js";

const acc = () =>
  z
    .string()
    .optional()
    .describe("Alphabetic account_id. Defaults to TABOOLA_DEFAULT_ACCOUNT_ID if omitted.");

export const publisherTools: AnyToolDefinition[] = [
  tool({
    name: "taboola_get_all_publishers",
    description:
      "READ. Get the universe of publishers (sites) available for this account. Returns site " +
      "names suitable for use in `publisher_targeting` / `block-publisher` payloads. Calls GET " +
      "/{account_id}/allowed-publishers/.",
    schema: z.object({ account_id: acc() }),
    handler: async (a, c) =>
      c.request(
        `/${encodeURIComponent(c.resolveAccountId(a.account_id))}/allowed-publishers/`
      ),
  }),
  tool({
    name: "taboola_get_blocked_publishers",
    description:
      "READ. Get publishers blocked at the ACCOUNT level. Returns {sites:[...]}. Note: per-campaign " +
      "blocking uses the campaign's publisher_targeting (EXCLUDE) field instead. Calls GET " +
      "/{account_id}/block-publisher.",
    schema: z.object({ account_id: acc() }),
    handler: async (a, c) =>
      c.request(
        `/${encodeURIComponent(c.resolveAccountId(a.account_id))}/block-publisher`
      ),
  }),
  tool({
    name: "taboola_replace_blocked_publishers",
    description:
      "WRITE. Replace the account-level blocked publishers list. Body: {sites:['site_a',…]}. " +
      "Submitting a network publisher id is rejected (400). Calls POST " +
      "/{account_id}/block-publisher.",
    schema: z.object({
      account_id: acc(),
      sites: z.array(z.string()).describe("Site/publisher account_ids to block."),
    }),
    handler: async (a, c) =>
      c.request(
        `/${encodeURIComponent(c.resolveAccountId(a.account_id))}/block-publisher`,
        { method: "POST", body: { sites: a.sites } as any }
      ),
  }),
  tool({
    name: "taboola_patch_blocked_publishers",
    description:
      "WRITE. Add or remove specific publishers from the account-level block list without " +
      "resubmitting the whole list. Body: {sites:[...], patch_operation:'ADD'|'REMOVE'}. Calls " +
      "PATCH /{account_id}/block-publisher.",
    schema: z.object({
      account_id: acc(),
      sites: z.array(z.string()),
      patch_operation: z.enum(["ADD", "REMOVE"]),
    }),
    handler: async (a, c) =>
      c.request(
        `/${encodeURIComponent(c.resolveAccountId(a.account_id))}/block-publisher`,
        {
          method: "PATCH",
          body: { sites: a.sites, patch_operation: a.patch_operation } as any,
        }
      ),
  }),
];

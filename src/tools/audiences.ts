/**
 * Audience tools: custom (pixel-based), first-party ("my"), combined,
 * marketplace, and lookalike audiences; plus the per-campaign audience-
 * targeting endpoints.
 */

import { z } from "zod";
import { tool, AnyToolDefinition } from "./framework.js";

const acc = () =>
  z
    .string()
    .optional()
    .describe("Alphabetic account_id. Defaults to TABOOLA_DEFAULT_ACCOUNT_ID if omitted.");
const campaignId = z.string().describe("Campaign ID (numeric string).");

export const audienceTools: AnyToolDefinition[] = [
  // ---- Custom Audience Rules (pixel-based) ----
  tool({
    name: "taboola_get_all_custom_audiences",
    description:
      "READ. List all custom-audience rules (pixel-based) for the account, including network-level " +
      "rules. Calls GET /{account_id}/universal_pixel/custom_audience_rule.",
    schema: z.object({ account_id: acc() }),
    handler: async (a, c) =>
      c.request(
        `/${encodeURIComponent(c.resolveAccountId(a.account_id))}/universal_pixel/custom_audience_rule`
      ),
  }),
  tool({
    name: "taboola_get_custom_audience",
    description:
      "READ. Get a single custom-audience rule. Calls GET " +
      "/{account_id}/universal_pixel/custom_audience_rule/{rule_id}.",
    schema: z.object({
      account_id: acc(),
      rule_id: z.string().describe("Custom audience rule ID."),
    }),
    handler: async (a, c) =>
      c.request(
        `/${encodeURIComponent(c.resolveAccountId(a.account_id))}/universal_pixel/custom_audience_rule/${encodeURIComponent(
          a.rule_id
        )}`
      ),
  }),
  tool({
    name: "taboola_create_custom_audience",
    description:
      "WRITE. Create a custom-audience rule from your Taboola pixel events. Body example: " +
      "{display_name, description?, look_back_window?, condition:{...}, status?, " +
      "exclude_from_campaigns?:[id…]}. Calls POST " +
      "/{account_id}/universal_pixel/custom_audience_rule.",
    schema: z.object({ account_id: acc(), rule: z.record(z.any()) }),
    handler: async (a, c) =>
      c.request(
        `/${encodeURIComponent(c.resolveAccountId(a.account_id))}/universal_pixel/custom_audience_rule`,
        { method: "POST", body: a.rule as any }
      ),
  }),
  tool({
    name: "taboola_update_custom_audience",
    description:
      "WRITE. Update a custom-audience rule. To archive (the only form of 'delete' available), " +
      "send {status:'ARCHIVED'}. Calls POST " +
      "/{account_id}/universal_pixel/custom_audience_rule/{rule_id}.",
    schema: z.object({
      account_id: acc(),
      rule_id: z.string(),
      rule: z.record(z.any()),
    }),
    handler: async (a, c) =>
      c.request(
        `/${encodeURIComponent(c.resolveAccountId(a.account_id))}/universal_pixel/custom_audience_rule/${encodeURIComponent(
          a.rule_id
        )}`,
        { method: "POST", body: a.rule as any }
      ),
  }),

  // ---- First-party audiences ("My Audience") ----
  tool({
    name: "taboola_get_my_audience",
    description:
      "READ. Get a single first-party (\"My\") audience by id, including size and status. Calls " +
      "GET /{account_id}/audience_onboarding/{audience_id}.",
    schema: z.object({
      account_id: acc(),
      audience_id: z.string().describe("First-party audience ID."),
    }),
    handler: async (a, c) =>
      c.request(
        `/${encodeURIComponent(c.resolveAccountId(a.account_id))}/audience_onboarding/${encodeURIComponent(
          a.audience_id
        )}`
      ),
  }),
  tool({
    name: "taboola_create_first_party_audience",
    description:
      "WRITE. Create a new first-party audience shell. Body: {audience_name:'…'}. After creating, " +
      "use taboola_add_or_remove_audience_users to populate it. Calls POST " +
      "/{account_id}/audience_onboarding.",
    schema: z.object({
      account_id: acc(),
      audience_name: z.string().describe("Human-readable name for the audience."),
    }),
    handler: async (a, c) =>
      c.request(
        `/${encodeURIComponent(c.resolveAccountId(a.account_id))}/audience_onboarding`,
        { method: "POST", body: { audience_name: a.audience_name } as any }
      ),
  }),
  tool({
    name: "taboola_add_or_remove_audience_users",
    description:
      "WRITE. Add or remove users to/from a first-party audience. Body: " +
      "{operation:'ADD'|'REMOVE', identifier_type:'EMAIL'|'IDFA'|'AAID'|…, users:[hashed_id,…]}. " +
      "Calls POST /{account_id}/audience_onboarding/{audience_id}.",
    schema: z.object({
      account_id: acc(),
      audience_id: z.string(),
      operation: z.enum(["ADD", "REMOVE"]),
      identifier_type: z
        .string()
        .describe("Identifier type, e.g. EMAIL, IDFA, AAID. Check Taboola docs for full list."),
      users: z.array(z.string()).describe("List of (hashed) identifier strings."),
    }),
    handler: async (a, c) =>
      c.request(
        `/${encodeURIComponent(c.resolveAccountId(a.account_id))}/audience_onboarding/${encodeURIComponent(
          a.audience_id
        )}`,
        {
          method: "POST",
          body: {
            operation: a.operation,
            identifier_type: a.identifier_type,
            users: a.users,
          } as any,
        }
      ),
  }),

  // ---- Combined audiences ----
  tool({
    name: "taboola_get_all_combined_audiences",
    description:
      "READ. List all combined audiences for the account. Calls GET " +
      "/{account_id}/combined_audiences/.",
    schema: z.object({ account_id: acc() }),
    handler: async (a, c) =>
      c.request(
        `/${encodeURIComponent(c.resolveAccountId(a.account_id))}/combined_audiences/`
      ),
  }),
  tool({
    name: "taboola_get_combined_audience",
    description:
      "READ. Get a single combined audience by id. Calls GET " +
      "/{account_id}/combined_audiences/{combined_audience_id}.",
    schema: z.object({
      account_id: acc(),
      combined_audience_id: z.string(),
    }),
    handler: async (a, c) =>
      c.request(
        `/${encodeURIComponent(c.resolveAccountId(a.account_id))}/combined_audiences/${encodeURIComponent(
          a.combined_audience_id
        )}`
      ),
  }),
  tool({
    name: "taboola_list_available_audiences_for_combine",
    description:
      "READ. List audiences eligible to compose a combined audience. Calls GET " +
      "/{account_id}/combined_audiences/resources/audiences.",
    schema: z.object({ account_id: acc() }),
    handler: async (a, c) =>
      c.request(
        `/${encodeURIComponent(c.resolveAccountId(a.account_id))}/combined_audiences/resources/audiences`
      ),
  }),
  tool({
    name: "taboola_create_combined_audience",
    description:
      "WRITE. Create a combined audience. Body: {audience_name, description, " +
      "combined_audience_components:[{...}]} — components are AND-joined. Calls POST " +
      "/{account_id}/combined_audiences/.",
    schema: z.object({ account_id: acc(), audience: z.record(z.any()) }),
    handler: async (a, c) =>
      c.request(
        `/${encodeURIComponent(c.resolveAccountId(a.account_id))}/combined_audiences/`,
        { method: "POST", body: a.audience as any }
      ),
  }),
  tool({
    name: "taboola_update_combined_audience",
    description:
      "WRITE. Update a combined audience. Calls POST " +
      "/{account_id}/combined_audiences/{combined_audience_id}.",
    schema: z.object({
      account_id: acc(),
      combined_audience_id: z.string(),
      audience: z.record(z.any()),
    }),
    handler: async (a, c) =>
      c.request(
        `/${encodeURIComponent(c.resolveAccountId(a.account_id))}/combined_audiences/${encodeURIComponent(
          a.combined_audience_id
        )}`,
        { method: "POST", body: a.audience as any }
      ),
  }),

  // ---- Per-campaign audience targeting ----
  tool({
    name: "taboola_get_marketplace_audience_targeting",
    description:
      "READ. Get the marketplace audience targeting on a campaign. Calls GET " +
      "/{account_id}/campaigns/{campaign_id}/targeting/audience_segments.",
    schema: z.object({ account_id: acc(), campaign_id: campaignId }),
    handler: async (a, c) =>
      c.request(
        `/${encodeURIComponent(c.resolveAccountId(a.account_id))}/campaigns/${encodeURIComponent(
          a.campaign_id
        )}/targeting/audience_segments`
      ),
  }),
  tool({
    name: "taboola_update_marketplace_audience_targeting",
    description:
      "WRITE. Update marketplace audience targeting on a campaign. Body example: " +
      "{collection:[{type:'INCLUDE',values:[segment_id,…]}]}. Calls POST " +
      "/{account_id}/campaigns/{campaign_id}/targeting/audience_segments.",
    schema: z.object({
      account_id: acc(),
      campaign_id: campaignId,
      targeting: z.record(z.any()),
    }),
    handler: async (a, c) =>
      c.request(
        `/${encodeURIComponent(c.resolveAccountId(a.account_id))}/campaigns/${encodeURIComponent(
          a.campaign_id
        )}/targeting/audience_segments`,
        { method: "POST", body: a.targeting as any }
      ),
  }),
  tool({
    name: "taboola_get_custom_audience_targeting",
    description:
      "READ. Get the custom-audience (pixel) targeting on a campaign. Calls GET " +
      "/{account_id}/campaigns/{campaign_id}/targeting/custom_audience.",
    schema: z.object({ account_id: acc(), campaign_id: campaignId }),
    handler: async (a, c) =>
      c.request(
        `/${encodeURIComponent(c.resolveAccountId(a.account_id))}/campaigns/${encodeURIComponent(
          a.campaign_id
        )}/targeting/custom_audience`
      ),
  }),
  tool({
    name: "taboola_update_custom_audience_targeting",
    description:
      "WRITE. Update the custom-audience targeting on a campaign. Calls POST " +
      "/{account_id}/campaigns/{campaign_id}/targeting/custom_audience.",
    schema: z.object({
      account_id: acc(),
      campaign_id: campaignId,
      targeting: z.record(z.any()),
    }),
    handler: async (a, c) =>
      c.request(
        `/${encodeURIComponent(c.resolveAccountId(a.account_id))}/campaigns/${encodeURIComponent(
          a.campaign_id
        )}/targeting/custom_audience`,
        { method: "POST", body: a.targeting as any }
      ),
  }),
  tool({
    name: "taboola_get_lookalike_audience_targeting",
    description:
      "READ. Get the lookalike-audience targeting on a campaign. Calls GET " +
      "/{account_id}/campaigns/{campaign_id}/targeting/lookalike_audience.",
    schema: z.object({ account_id: acc(), campaign_id: campaignId }),
    handler: async (a, c) =>
      c.request(
        `/${encodeURIComponent(c.resolveAccountId(a.account_id))}/campaigns/${encodeURIComponent(
          a.campaign_id
        )}/targeting/lookalike_audience`
      ),
  }),
  tool({
    name: "taboola_update_lookalike_audience_targeting",
    description:
      "WRITE. Update the lookalike-audience targeting on a campaign. Calls POST " +
      "/{account_id}/campaigns/{campaign_id}/targeting/lookalike_audience.",
    schema: z.object({
      account_id: acc(),
      campaign_id: campaignId,
      targeting: z.record(z.any()),
    }),
    handler: async (a, c) =>
      c.request(
        `/${encodeURIComponent(c.resolveAccountId(a.account_id))}/campaigns/${encodeURIComponent(
          a.campaign_id
        )}/targeting/lookalike_audience`,
        { method: "POST", body: a.targeting as any }
      ),
  }),
  tool({
    name: "taboola_get_my_audience_targeting",
    description:
      "READ. Get the first-party (\"My Audience\") targeting on a campaign. Calls GET " +
      "/{account_id}/campaigns/{campaign_id}/targeting/my_audience.",
    schema: z.object({ account_id: acc(), campaign_id: campaignId }),
    handler: async (a, c) =>
      c.request(
        `/${encodeURIComponent(c.resolveAccountId(a.account_id))}/campaigns/${encodeURIComponent(
          a.campaign_id
        )}/targeting/my_audience`
      ),
  }),
  tool({
    name: "taboola_update_my_audience_targeting",
    description:
      "WRITE. Update the first-party (\"My Audience\") targeting on a campaign. Calls POST " +
      "/{account_id}/campaigns/{campaign_id}/targeting/my_audience.",
    schema: z.object({
      account_id: acc(),
      campaign_id: campaignId,
      targeting: z.record(z.any()),
    }),
    handler: async (a, c) =>
      c.request(
        `/${encodeURIComponent(c.resolveAccountId(a.account_id))}/campaigns/${encodeURIComponent(
          a.campaign_id
        )}/targeting/my_audience`,
        { method: "POST", body: a.targeting as any }
      ),
  }),
];

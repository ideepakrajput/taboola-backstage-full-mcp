/**
 * Campaign tools — CRUD + lifecycle + targeting helpers.
 *
 * Naming convention:
 *   taboola_get_*    -> READ
 *   taboola_create_* -> WRITE (POST)
 *   taboola_update_* -> WRITE (POST partial body)
 *   taboola_delete_* -> WRITE (DELETE)
 *   taboola_patch_*  -> WRITE (PATCH on collection fields)
 *
 * Many endpoints expect a free-form JSON body where the shape depends on the
 * caller's intent (e.g. setting a new bid strategy). Where we can't fully
 * pin down a schema we accept `record` (an arbitrary JSON object) and let
 * the description spell out the most common fields.
 */

import { z } from "zod";
import { tool, AnyToolDefinition } from "./framework.js";

const acc = () =>
  z
    .string()
    .optional()
    .describe(
      "Alphabetic account_id. Use the network account_id to operate across all advertisers. Defaults to TABOOLA_DEFAULT_ACCOUNT_ID."
    );
const campaignId = z.string().describe("Campaign ID (numeric string).");
const obj = z
  .record(z.any())
  .describe("A JSON object representing the campaign fields. See description for common keys.");

export const campaignTools: AnyToolDefinition[] = [
  // ---- READ ----
  tool({
    name: "taboola_get_all_campaigns",
    description:
      "READ. List all campaigns under the account. If `account_id` is a network account, this " +
      "returns campaigns across the entire network. Calls GET /{account_id}/campaigns/.",
    schema: z.object({ account_id: acc() }),
    handler: async (a, c) =>
      c.request(`/${encodeURIComponent(c.resolveAccountId(a.account_id))}/campaigns/`),
  }),
  tool({
    name: "taboola_get_all_campaigns_across_network",
    description:
      "READ. Get the lightweight (base) representation of every campaign in the network. Recommended " +
      "for listing campaigns at scale because it returns fewer fields per row. Calls " +
      "GET /{account_id}/campaigns/base.",
    schema: z.object({ account_id: acc() }),
    handler: async (a, c) =>
      c.request(`/${encodeURIComponent(c.resolveAccountId(a.account_id))}/campaigns/base`),
  }),
  tool({
    name: "taboola_get_campaign",
    description:
      "READ. Get a single campaign by id, with all its targeting and bidding fields. Calls " +
      "GET /{account_id}/campaigns/{campaign_id}/.",
    schema: z.object({ account_id: acc(), campaign_id: campaignId }),
    handler: async (a, c) =>
      c.request(
        `/${encodeURIComponent(c.resolveAccountId(a.account_id))}/campaigns/${encodeURIComponent(
          a.campaign_id
        )}/`
      ),
  }),

  // ---- WRITE: create / update / duplicate / delete ----
  tool({
    name: "taboola_create_campaign",
    description:
      "WRITE. Create a new campaign. Submit a JSON object in `campaign` describing the campaign. " +
      "Common fields: name, branding_text, cpc, spending_limit, spending_limit_model " +
      "(MONTHLY|TOTAL|NONE), marketing_objective, country_targeting, platform_targeting, " +
      "bid_strategy, bid_type, pricing_model, start_date, end_date, activity_schedule, " +
      "conversion_rules, tracking_code. The minimal required set depends on bid_strategy. " +
      "Calls POST /{account_id}/campaigns/.",
    schema: z.object({ account_id: acc(), campaign: obj }),
    handler: async (a, c) =>
      c.request(
        `/${encodeURIComponent(c.resolveAccountId(a.account_id))}/campaigns/`,
        { method: "POST", body: a.campaign as any }
      ),
  }),
  tool({
    name: "taboola_update_campaign",
    description:
      "WRITE. Update an existing campaign. Pass `campaign` containing only the fields you want to " +
      "change. Use `is_active: false` to pause and `is_active: true` to resume. Calls " +
      "POST /{account_id}/campaigns/{campaign_id}/.",
    schema: z.object({ account_id: acc(), campaign_id: campaignId, campaign: obj }),
    handler: async (a, c) =>
      c.request(
        `/${encodeURIComponent(c.resolveAccountId(a.account_id))}/campaigns/${encodeURIComponent(
          a.campaign_id
        )}/`,
        { method: "POST", body: a.campaign as any }
      ),
  }),
  tool({
    name: "taboola_pause_campaign",
    description:
      "WRITE. Pause a campaign (sets is_active=false). Convenience wrapper around update_campaign. " +
      "Calls POST /{account_id}/campaigns/{campaign_id}/ with body {is_active:false}.",
    schema: z.object({ account_id: acc(), campaign_id: campaignId }),
    handler: async (a, c) =>
      c.request(
        `/${encodeURIComponent(c.resolveAccountId(a.account_id))}/campaigns/${encodeURIComponent(
          a.campaign_id
        )}/`,
        { method: "POST", body: { is_active: false } }
      ),
  }),
  tool({
    name: "taboola_activate_campaign",
    description:
      "WRITE. Resume/activate a paused campaign (sets is_active=true). Calls " +
      "POST /{account_id}/campaigns/{campaign_id}/ with body {is_active:true}.",
    schema: z.object({ account_id: acc(), campaign_id: campaignId }),
    handler: async (a, c) =>
      c.request(
        `/${encodeURIComponent(c.resolveAccountId(a.account_id))}/campaigns/${encodeURIComponent(
          a.campaign_id
        )}/`,
        { method: "POST", body: { is_active: true } }
      ),
  }),
  tool({
    name: "taboola_set_campaign_bid",
    description:
      "WRITE. Set the campaign's CPC bid (for FIXED bid_strategy) or target CPA goal (for " +
      "TARGET_CPA). Pass either `cpc` (number) or `cpa_goal` (number). Calls POST " +
      "/{account_id}/campaigns/{campaign_id}/.",
    schema: z.object({
      account_id: acc(),
      campaign_id: campaignId,
      cpc: z.number().optional().describe("New CPC value (FIXED bid_strategy)."),
      cpa_goal: z.number().optional().describe("New target CPA goal (TARGET_CPA bid_strategy)."),
    }),
    handler: async (a, c) => {
      const body: Record<string, number> = {};
      if (a.cpc !== undefined) body.cpc = a.cpc;
      if (a.cpa_goal !== undefined) body.cpa_goal = a.cpa_goal;
      if (Object.keys(body).length === 0) {
        throw new Error("Pass at least one of `cpc` or `cpa_goal`.");
      }
      return c.request(
        `/${encodeURIComponent(c.resolveAccountId(a.account_id))}/campaigns/${encodeURIComponent(
          a.campaign_id
        )}/`,
        { method: "POST", body }
      );
    },
  }),
  tool({
    name: "taboola_set_campaign_budget",
    description:
      "WRITE. Set a campaign's budget. Pass `spending_limit` (number) and/or " +
      "`spending_limit_model` (MONTHLY | TOTAL | NONE) and/or `daily_cap`. Calls POST " +
      "/{account_id}/campaigns/{campaign_id}/.",
    schema: z.object({
      account_id: acc(),
      campaign_id: campaignId,
      spending_limit: z.number().optional(),
      spending_limit_model: z
        .enum(["MONTHLY", "TOTAL", "NONE", "DAILY", "ENTIRE"])
        .optional()
        .describe("Spending-limit cadence. Common values: MONTHLY, TOTAL, NONE."),
      daily_cap: z.number().optional().describe("Daily spending cap in account currency."),
    }),
    handler: async (a, c) => {
      const body: Record<string, unknown> = {};
      if (a.spending_limit !== undefined) body.spending_limit = a.spending_limit;
      if (a.spending_limit_model) body.spending_limit_model = a.spending_limit_model;
      if (a.daily_cap !== undefined) body.daily_cap = a.daily_cap;
      if (Object.keys(body).length === 0)
        throw new Error("Pass at least one of `spending_limit`, `spending_limit_model`, `daily_cap`.");
      return c.request(
        `/${encodeURIComponent(c.resolveAccountId(a.account_id))}/campaigns/${encodeURIComponent(
          a.campaign_id
        )}/`,
        { method: "POST", body }
      );
    },
  }),
  tool({
    name: "taboola_set_campaign_dayparting",
    description:
      "WRITE. Set the campaign's activity schedule (day-parting). Pass `activity_schedule`, an " +
      "object like {mode: 'CUSTOM', rules: [{day:'MONDAY', from_hour:9, until_hour:18}, ...]}. " +
      "Calls POST /{account_id}/campaigns/{campaign_id}/.",
    schema: z.object({
      account_id: acc(),
      campaign_id: campaignId,
      activity_schedule: z.record(z.any()).describe("activity_schedule object."),
      time_zone: z.string().optional().describe("Optional IANA timezone string."),
    }),
    handler: async (a, c) => {
      const body: Record<string, unknown> = { activity_schedule: a.activity_schedule };
      if (a.time_zone) body.time_zone = a.time_zone;
      return c.request(
        `/${encodeURIComponent(c.resolveAccountId(a.account_id))}/campaigns/${encodeURIComponent(
          a.campaign_id
        )}/`,
        { method: "POST", body }
      );
    },
  }),
  tool({
    name: "taboola_set_campaign_geo_targeting",
    description:
      "WRITE. Set country / region / DMA / city targeting on a campaign. Each field is a " +
      "Targeting Restrictions object: {type:'INCLUDE'|'EXCLUDE'|'ALL', value:[...]}. Calls POST " +
      "/{account_id}/campaigns/{campaign_id}/.",
    schema: z.object({
      account_id: acc(),
      campaign_id: campaignId,
      country_targeting: z.record(z.any()).optional(),
      sub_country_targeting: z.record(z.any()).optional(),
      region_country_targeting: z.record(z.any()).optional(),
      dma_country_targeting: z.record(z.any()).optional(),
      city_targeting: z.record(z.any()).optional(),
    }),
    handler: async (a, c) => {
      const body: Record<string, unknown> = {};
      for (const k of [
        "country_targeting",
        "sub_country_targeting",
        "region_country_targeting",
        "dma_country_targeting",
        "city_targeting",
      ] as const) {
        if (a[k]) body[k] = a[k];
      }
      if (Object.keys(body).length === 0)
        throw new Error("Provide at least one targeting field.");
      return c.request(
        `/${encodeURIComponent(c.resolveAccountId(a.account_id))}/campaigns/${encodeURIComponent(
          a.campaign_id
        )}/`,
        { method: "POST", body }
      );
    },
  }),
  tool({
    name: "taboola_set_campaign_device_targeting",
    description:
      "WRITE. Set platform / OS / browser / connection-type targeting on a campaign. Each is a " +
      "Targeting Restrictions object. Calls POST /{account_id}/campaigns/{campaign_id}/.",
    schema: z.object({
      account_id: acc(),
      campaign_id: campaignId,
      platform_targeting: z.record(z.any()).optional(),
      os_targeting: z.record(z.any()).optional(),
      browser_targeting: z.record(z.any()).optional(),
      connection_type_targeting: z.record(z.any()).optional(),
    }),
    handler: async (a, c) => {
      const body: Record<string, unknown> = {};
      for (const k of [
        "platform_targeting",
        "os_targeting",
        "browser_targeting",
        "connection_type_targeting",
      ] as const) {
        if (a[k]) body[k] = a[k];
      }
      if (Object.keys(body).length === 0)
        throw new Error("Provide at least one targeting field.");
      return c.request(
        `/${encodeURIComponent(c.resolveAccountId(a.account_id))}/campaigns/${encodeURIComponent(
          a.campaign_id
        )}/`,
        { method: "POST", body }
      );
    },
  }),
  tool({
    name: "taboola_delete_campaign",
    description:
      "WRITE. Delete a campaign (sets status=TERMINATED — non-reversible). Calls " +
      "DELETE /{account_id}/campaigns/{campaign_id}/.",
    schema: z.object({ account_id: acc(), campaign_id: campaignId }),
    handler: async (a, c) =>
      c.request(
        `/${encodeURIComponent(c.resolveAccountId(a.account_id))}/campaigns/${encodeURIComponent(
          a.campaign_id
        )}/`,
        { method: "DELETE" }
      ),
  }),
  tool({
    name: "taboola_duplicate_campaign",
    description:
      "WRITE. Duplicate an existing campaign. Optional `duplicate_settings` lets you control which " +
      "sub-resources (creatives, audiences, etc.) are copied. Calls " +
      "POST /{account_id}/campaigns/{campaign_id}/duplicate.",
    schema: z.object({
      account_id: acc(),
      campaign_id: campaignId,
      duplicate_settings: z.record(z.any()).optional(),
    }),
    handler: async (a, c) =>
      c.request(
        `/${encodeURIComponent(c.resolveAccountId(a.account_id))}/campaigns/${encodeURIComponent(
          a.campaign_id
        )}/duplicate`,
        { method: "POST", body: (a.duplicate_settings ?? {}) as any }
      ),
  }),
  tool({
    name: "taboola_bulk_update_campaigns",
    description:
      "WRITE. Update up to 200 campaigns in one call. Pass `campaigns_to_update`, an array of " +
      "{id, ...fields}. Atomic: a failure on one item rejects the whole batch. Calls " +
      "POST /{account_id}/campaigns/bulk.",
    schema: z.object({
      account_id: acc(),
      campaigns_to_update: z
        .array(z.record(z.any()))
        .describe("Array of campaign update objects, each with an `id`. Max 200."),
    }),
    handler: async (a, c) =>
      c.request(
        `/${encodeURIComponent(c.resolveAccountId(a.account_id))}/campaigns/bulk`,
        { method: "POST", body: { campaigns_to_update: a.campaigns_to_update } as any }
      ),
  }),
  tool({
    name: "taboola_patch_campaign_collection",
    description:
      "WRITE. PATCH a list-valued campaign field without resubmitting the whole list. Common targets: " +
      "`publisher_targeting`, `publisher_bid_modifier`, `publisher_bid_strategy_modifiers`. The body " +
      "should be {<field>: {patch_operation: 'ADD'|'REMOVE'|'REPLACE', values: [...]}}. Calls " +
      "PATCH /{account_id}/campaigns/{campaign_id}/.",
    schema: z.object({
      account_id: acc(),
      campaign_id: campaignId,
      patch_body: z
        .record(z.any())
        .describe(
          "Patch body, e.g. {publisher_targeting:{patch_operation:'ADD',values:['site_1','site_2']}}."
        ),
    }),
    handler: async (a, c) =>
      c.request(
        `/${encodeURIComponent(c.resolveAccountId(a.account_id))}/campaigns/${encodeURIComponent(
          a.campaign_id
        )}/`,
        { method: "PATCH", body: a.patch_body as any }
      ),
  }),
  tool({
    name: "taboola_campaign_reach_estimator",
    description:
      "READ-ish (POST). Estimate the campaign reach (impressions, clicks) for a proposed " +
      "campaign configuration without creating one. Body mirrors a campaign object (targeting, " +
      "bid). Calls POST /{account_id}/campaigns/reach-estimator.",
    schema: z.object({
      account_id: acc(),
      campaign: z.record(z.any()).describe("Campaign-like object to estimate against."),
    }),
    handler: async (a, c) =>
      c.request(
        `/${encodeURIComponent(c.resolveAccountId(a.account_id))}/campaigns/reach-estimator`,
        { method: "POST", body: a.campaign as any }
      ),
  }),

  // ---- Postal / Contextual targeting (campaign-level) ----
  tool({
    name: "taboola_get_postal_code_targeting",
    description:
      "READ. Get the postal-code targeting for a campaign. Returns {type:'INCLUDE'|'EXCLUDE', " +
      "collection:[...]}. Calls GET /{account_id}/campaigns/{campaign_id}/targeting/postal_code.",
    schema: z.object({ account_id: acc(), campaign_id: campaignId }),
    handler: async (a, c) =>
      c.request(
        `/${encodeURIComponent(c.resolveAccountId(a.account_id))}/campaigns/${encodeURIComponent(
          a.campaign_id
        )}/targeting/postal_code`
      ),
  }),
  tool({
    name: "taboola_update_postal_code_targeting",
    description:
      "WRITE. Replace the postal-code targeting on a campaign. Body example: " +
      "{country:'US', type:'INCLUDE', collection:['10001','90210']}. Calls POST " +
      "/{account_id}/campaigns/{campaign_id}/targeting/postal_code.",
    schema: z.object({
      account_id: acc(),
      campaign_id: campaignId,
      targeting: z.record(z.any()).describe("Postal-code targeting body."),
    }),
    handler: async (a, c) =>
      c.request(
        `/${encodeURIComponent(c.resolveAccountId(a.account_id))}/campaigns/${encodeURIComponent(
          a.campaign_id
        )}/targeting/postal_code`,
        { method: "POST", body: a.targeting as any }
      ),
  }),
  tool({
    name: "taboola_get_contextual_targeting",
    description:
      "READ. Get the contextual-segment targeting on a campaign. Calls " +
      "GET /{account_id}/campaigns/{campaign_id}/targeting/contextual-segments.",
    schema: z.object({ account_id: acc(), campaign_id: campaignId }),
    handler: async (a, c) =>
      c.request(
        `/${encodeURIComponent(c.resolveAccountId(a.account_id))}/campaigns/${encodeURIComponent(
          a.campaign_id
        )}/targeting/contextual-segments`
      ),
  }),
  tool({
    name: "taboola_update_contextual_targeting",
    description:
      "WRITE. Update the contextual-segment targeting on a campaign. Body example: " +
      "{collection:[{type:'INCLUDE',values:[segment_id,…]}]}. Calls POST " +
      "/{account_id}/campaigns/{campaign_id}/targeting/contextual-segments.",
    schema: z.object({
      account_id: acc(),
      campaign_id: campaignId,
      targeting: z.record(z.any()).describe("Contextual targeting body."),
    }),
    handler: async (a, c) =>
      c.request(
        `/${encodeURIComponent(c.resolveAccountId(a.account_id))}/campaigns/${encodeURIComponent(
          a.campaign_id
        )}/targeting/contextual-segments`,
        { method: "POST", body: a.targeting as any }
      ),
  }),
];

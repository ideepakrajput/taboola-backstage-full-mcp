/**
 * Brand Video Campaigns ("video-campaigns" — distinct from "performance-video"
 * motion ads on regular campaigns). These require a special Taboola account.
 *
 * Path conventions:
 *   - Management endpoints live under `/{account_id}/video-campaigns/managed/...`
 *     (note: `base` listing uses `/video-campaigns/base`, NOT `/managed/base`).
 *   - Creative endpoints use `/{account_id}/video-campaigns/{campaign_id}/creative/...`
 *     (under the general path, not `/managed/`).
 */

import { z } from "zod";
import { tool, AnyToolDefinition } from "./framework.js";

const acc = () =>
  z
    .string()
    .optional()
    .describe(
      "Alphabetic account_id (must be a brand-video-enabled account). Defaults to TABOOLA_DEFAULT_ACCOUNT_ID."
    );
const videoCampaignId = z.string().describe("Video campaign ID (numeric string).");
const creativeId = z.string().describe("Video creative ID (numeric string).");

export const videoTools: AnyToolDefinition[] = [
  // ---- Management ----
  tool({
    name: "taboola_get_all_video_campaigns",
    description:
      "READ. List all brand-video campaigns for the account (basic fields only — use " +
      "taboola_get_video_campaign for the full record). Pass a network account_id to list across " +
      "the network. Supports paging via the underlying base endpoint. Calls GET " +
      "/{account_id}/video-campaigns/base.",
    schema: z.object({
      account_id: acc(),
      query: z
        .record(z.union([z.string(), z.number(), z.boolean()]))
        .optional()
        .describe("Optional query params (filters, paging)."),
    }),
    handler: async (a, c) =>
      c.request(
        `/${encodeURIComponent(c.resolveAccountId(a.account_id))}/video-campaigns/base`,
        { query: a.query }
      ),
  }),
  tool({
    name: "taboola_get_video_campaign",
    description:
      "READ. Get a single brand-video campaign with full details. Calls GET " +
      "/{account_id}/video-campaigns/managed/{campaign_id}.",
    schema: z.object({ account_id: acc(), campaign_id: videoCampaignId }),
    handler: async (a, c) =>
      c.request(
        `/${encodeURIComponent(c.resolveAccountId(a.account_id))}/video-campaigns/managed/${encodeURIComponent(
          a.campaign_id
        )}`
      ),
  }),
  tool({
    name: "taboola_create_video_campaign",
    description:
      "WRITE. Create a brand-video campaign. Required body fields: campaign_name, start_date, " +
      "business_model ('CPM'|'VCPM'|'CPCV'), rate, budget, targeting. Optional: end_date, active, " +
      "pacing ('BALANCED'|'ACCELERATED'), daily_cap, ad_adjacency, activity_schedule. Calls POST " +
      "/{account_id}/video-campaigns/managed.",
    schema: z.object({ account_id: acc(), campaign: z.record(z.any()) }),
    handler: async (a, c) =>
      c.request(
        `/${encodeURIComponent(c.resolveAccountId(a.account_id))}/video-campaigns/managed`,
        { method: "POST", body: a.campaign as any }
      ),
  }),
  tool({
    name: "taboola_update_video_campaign",
    description:
      "WRITE. Update a brand-video campaign. Pass only the fields to change. Use {active:false} " +
      "to pause and {active:true} to resume. Calls POST " +
      "/{account_id}/video-campaigns/managed/{campaign_id}.",
    schema: z.object({
      account_id: acc(),
      campaign_id: videoCampaignId,
      campaign: z.record(z.any()),
    }),
    handler: async (a, c) =>
      c.request(
        `/${encodeURIComponent(c.resolveAccountId(a.account_id))}/video-campaigns/managed/${encodeURIComponent(
          a.campaign_id
        )}`,
        { method: "POST", body: a.campaign as any }
      ),
  }),
  tool({
    name: "taboola_pause_video_campaign",
    description:
      "WRITE. Pause a brand-video campaign (sets active=false). Convenience wrapper. Calls POST " +
      "/{account_id}/video-campaigns/managed/{campaign_id}.",
    schema: z.object({ account_id: acc(), campaign_id: videoCampaignId }),
    handler: async (a, c) =>
      c.request(
        `/${encodeURIComponent(c.resolveAccountId(a.account_id))}/video-campaigns/managed/${encodeURIComponent(
          a.campaign_id
        )}`,
        { method: "POST", body: { active: false } as any }
      ),
  }),
  tool({
    name: "taboola_activate_video_campaign",
    description:
      "WRITE. Resume a brand-video campaign (sets active=true). Calls POST " +
      "/{account_id}/video-campaigns/managed/{campaign_id}.",
    schema: z.object({ account_id: acc(), campaign_id: videoCampaignId }),
    handler: async (a, c) =>
      c.request(
        `/${encodeURIComponent(c.resolveAccountId(a.account_id))}/video-campaigns/managed/${encodeURIComponent(
          a.campaign_id
        )}`,
        { method: "POST", body: { active: true } as any }
      ),
  }),
  tool({
    name: "taboola_duplicate_video_campaign",
    description:
      "WRITE. Duplicate a brand-video campaign. The new copy gets ' - Copy' appended to its name. " +
      "Calls POST /{account_id}/video-campaigns/managed/{campaign_id}/duplicate.",
    schema: z.object({ account_id: acc(), campaign_id: videoCampaignId }),
    handler: async (a, c) =>
      c.request(
        `/${encodeURIComponent(c.resolveAccountId(a.account_id))}/video-campaigns/managed/${encodeURIComponent(
          a.campaign_id
        )}/duplicate`,
        { method: "POST", body: {} as any }
      ),
  }),
  tool({
    name: "taboola_delete_video_campaign",
    description:
      "WRITE. Permanently delete a brand-video campaign. IRREVERSIBLE. Calls DELETE " +
      "/{account_id}/video-campaigns/managed/{campaign_id}.",
    schema: z.object({ account_id: acc(), campaign_id: videoCampaignId }),
    handler: async (a, c) =>
      c.request(
        `/${encodeURIComponent(c.resolveAccountId(a.account_id))}/video-campaigns/managed/${encodeURIComponent(
          a.campaign_id
        )}`,
        { method: "DELETE" }
      ),
  }),

  // ---- Creatives (under the general video-campaigns path) ----
  tool({
    name: "taboola_get_all_video_campaign_creatives",
    description:
      "READ. List all video creatives on a brand-video campaign. Calls GET " +
      "/{account_id}/video-campaigns/{campaign_id}/creative.",
    schema: z.object({ account_id: acc(), campaign_id: videoCampaignId }),
    handler: async (a, c) =>
      c.request(
        `/${encodeURIComponent(c.resolveAccountId(a.account_id))}/video-campaigns/${encodeURIComponent(
          a.campaign_id
        )}/creative`
      ),
  }),
  tool({
    name: "taboola_get_video_campaign_creative",
    description:
      "READ. Get a single video creative with its metadata, media source, and tracking pixels. " +
      "Calls GET /{account_id}/video-campaigns/{campaign_id}/creative/{creative_id}.",
    schema: z.object({
      account_id: acc(),
      campaign_id: videoCampaignId,
      creative_id: creativeId,
    }),
    handler: async (a, c) =>
      c.request(
        `/${encodeURIComponent(c.resolveAccountId(a.account_id))}/video-campaigns/${encodeURIComponent(
          a.campaign_id
        )}/creative/${encodeURIComponent(a.creative_id)}`
      ),
  }),
  tool({
    name: "taboola_get_video_creative_assets",
    description:
      "READ. Get the video assets and upload processing status for a creative (video_url, logo, " +
      "subtitles, video_upload_items). Calls GET " +
      "/{account_id}/video-campaigns/{campaign_id}/creative/{creative_id}/assets.",
    schema: z.object({
      account_id: acc(),
      campaign_id: videoCampaignId,
      creative_id: creativeId,
    }),
    handler: async (a, c) =>
      c.request(
        `/${encodeURIComponent(c.resolveAccountId(a.account_id))}/video-campaigns/${encodeURIComponent(
          a.campaign_id
        )}/creative/${encodeURIComponent(a.creative_id)}/assets`
      ),
  }),
  tool({
    name: "taboola_update_video_campaign_creative",
    description:
      "WRITE. Update a video creative — including pausing/resuming via {is_active:false|true}. " +
      "Uses PUT (the documented verb for this endpoint). Calls PUT " +
      "/{account_id}/video-campaigns/{campaign_id}/creative/{creative_id}.",
    schema: z.object({
      account_id: acc(),
      campaign_id: videoCampaignId,
      creative_id: creativeId,
      creative: z.record(z.any()),
    }),
    handler: async (a, c) =>
      c.request(
        `/${encodeURIComponent(c.resolveAccountId(a.account_id))}/video-campaigns/${encodeURIComponent(
          a.campaign_id
        )}/creative/${encodeURIComponent(a.creative_id)}`,
        { method: "PUT", body: a.creative as any }
      ),
  }),
];

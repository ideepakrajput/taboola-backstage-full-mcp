/**
 * Reporting tools.
 *
 * All four reports share the same query-string idiom: `start_date`, `end_date`,
 * and optional filters such as `campaign`, `platform`, `country`, `site`,
 * `partner_name`, plus `include_multi_conversions`. `platform`, `country`,
 * `site`, and `partner_name` are mutually exclusive — applying more than one
 * causes HTTP 400.
 *
 * `dimension` is a path param. The exact list of valid dimensions depends on
 * the report and is documented in Taboola's "Dimensions Cheat Sheet".
 */

import { z } from "zod";
import { tool, AnyToolDefinition } from "./framework.js";

const acc = () =>
  z
    .string()
    .optional()
    .describe("Alphabetic account_id. Defaults to TABOOLA_DEFAULT_ACCOUNT_ID if omitted.");

const reportQuery = z.object({
  start_date: z.string().describe("yyyy-mm-dd start date (required for non-realtime reports)."),
  end_date: z.string().describe("yyyy-mm-dd end date."),
  campaign: z.string().optional().describe("Filter by campaign_id (numeric string)."),
  platform: z
    .enum(["DESK", "PHON", "TBLT"])
    .optional()
    .describe("Filter by platform. Mutually exclusive with country, site, partner_name."),
  country: z
    .string()
    .optional()
    .describe("2-letter ISO country code. Mutually exclusive with platform, site, partner_name."),
  site: z
    .string()
    .optional()
    .describe("Publisher site name. Mutually exclusive with platform, country, partner_name."),
  partner_name: z
    .string()
    .optional()
    .describe("Data-partner name (user_segment_breakdown only)."),
  include_multi_conversions: z
    .boolean()
    .optional()
    .describe("If true, include Custom Conversion Columns."),
  currency: z.string().optional().describe("Currency code, e.g. USD."),
});

const dimension = z
  .string()
  .describe(
    "Report dimension / view. Examples: 'campaign', 'day', 'week', 'month', 'site_breakdown', " +
      "'country_breakdown', 'region_breakdown', 'dma_breakdown', 'city_breakdown', " +
      "'platform_breakdown', 'os_family_breakdown', 'os_version_breakdown', 'browser_breakdown', " +
      "'partner_breakdown', 'day_of_week_breakdown', 'hour_of_day_breakdown', 'language_breakdown', " +
      "'audience_breakdown', 'placement_breakdown', 'item_breakdown' (for top-campaign-content), " +
      "'by_campaign'|'by_hour'|'by_smallest_time_bucket' (realtime)."
  );

export const reportTools: AnyToolDefinition[] = [
  tool({
    name: "taboola_get_campaign_summary_report",
    description:
      "READ. Run the Campaign Summary Report — the main performance report with one row per " +
      "campaign/dimension cell. Provide a `dimension` (e.g. 'campaign', 'day', 'site_breakdown'). " +
      "Filters platform / country / site / partner_name are mutually exclusive (HTTP 400 otherwise). " +
      "Calls GET /{account_id}/reports/campaign-summary/dimensions/{dimension}.",
    schema: z.object({
      account_id: acc(),
      dimension,
      ...reportQuery.shape,
    }),
    handler: async (a, c) => {
      const { account_id, dimension: dim, ...q } = a;
      return c.request(
        `/${encodeURIComponent(c.resolveAccountId(account_id))}/reports/campaign-summary/dimensions/${encodeURIComponent(
          dim
        )}`,
        { query: q as Record<string, string | number | boolean | undefined> }
      );
    },
  }),
  tool({
    name: "taboola_get_top_campaign_content_report",
    description:
      "READ. Run the Top Campaign Content (per-item performance) report. The only useful dimension " +
      "is typically 'item_breakdown'. Calls GET " +
      "/{account_id}/reports/top-campaign-content/dimensions/{dimension}.",
    schema: z.object({
      account_id: acc(),
      dimension,
      ...reportQuery.shape,
    }),
    handler: async (a, c) => {
      const { account_id, dimension: dim, ...q } = a;
      return c.request(
        `/${encodeURIComponent(c.resolveAccountId(account_id))}/reports/top-campaign-content/dimensions/${encodeURIComponent(
          dim
        )}`,
        { query: q as Record<string, string | number | boolean | undefined> }
      );
    },
  }),
  tool({
    name: "taboola_get_realtime_campaign_summary_report",
    description:
      "READ. Real-time Campaign Summary report — same shape as the regular Campaign Summary " +
      "Report but reflecting near-real-time data. Rate-limited to 10 requests / minute. " +
      "Dimensions: 'by_campaign', 'by_hour', 'by_smallest_time_bucket' (5-min). Calls " +
      "GET /{account_id}/reports/realtime-campaign-summary/dimensions/{dimension}.",
    schema: z.object({
      account_id: acc(),
      dimension,
      ...reportQuery.shape,
    }),
    handler: async (a, c) => {
      const { account_id, dimension: dim, ...q } = a;
      return c.request(
        `/${encodeURIComponent(c.resolveAccountId(account_id))}/reports/realtime-campaign-summary/dimensions/${encodeURIComponent(
          dim
        )}`,
        { query: q as Record<string, string | number | boolean | undefined> }
      );
    },
  }),
  tool({
    name: "taboola_get_campaign_history_report",
    description:
      "READ. Audit-log report of changes made to campaigns and related entities (items, " +
      "creatives, targeting). Dimensions: `by_campaign` (per-campaign event log; requires " +
      "campaign_param), `by_account` (per-network event log; optional campaigns_group_id), " +
      "`by_day_count` (counts aggregated by day). Mandatory filters: start_date, end_date. " +
      "Optional: activity_code, performer, page, page_size, sort. Use " +
      "taboola_get_activity_codes to discover valid activity_code values. Calls GET " +
      "/{account_id}/reports/campaign-history/dimensions/{dimension}.",
    schema: z.object({
      account_id: acc(),
      dimension: z
        .enum(["by_campaign", "by_account", "by_day_count"])
        .describe("History-report dimension."),
      start_date: z.string().describe("yyyy-MM-dd."),
      end_date: z.string().describe("yyyy-MM-dd."),
      campaign_param: z.string().optional().describe("Required when dimension=by_campaign."),
      activity_code: z.string().optional(),
      performer: z.string().optional().describe("Case-insensitive partial match on the user/performer."),
      campaigns_group_id: z
        .string()
        .optional()
        .describe("Campaign-group id (by_account only). Use '-1' for all."),
      page: z.number().optional(),
      page_size: z.number().optional(),
      sort: z.string().optional().describe("Sort column and direction, e.g. 'activity_date:desc'."),
    }),
    handler: async (a, c) => {
      const { account_id, dimension: dim, ...q } = a;
      return c.request(
        `/${encodeURIComponent(c.resolveAccountId(account_id))}/reports/campaign-history/dimensions/${encodeURIComponent(
          dim
        )}`,
        { query: q as Record<string, string | number | boolean | undefined> }
      );
    },
  }),
  tool({
    name: "taboola_get_video_campaign_summary_report",
    description:
      "READ. Run the Video Campaign Summary Report for brand-video campaigns. Common dimensions: " +
      "'creative_breakdown', 'day', 'week', 'month'. Mandatory: start_date, end_date. Supports " +
      "sort (e.g. 'spent,DESC'), page, page_size. The account must be a brand-video account. " +
      "Calls GET /{account_id}/reports/video-campaign-summary/dimensions/{dimension}.",
    schema: z.object({
      account_id: acc(),
      dimension: z.string().describe("e.g. 'creative_breakdown', 'day', 'week', 'month'."),
      start_date: z.string(),
      end_date: z.string(),
      sort: z.string().optional().describe("e.g. 'spent,DESC'."),
      page: z.number().optional(),
      page_size: z.number().optional(),
    }),
    handler: async (a, c) => {
      const { account_id, dimension: dim, ...q } = a;
      return c.request(
        `/${encodeURIComponent(c.resolveAccountId(account_id))}/reports/video-campaign-summary/dimensions/${encodeURIComponent(
          dim
        )}`,
        { query: q as Record<string, string | number | boolean | undefined> }
      );
    },
  }),
  tool({
    name: "taboola_get_bidder_revenue_report",
    description:
      "READ. Header Bidding bidder-revenue report. IMPORTANT: this requires a Header Bidding " +
      "account_id and Header-Bidding-specific credentials — not your Native account credentials. " +
      "Dimensions: 'day', 'week', 'month', 'page_type_placement_breakdown', 'tag_id_breakdown', " +
      "'site_domain_breakdown', 'size_breakdown', 'country_breakdown', 'platform_breakdown', " +
      "'supply_breakdown'. Filters: composed_placement_page_type, tag_id, site, size, supply_type, " +
      "browser, country, platform, language (some not supported on certain dimensions). Calls GET " +
      "/{header_bidding_account_id}/reports/bidder-revenue/dimensions/{dimension}.",
    schema: z.object({
      account_id: acc(),
      dimension: z.string().describe("e.g. 'day', 'site_domain_breakdown', 'country_breakdown'."),
      start_date: z.string().describe("yyyy-MM-dd."),
      end_date: z.string().describe("yyyy-MM-dd."),
      composed_placement_page_type: z.string().optional(),
      tag_id: z.string().optional().describe("Comma-separated, URL-encoded tag IDs."),
      site: z.string().optional().describe("Comma-separated site domains."),
      size: z.string().optional().describe("Comma-separated WxH sizes."),
      supply_type: z.string().optional().describe("Comma-separated: Native, Display, Video."),
      browser: z.string().optional(),
      country: z.string().optional().describe("Comma-separated 2-letter ISO codes."),
      platform: z.string().optional().describe("Comma-separated: DESK, PHON, TBLT, TV, NA, etc."),
      language: z.string().optional().describe("Single 2-letter language code."),
    }),
    handler: async (a, c) => {
      const { account_id, dimension: dim, ...q } = a;
      return c.request(
        `/${encodeURIComponent(c.resolveAccountId(account_id))}/reports/bidder-revenue/dimensions/${encodeURIComponent(
          dim
        )}`,
        { query: q as Record<string, string | number | boolean | undefined> }
      );
    },
  }),
  tool({
    name: "taboola_get_activity_codes",
    description:
      "READ. Companion to the Campaign History Report — fetches the canonical list of activity " +
      "codes you can pass as `activity_code` when filtering history events. Each result has " +
      "{name, value} (name=code, value=human description). Calls GET " +
      "/resources/history_log_properties/activity-codes (no account_id in the path).",
    schema: z.object({}).strict(),
    handler: async (_a, c) =>
      c.request("/resources/history_log_properties/activity-codes"),
  }),
  tool({
    name: "taboola_get_realtime_ads_report",
    description:
      "READ. Real-time top-campaign-content (per-ad/item) report. Rate-limited to 10 requests / " +
      "minute. Calls GET " +
      "/{account_id}/reports/realtime-top-campaign-content/dimensions/{dimension}.",
    schema: z.object({
      account_id: acc(),
      dimension,
      ...reportQuery.shape,
    }),
    handler: async (a, c) => {
      const { account_id, dimension: dim, ...q } = a;
      return c.request(
        `/${encodeURIComponent(c.resolveAccountId(account_id))}/reports/realtime-top-campaign-content/dimensions/${encodeURIComponent(
          dim
        )}`,
        { query: q as Record<string, string | number | boolean | undefined> }
      );
    },
  }),
];

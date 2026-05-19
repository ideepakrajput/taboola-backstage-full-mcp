/**
 * Dictionary / Resource tools — all READ.
 *
 * These return enumerations the API expects elsewhere: countries, regions,
 * DMAs, cities, postal codes, platforms, OSes, browsers, languages, etc.
 * Most are account-scoped (under `/{account_id}/resources/...`) but the
 * generic `/resources/...` and `/dictionary/...` paths are also used.
 */

import { z } from "zod";
import { tool, AnyToolDefinition } from "./framework.js";

const acc = () =>
  z
    .string()
    .optional()
    .describe("Alphabetic account_id. Defaults to TABOOLA_DEFAULT_ACCOUNT_ID if omitted.");

export const dictionaryTools: AnyToolDefinition[] = [
  tool({
    name: "taboola_get_dictionaries",
    description:
      "READ. List the available top-level dictionaries the Backstage API exposes (e.g. countries, " +
      "platforms, languages, campaigns_properties). Useful for discovering which resource keys " +
      "are valid. Calls GET /{account_id}/resources.",
    schema: z.object({ account_id: acc() }),
    handler: async (a, c) =>
      c.request(`/${encodeURIComponent(c.resolveAccountId(a.account_id))}/resources`),
  }),
  tool({
    name: "taboola_get_campaign_enums",
    description:
      "READ. Get the enums (allowed values) for top-level campaign properties (e.g. pricing_model, " +
      "bid_type, marketing_objective). Calls GET /{account_id}/resources/campaigns_properties.",
    schema: z.object({ account_id: acc() }),
    handler: async (a, c) =>
      c.request(
        `/${encodeURIComponent(c.resolveAccountId(a.account_id))}/resources/campaigns_properties`
      ),
  }),
  tool({
    name: "taboola_get_item_enums",
    description:
      "READ. Get the enums for campaign-item (ad/creative) properties (e.g. cta, status). Calls " +
      "GET /{account_id}/resources/campaigns_properties/items_properties.",
    schema: z.object({ account_id: acc() }),
    handler: async (a, c) =>
      c.request(
        `/${encodeURIComponent(c.resolveAccountId(a.account_id))}/resources/campaigns_properties/items_properties`
      ),
  }),
  tool({
    name: "taboola_get_item_cta_values",
    description:
      "READ. List the supported CTA strings for campaign items (e.g. LEARN_MORE, READ_MORE, " +
      "SIGN_UP). Calls GET /{account_id}/resources/campaigns_properties/items_properties/cta.",
    schema: z.object({ account_id: acc() }),
    handler: async (a, c) =>
      c.request(
        `/${encodeURIComponent(c.resolveAccountId(a.account_id))}/resources/campaigns_properties/items_properties/cta`
      ),
  }),
  tool({
    name: "taboola_get_item_status_values",
    description:
      "READ. List the possible item status values (RUNNING, PENDING, REJECTED, …). Calls " +
      "GET /{account_id}/resources/campaigns_properties/items_properties/status.",
    schema: z.object({ account_id: acc() }),
    handler: async (a, c) =>
      c.request(
        `/${encodeURIComponent(c.resolveAccountId(a.account_id))}/resources/campaigns_properties/items_properties/status`
      ),
  }),
  tool({
    name: "taboola_get_campaign_category_values",
    description:
      "READ. List the allowed values for campaign `category`. Calls " +
      "GET /{account_id}/resources/campaigns_properties/category.",
    schema: z.object({ account_id: acc() }),
    handler: async (a, c) =>
      c.request(
        `/${encodeURIComponent(c.resolveAccountId(a.account_id))}/resources/campaigns_properties/category`
      ),
  }),
  tool({
    name: "taboola_get_min_cpc_values",
    description:
      "READ. Get the minimum CPC value per platform/country. Useful before creating or updating a " +
      "campaign CPC. Calls GET /{account_id}/resources/campaigns_properties/min_cpc.",
    schema: z.object({ account_id: acc() }),
    handler: async (a, c) =>
      c.request(
        `/${encodeURIComponent(c.resolveAccountId(a.account_id))}/resources/campaigns_properties/min_cpc`
      ),
  }),
  tool({
    name: "taboola_get_countries",
    description:
      "READ. List all countries supported for targeting (ISO-3166 codes and display names). Calls " +
      "GET /{account_id}/resources/countries.",
    schema: z.object({ account_id: acc() }),
    handler: async (a, c) =>
      c.request(
        `/${encodeURIComponent(c.resolveAccountId(a.account_id))}/resources/countries`
      ),
  }),
  tool({
    name: "taboola_get_regions_in_country",
    description:
      "READ. List the regions/states for a given country. Calls " +
      "GET /{account_id}/resources/countries/{country}/regions.",
    schema: z.object({
      account_id: acc(),
      country: z.string().describe("2-letter ISO country code, e.g. 'US' or 'GB'."),
    }),
    handler: async (a, c) =>
      c.request(
        `/${encodeURIComponent(c.resolveAccountId(a.account_id))}/resources/countries/${encodeURIComponent(
          a.country
        )}/regions`
      ),
  }),
  tool({
    name: "taboola_get_us_dmas",
    description:
      "READ. List the US DMA (Designated Market Areas). Calls " +
      "GET /{account_id}/resources/countries/US/dma.",
    schema: z.object({ account_id: acc() }),
    handler: async (a, c) =>
      c.request(
        `/${encodeURIComponent(c.resolveAccountId(a.account_id))}/resources/countries/US/dma`
      ),
  }),
  tool({
    name: "taboola_get_cities_in_country",
    description:
      "READ. List the cities supported for targeting in a given country. Calls " +
      "GET /{account_id}/resources/countries/{country}/cities.",
    schema: z.object({
      account_id: acc(),
      country: z.string().describe("2-letter ISO country code."),
    }),
    handler: async (a, c) =>
      c.request(
        `/${encodeURIComponent(c.resolveAccountId(a.account_id))}/resources/countries/${encodeURIComponent(
          a.country
        )}/cities`
      ),
  }),
  tool({
    name: "taboola_get_postal_codes_for_country",
    description:
      "READ. List postal codes supported for targeting in a given country. Calls " +
      "GET /{account_id}/resources/countries/{country}/postal.",
    schema: z.object({
      account_id: acc(),
      country: z.string().describe("2-letter ISO country code."),
    }),
    handler: async (a, c) =>
      c.request(
        `/${encodeURIComponent(c.resolveAccountId(a.account_id))}/resources/countries/${encodeURIComponent(
          a.country
        )}/postal`
      ),
  }),
  tool({
    name: "taboola_get_platforms",
    description:
      "READ. List platforms available for platform_targeting (DESK, PHON, TBLT). Calls " +
      "GET /{account_id}/resources/platforms.",
    schema: z.object({ account_id: acc() }),
    handler: async (a, c) =>
      c.request(
        `/${encodeURIComponent(c.resolveAccountId(a.account_id))}/resources/platforms`
      ),
  }),
  tool({
    name: "taboola_get_operating_systems",
    description:
      "READ. List operating systems available for os_targeting. Calls " +
      "GET /{account_id}/resources/operating_systems.",
    schema: z.object({ account_id: acc() }),
    handler: async (a, c) =>
      c.request(
        `/${encodeURIComponent(c.resolveAccountId(a.account_id))}/resources/operating_systems`
      ),
  }),
  tool({
    name: "taboola_get_ios_versions",
    description:
      "READ. List supported iOS versions. Calls " +
      "GET /{account_id}/resources/operating_systems/ios_versions.",
    schema: z.object({ account_id: acc() }),
    handler: async (a, c) =>
      c.request(
        `/${encodeURIComponent(c.resolveAccountId(a.account_id))}/resources/operating_systems/ios_versions`
      ),
  }),
  tool({
    name: "taboola_get_android_versions",
    description:
      "READ. List supported Android versions. Calls " +
      "GET /{account_id}/resources/operating_systems/android_versions.",
    schema: z.object({ account_id: acc() }),
    handler: async (a, c) =>
      c.request(
        `/${encodeURIComponent(c.resolveAccountId(a.account_id))}/resources/operating_systems/android_versions`
      ),
  }),
  tool({
    name: "taboola_get_browsers",
    description:
      "READ. List browsers available for browser_targeting. Calls " +
      "GET /{account_id}/resources/browsers.",
    schema: z.object({ account_id: acc() }),
    handler: async (a, c) =>
      c.request(
        `/${encodeURIComponent(c.resolveAccountId(a.account_id))}/resources/browsers`
      ),
  }),
  tool({
    name: "taboola_get_languages",
    description:
      "READ. List the languages supported for language_targeting. Calls " +
      "GET /{account_id}/resources/languages.",
    schema: z.object({ account_id: acc() }),
    handler: async (a, c) =>
      c.request(
        `/${encodeURIComponent(c.resolveAccountId(a.account_id))}/resources/languages`
      ),
  }),
  tool({
    name: "taboola_get_days_of_week",
    description:
      "READ. List the day-of-week tokens used by activity_schedule. Calls " +
      "GET /{account_id}/resources/days_of_week.",
    schema: z.object({ account_id: acc() }),
    handler: async (a, c) =>
      c.request(
        `/${encodeURIComponent(c.resolveAccountId(a.account_id))}/resources/days_of_week`
      ),
  }),
  tool({
    name: "taboola_get_image_library_languages",
    description:
      "READ. List the languages supported by the Taboola image-library (Getty) search. Calls " +
      "GET /{account_id}/resources/image_library/languages.",
    schema: z.object({ account_id: acc() }),
    handler: async (a, c) =>
      c.request(
        `/${encodeURIComponent(c.resolveAccountId(a.account_id))}/resources/image_library/languages`
      ),
  }),
  tool({
    name: "taboola_get_marketplace_audiences",
    description:
      "READ. Get all marketplace (third-party) audiences available to the account. Useful for " +
      "campaign audience_segments_multi_targeting. Calls GET /{account_id}/resources/audience_segments.",
    schema: z.object({ account_id: acc() }),
    handler: async (a, c) =>
      c.request(
        `/${encodeURIComponent(c.resolveAccountId(a.account_id))}/resources/audience_segments`
      ),
  }),
  tool({
    name: "taboola_get_marketplace_audiences_by_country",
    description:
      "READ. Get marketplace (third-party) audiences available in a specific country. Calls " +
      "GET /{account_id}/resources/audience_segments/countries/{country}.",
    schema: z.object({
      account_id: acc(),
      country: z.string().describe("2-letter ISO country code."),
    }),
    handler: async (a, c) =>
      c.request(
        `/${encodeURIComponent(c.resolveAccountId(a.account_id))}/resources/audience_segments/countries/${encodeURIComponent(
          a.country
        )}`
      ),
  }),
  tool({
    name: "taboola_get_lookalike_audiences",
    description:
      "READ. Get all available lookalike audiences for the account (no country filter). Calls " +
      "GET /{account_id}/dictionary/lookalike_audiences.",
    schema: z.object({ account_id: acc() }),
    handler: async (a, c) =>
      c.request(
        `/${encodeURIComponent(c.resolveAccountId(a.account_id))}/dictionary/lookalike_audiences`
      ),
  }),
  tool({
    name: "taboola_get_lookalike_audiences_by_country",
    description:
      "READ. Get lookalike audiences for a specific country. Calls " +
      "GET /{account_id}/dictionary/lookalike_audiences/{country}.",
    schema: z.object({
      account_id: acc(),
      country: z.string().describe("2-letter ISO country code."),
    }),
    handler: async (a, c) =>
      c.request(
        `/${encodeURIComponent(c.resolveAccountId(a.account_id))}/dictionary/lookalike_audiences/${encodeURIComponent(
          a.country
        )}`
      ),
  }),
  tool({
    name: "taboola_get_contextual_segments",
    description:
      "READ. List the contextual segments catalog for the account (used in " +
      "contextual_segments_targeting). Calls GET /{account_id}/resources/contextual-segments.",
    schema: z.object({ account_id: acc() }),
    handler: async (a, c) =>
      c.request(
        `/${encodeURIComponent(c.resolveAccountId(a.account_id))}/resources/contextual-segments`
      ),
  }),
];

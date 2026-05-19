/**
 * Campaign Items (creatives) tools — static ads + performance-video (motion) ads.
 *
 * The unified items endpoint supports both static and motion ads since the
 * deprecation of the separate "items" / "performance-video/items" split, but
 * the legacy motion-ad endpoints are still exposed by Backstage so we
 * implement both.
 */

import { z } from "zod";
import { readFile } from "node:fs/promises";
import { basename } from "node:path";
import { tool, AnyToolDefinition } from "./framework.js";

const acc = () =>
  z
    .string()
    .optional()
    .describe(
      "Alphabetic account_id. For bulk-across-campaigns endpoints, pass a network account_id. Defaults to TABOOLA_DEFAULT_ACCOUNT_ID."
    );
const campaignId = z.string().describe("Campaign ID (numeric string).");
const itemId = z.string().describe("Campaign Item / Creative ID.");

export const itemTools: AnyToolDefinition[] = [
  // ---- READ (static + motion via unified endpoint) ----
  tool({
    name: "taboola_get_all_campaign_items",
    description:
      "READ. List all items (creatives — static ads and motion ads) for a campaign. Calls " +
      "GET /{account_id}/campaigns/{campaign_id}/items/.",
    schema: z.object({ account_id: acc(), campaign_id: campaignId }),
    handler: async (a, c) =>
      c.request(
        `/${encodeURIComponent(c.resolveAccountId(a.account_id))}/campaigns/${encodeURIComponent(
          a.campaign_id
        )}/items/`
      ),
  }),
  tool({
    name: "taboola_get_campaign_item",
    description:
      "READ. Get a single campaign item. Calls " +
      "GET /{account_id}/campaigns/{campaign_id}/items/{item_id}/.",
    schema: z.object({ account_id: acc(), campaign_id: campaignId, item_id: itemId }),
    handler: async (a, c) =>
      c.request(
        `/${encodeURIComponent(c.resolveAccountId(a.account_id))}/campaigns/${encodeURIComponent(
          a.campaign_id
        )}/items/${encodeURIComponent(a.item_id)}/`
      ),
  }),
  tool({
    name: "taboola_get_child_items",
    description:
      "READ. List the child items of an RSS-derived item. Calls " +
      "GET /{account_id}/campaigns/{campaign_id}/items/{item_id}/children/.",
    schema: z.object({ account_id: acc(), campaign_id: campaignId, item_id: itemId }),
    handler: async (a, c) =>
      c.request(
        `/${encodeURIComponent(c.resolveAccountId(a.account_id))}/campaigns/${encodeURIComponent(
          a.campaign_id
        )}/items/${encodeURIComponent(a.item_id)}/children/`
      ),
  }),
  tool({
    name: "taboola_get_child_item",
    description:
      "READ. Get a single child item (RSS derivative). Calls " +
      "GET /{account_id}/campaigns/{campaign_id}/items/{item_id}/children/{child_id}/.",
    schema: z.object({
      account_id: acc(),
      campaign_id: campaignId,
      item_id: itemId,
      child_id: z.string().describe("Child item ID."),
    }),
    handler: async (a, c) =>
      c.request(
        `/${encodeURIComponent(c.resolveAccountId(a.account_id))}/campaigns/${encodeURIComponent(
          a.campaign_id
        )}/items/${encodeURIComponent(a.item_id)}/children/${encodeURIComponent(a.child_id)}/`
      ),
  }),

  // ---- WRITE (per-campaign) ----
  tool({
    name: "taboola_create_campaign_item",
    description:
      "WRITE. Create a single static ad on a campaign. Body is just {url:'…'}; Taboola crawls the " +
      "URL and the new item starts in CRAWLING state. To submit titles/thumbnails directly, use " +
      "taboola_mass_create_campaign_items. Calls POST /{account_id}/campaigns/{campaign_id}/items/.",
    schema: z.object({
      account_id: acc(),
      campaign_id: campaignId,
      url: z.string().describe("Landing-page URL of the item."),
    }),
    handler: async (a, c) =>
      c.request(
        `/${encodeURIComponent(c.resolveAccountId(a.account_id))}/campaigns/${encodeURIComponent(
          a.campaign_id
        )}/items/`,
        { method: "POST", body: { url: a.url } }
      ),
  }),
  tool({
    name: "taboola_update_campaign_item",
    description:
      "WRITE. Update a campaign item. Pass `item` with the fields to change (title, " +
      "thumbnail_url, description, cta, is_active, custom_data, …). Calls POST " +
      "/{account_id}/campaigns/{campaign_id}/items/{item_id}/.",
    schema: z.object({
      account_id: acc(),
      campaign_id: campaignId,
      item_id: itemId,
      item: z.record(z.any()),
    }),
    handler: async (a, c) =>
      c.request(
        `/${encodeURIComponent(c.resolveAccountId(a.account_id))}/campaigns/${encodeURIComponent(
          a.campaign_id
        )}/items/${encodeURIComponent(a.item_id)}/`,
        { method: "POST", body: a.item as any }
      ),
  }),
  tool({
    name: "taboola_pause_campaign_item",
    description:
      "WRITE. Pause a single item (sets is_active=false). Convenience wrapper around update. Calls " +
      "POST /{account_id}/campaigns/{campaign_id}/items/{item_id}/.",
    schema: z.object({ account_id: acc(), campaign_id: campaignId, item_id: itemId }),
    handler: async (a, c) =>
      c.request(
        `/${encodeURIComponent(c.resolveAccountId(a.account_id))}/campaigns/${encodeURIComponent(
          a.campaign_id
        )}/items/${encodeURIComponent(a.item_id)}/`,
        { method: "POST", body: { is_active: false } }
      ),
  }),
  tool({
    name: "taboola_activate_campaign_item",
    description:
      "WRITE. Resume/activate a single item (sets is_active=true). Calls POST " +
      "/{account_id}/campaigns/{campaign_id}/items/{item_id}/.",
    schema: z.object({ account_id: acc(), campaign_id: campaignId, item_id: itemId }),
    handler: async (a, c) =>
      c.request(
        `/${encodeURIComponent(c.resolveAccountId(a.account_id))}/campaigns/${encodeURIComponent(
          a.campaign_id
        )}/items/${encodeURIComponent(a.item_id)}/`,
        { method: "POST", body: { is_active: true } }
      ),
  }),
  tool({
    name: "taboola_delete_campaign_item",
    description:
      "WRITE. Delete a campaign item (sets status=STOPPED). Calls DELETE " +
      "/{account_id}/campaigns/{campaign_id}/items/{item_id}/.",
    schema: z.object({ account_id: acc(), campaign_id: campaignId, item_id: itemId }),
    handler: async (a, c) =>
      c.request(
        `/${encodeURIComponent(c.resolveAccountId(a.account_id))}/campaigns/${encodeURIComponent(
          a.campaign_id
        )}/items/${encodeURIComponent(a.item_id)}/`,
        { method: "DELETE" }
      ),
  }),
  tool({
    name: "taboola_update_child_item",
    description:
      "WRITE. Update an RSS child item. Calls POST " +
      "/{account_id}/campaigns/{campaign_id}/items/{item_id}/children/{child_id}/.",
    schema: z.object({
      account_id: acc(),
      campaign_id: campaignId,
      item_id: itemId,
      child_id: z.string(),
      item: z.record(z.any()),
    }),
    handler: async (a, c) =>
      c.request(
        `/${encodeURIComponent(c.resolveAccountId(a.account_id))}/campaigns/${encodeURIComponent(
          a.campaign_id
        )}/items/${encodeURIComponent(a.item_id)}/children/${encodeURIComponent(a.child_id)}/`,
        { method: "POST", body: a.item as any }
      ),
  }),
  tool({
    name: "taboola_mass_create_campaign_items",
    description:
      "WRITE. Mass-create up to 200 items for a single campaign in one request (avoids the " +
      "single-create endpoint's crawl-only behavior — values are stored without crawling the URL). " +
      "Supports BOTH static items and motion ads in the same `collection`. Body shape: " +
      "{collection:[{url,thumbnail_url,title,description?,cta?, ...}]}. For motion ads include " +
      "{creative_type:'PERFORMANCE_VIDEO', performance_video_data:{video_url,fallback_url}}. " +
      "Calls POST /{account_id}/campaigns/{campaign_id}/items/mass.",
    schema: z.object({
      account_id: acc(),
      campaign_id: campaignId,
      collection: z
        .array(z.record(z.any()))
        .describe("Array of item objects (static or motion). Max 200."),
    }),
    handler: async (a, c) =>
      c.request(
        `/${encodeURIComponent(c.resolveAccountId(a.account_id))}/campaigns/${encodeURIComponent(
          a.campaign_id
        )}/items/mass`,
        { method: "POST", body: { collection: a.collection } as any }
      ),
  }),

  // ---- WRITE bulk across campaigns (use the network account_id) ----
  tool({
    name: "taboola_bulk_create_items_across_campaigns",
    description:
      "WRITE. Create the same set of items across multiple campaigns in a single request " +
      "(atomic). Pass `campaign_ids` (numbers) and `items` (max 200). Supports both static items " +
      "and motion ads; can mix in one request. Use the network account_id. Calls PUT " +
      "/{account_id}/items/bulk.",
    schema: z.object({
      account_id: acc(),
      campaign_ids: z.array(z.number()).describe("Target campaign IDs."),
      items: z
        .array(z.record(z.any()))
        .describe("Items to create on each campaign (max 200)."),
    }),
    handler: async (a, c) =>
      c.request(
        `/${encodeURIComponent(c.resolveAccountId(a.account_id))}/items/bulk`,
        {
          method: "PUT",
          body: { campaign_ids: a.campaign_ids, items: a.items } as any,
        }
      ),
  }),
  tool({
    name: "taboola_bulk_update_items_across_campaigns",
    description:
      "WRITE. Bulk-update items across campaigns (max 200) in one request. Pass " +
      "`items_to_update` (array of item ids) and `baseline_item` (the patch to apply to each, " +
      "e.g. {is_active:false} to pause them all). Calls POST /{account_id}/items/bulk.",
    schema: z.object({
      account_id: acc(),
      items_to_update: z.array(z.union([z.string(), z.number()])),
      baseline_item: z.record(z.any()),
    }),
    handler: async (a, c) =>
      c.request(
        `/${encodeURIComponent(c.resolveAccountId(a.account_id))}/items/bulk`,
        {
          method: "POST",
          body: { items_to_update: a.items_to_update, baseline_item: a.baseline_item } as any,
        }
      ),
  }),
  tool({
    name: "taboola_bulk_delete_items_across_campaigns",
    description:
      "WRITE. Bulk-delete items across campaigns (max 200) in one request. Pass `items_to_update` " +
      "(array of item ids). Calls DELETE /{account_id}/items/bulk.",
    schema: z.object({
      account_id: acc(),
      items_to_update: z.array(z.union([z.string(), z.number()])),
    }),
    handler: async (a, c) =>
      c.request(
        `/${encodeURIComponent(c.resolveAccountId(a.account_id))}/items/bulk`,
        { method: "DELETE", body: { items_to_update: a.items_to_update } as any }
      ),
  }),

  // ---- Performance Video (Motion Ad) legacy endpoints ----
  tool({
    name: "taboola_get_all_motion_ads",
    description:
      "READ. List all motion-ads (Performance Video items) on a campaign via the legacy endpoint. " +
      "For new code prefer the unified items endpoint. Calls GET " +
      "/{account_id}/campaigns/{campaign_id}/performance-video/items/.",
    schema: z.object({ account_id: acc(), campaign_id: campaignId }),
    handler: async (a, c) =>
      c.request(
        `/${encodeURIComponent(c.resolveAccountId(a.account_id))}/campaigns/${encodeURIComponent(
          a.campaign_id
        )}/performance-video/items/`
      ),
  }),
  tool({
    name: "taboola_get_motion_ad",
    description:
      "READ. Get a single motion-ad (Performance Video item) by id. Calls GET " +
      "/{account_id}/campaigns/{campaign_id}/performance-video/items/{item_id}/.",
    schema: z.object({ account_id: acc(), campaign_id: campaignId, item_id: itemId }),
    handler: async (a, c) =>
      c.request(
        `/${encodeURIComponent(c.resolveAccountId(a.account_id))}/campaigns/${encodeURIComponent(
          a.campaign_id
        )}/performance-video/items/${encodeURIComponent(a.item_id)}/`
      ),
  }),
  tool({
    name: "taboola_create_motion_ad",
    description:
      "WRITE. Create a motion-ad on a campaign. Body fields: title, url, video_url|video_file, " +
      "thumbnail_url|thumbnail_file, description?, cta?. Calls POST " +
      "/{account_id}/campaigns/{campaign_id}/performance-video/items/.",
    schema: z.object({
      account_id: acc(),
      campaign_id: campaignId,
      item: z.record(z.any()).describe("Motion-ad item body."),
    }),
    handler: async (a, c) =>
      c.request(
        `/${encodeURIComponent(c.resolveAccountId(a.account_id))}/campaigns/${encodeURIComponent(
          a.campaign_id
        )}/performance-video/items/`,
        { method: "POST", body: a.item as any }
      ),
  }),
  tool({
    name: "taboola_update_motion_ad",
    description:
      "WRITE. Update a motion-ad. Uses PUT (the documented verb for this legacy endpoint). Calls " +
      "PUT /{account_id}/campaigns/{campaign_id}/performance-video/items/{item_id}/.",
    schema: z.object({
      account_id: acc(),
      campaign_id: campaignId,
      item_id: itemId,
      item: z.record(z.any()),
    }),
    handler: async (a, c) =>
      c.request(
        `/${encodeURIComponent(c.resolveAccountId(a.account_id))}/campaigns/${encodeURIComponent(
          a.campaign_id
        )}/performance-video/items/${encodeURIComponent(a.item_id)}/`,
        { method: "PUT", body: a.item as any }
      ),
  }),
  tool({
    name: "taboola_delete_motion_ad",
    description:
      "WRITE. Delete a motion-ad. Calls DELETE " +
      "/{account_id}/campaigns/{campaign_id}/performance-video/items/{item_id}/.",
    schema: z.object({ account_id: acc(), campaign_id: campaignId, item_id: itemId }),
    handler: async (a, c) =>
      c.request(
        `/${encodeURIComponent(c.resolveAccountId(a.account_id))}/campaigns/${encodeURIComponent(
          a.campaign_id
        )}/performance-video/items/${encodeURIComponent(a.item_id)}/`,
        { method: "DELETE" }
      ),
  }),

  // ---- Image library helpers (used to source thumbnails) ----
  tool({
    name: "taboola_get_image_library_taxonomies",
    description:
      "READ. List the taxonomies (categories) supported by the Taboola image library / Getty " +
      "search. Calls GET /{account_id}/resources/image_library/taxonomies.",
    schema: z.object({ account_id: acc() }),
    handler: async (a, c) =>
      c.request(
        `/${encodeURIComponent(c.resolveAccountId(a.account_id))}/resources/image_library/taxonomies`
      ),
  }),
  tool({
    name: "taboola_search_image_library",
    description:
      "READ. Search the Taboola image library / Getty by taxonomy + language. Returns candidate " +
      "images that you can then upload-from-third-party to the account. Calls GET " +
      "/{account_id}/operations/thirdparty/image with query params taxonomies and language.",
    schema: z.object({
      account_id: acc(),
      taxonomies: z.string().describe("Comma-separated taxonomy IDs."),
      language: z.string().optional().describe("Language code for captions."),
    }),
    handler: async (a, c) =>
      c.request(
        `/${encodeURIComponent(c.resolveAccountId(a.account_id))}/operations/thirdparty/image`,
        { query: { taxonomies: a.taxonomies, language: a.language } }
      ),
  }),
  tool({
    name: "taboola_upload_image_from_library",
    description:
      "WRITE. Push an image from the third-party library into the Taboola CDN so it can be used as " +
      "an item thumbnail. Body example: {image_id:'…', source:'GETTY'}. Calls POST " +
      "/{account_id}/operations/thirdparty/image.",
    schema: z.object({
      account_id: acc(),
      image: z.record(z.any()).describe("Image reference object."),
    }),
    handler: async (a, c) =>
      c.request(
        `/${encodeURIComponent(c.resolveAccountId(a.account_id))}/operations/thirdparty/image`,
        { method: "POST", body: a.image as any }
      ),
  }),
  tool({
    name: "taboola_upload_image_from_local_device",
    description:
      "WRITE. Upload an image file from the local filesystem to the Taboola CDN via the " +
      "multipart/form-data operations endpoint. Pass `file_path` (absolute path on the machine " +
      "running the MCP server). Returns the CDN URL you can then use as a `thumbnail_url`. " +
      "Optionally `filename` overrides the form-data filename, and `content_type` overrides the " +
      "auto-detected MIME type. Note: this is an account-scoped operation but the public endpoint " +
      "is global (no account_id in the path). Calls POST /operations/upload-image.",
    schema: z.object({
      file_path: z.string().describe("Absolute local path to the image file."),
      filename: z.string().optional().describe("Override filename sent to Taboola."),
      content_type: z
        .string()
        .optional()
        .describe("MIME type. Defaults to image/<ext> based on the file extension."),
    }),
    handler: async (a, c) => {
      const data = await readFile(a.file_path);
      const ext = a.file_path.split(".").pop()?.toLowerCase() ?? "";
      const ct =
        a.content_type ??
        ({
          jpg: "image/jpeg",
          jpeg: "image/jpeg",
          png: "image/png",
          gif: "image/gif",
          webp: "image/webp",
          bmp: "image/bmp",
        }[ext] ??
          "application/octet-stream");
      const form = new FormData();
      // Wrap the Node Buffer into a Blob the global FormData understands.
      // The Blob/File polyfill comes from Node 18's undici stack.
      const blob = new Blob([new Uint8Array(data)], { type: ct });
      form.append("file", blob, a.filename ?? basename(a.file_path));
      // Note: do NOT set Content-Type here — fetch sets the boundary automatically.
      return c.request("/operations/upload-image", { method: "POST", body: form });
    },
  }),
];

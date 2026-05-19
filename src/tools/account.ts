/**
 * Account & user-scope tools.
 *
 * READ-only. These endpoints are the entry point for any other call —
 * `get_account_details` returns the account_id every other tool needs.
 */

import { z } from "zod";
import { tool, AnyToolDefinition } from "./framework.js";

const empty = z.object({}).strict();

export const accountTools: AnyToolDefinition[] = [
  tool({
    name: "taboola_get_account_details",
    description:
      "READ. Get the Taboola account associated with the current credentials, including the alphabetic " +
      "`account_id` (primary or network account). Use this first when you don't know your account_id — " +
      "every other Backstage call requires it. Calls GET /users/current/account. Takes no parameters.",
    schema: empty,
    handler: async (_args, client) => client.request("/users/current/account"),
  }),
  tool({
    name: "taboola_get_allowed_accounts",
    description:
      "READ. Return the list of accounts the credentials are authorized to access. Use this when " +
      "managing multiple advertiser accounts under a single network login. Calls GET " +
      "/users/current/allowed-accounts. Takes no parameters.",
    schema: empty,
    handler: async (_args, client) => client.request("/users/current/allowed-accounts"),
  }),
  tool({
    name: "taboola_get_advertiser_accounts_in_network",
    description:
      "READ. List the advertiser accounts in a network account. Useful when the credential is for a " +
      "network/agency-level account and you want to enumerate the advertisers under it. Calls GET " +
      "/{account_id}/advertisers/. Parameter: account_id (the network account_id).",
    schema: z.object({
      account_id: z
        .string()
        .optional()
        .describe(
          "Alphabetic network account_id. Defaults to TABOOLA_DEFAULT_ACCOUNT_ID if omitted."
        ),
    }),
    handler: async (args, client) => {
      const id = client.resolveAccountId(args.account_id);
      return client.request(`/${encodeURIComponent(id)}/advertisers/`);
    },
  }),
];

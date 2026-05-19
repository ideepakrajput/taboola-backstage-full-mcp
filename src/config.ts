/**
 * Runtime configuration for the Taboola Backstage MCP server.
 *
 * All values are read from environment variables. Missing required values
 * cause the server to throw at startup so misconfiguration is loud, not silent.
 */

export interface TaboolaConfig {
  clientId: string;
  clientSecret: string;
  apiBaseUrl: string;
  tokenUrl: string;
  defaultAccountId?: string;
  httpTimeoutMs: number;
}

export function loadConfig(): TaboolaConfig {
  const clientId = process.env.TABOOLA_CLIENT_ID;
  const clientSecret = process.env.TABOOLA_CLIENT_SECRET;

  if (!clientId || !clientSecret) {
    throw new Error(
      "Missing required env vars TABOOLA_CLIENT_ID and/or TABOOLA_CLIENT_SECRET. " +
        "Set them in your MCP client config or a .env file (see .env.example)."
    );
  }

  const timeout = Number.parseInt(process.env.TABOOLA_HTTP_TIMEOUT_MS ?? "", 10);

  return {
    clientId,
    clientSecret,
    apiBaseUrl: (
      process.env.TABOOLA_API_BASE_URL ?? "https://backstage.taboola.com/backstage/api/1.0"
    ).replace(/\/+$/, ""),
    tokenUrl:
      process.env.TABOOLA_TOKEN_URL ?? "https://backstage.taboola.com/backstage/oauth/token",
    defaultAccountId: process.env.TABOOLA_DEFAULT_ACCOUNT_ID || undefined,
    httpTimeoutMs: Number.isFinite(timeout) && timeout > 0 ? timeout : 30_000,
  };
}

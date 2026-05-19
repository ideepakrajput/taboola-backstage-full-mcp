/**
 * OAuth2 client_credentials flow against the Taboola Backstage token endpoint.
 *
 * Tokens expire after 12 hours and no refresh_token is issued. We cache the
 * token in-process and refresh it before expiry (with a 60s safety margin).
 */

import type { TaboolaConfig } from "./config.js";

interface TokenResponse {
  access_token: string;
  token_type: string;
  expires_in: number;
}

export class TaboolaAuth {
  private cachedToken: string | null = null;
  private expiresAtMs = 0;
  private inflight: Promise<string> | null = null;

  constructor(private readonly cfg: TaboolaConfig) {}

  async getAccessToken(forceRefresh = false): Promise<string> {
    const now = Date.now();
    if (!forceRefresh && this.cachedToken && now < this.expiresAtMs - 60_000) {
      return this.cachedToken;
    }
    // Coalesce concurrent callers onto a single refresh promise.
    if (this.inflight) return this.inflight;

    this.inflight = (async () => {
      try {
        const body = new URLSearchParams({
          client_id: this.cfg.clientId,
          client_secret: this.cfg.clientSecret,
          grant_type: "client_credentials",
        });

        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), this.cfg.httpTimeoutMs);
        let res: Response;
        try {
          res = await fetch(this.cfg.tokenUrl, {
            method: "POST",
            headers: { "Content-Type": "application/x-www-form-urlencoded" },
            body,
            signal: controller.signal,
          });
        } finally {
          clearTimeout(timeout);
        }

        if (!res.ok) {
          const text = await res.text().catch(() => "");
          throw new Error(
            `Failed to obtain Taboola access token (HTTP ${res.status}): ${text || res.statusText}`
          );
        }
        const json = (await res.json()) as TokenResponse;
        if (!json.access_token) {
          throw new Error("Token endpoint returned no access_token");
        }
        this.cachedToken = json.access_token;
        // expires_in is in seconds (default 43200 = 12h)
        this.expiresAtMs = Date.now() + (json.expires_in ?? 43_200) * 1000;
        return this.cachedToken;
      } finally {
        this.inflight = null;
      }
    })();

    return this.inflight;
  }

  /** Force the next request to acquire a fresh token (used after a 401). */
  invalidate(): void {
    this.cachedToken = null;
    this.expiresAtMs = 0;
  }
}

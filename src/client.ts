/**
 * Thin authenticated HTTP client for the Taboola Backstage API.
 *
 * Responsibilities:
 *   - Inject the Authorization: Bearer header.
 *   - Build URLs against the configured API base.
 *   - Translate HTTP errors into rich Error messages so the LLM gets a clear
 *     reason when a tool call fails.
 *   - Retry on 401 (refresh token) and 429/5xx (exponential backoff).
 */

import type { TaboolaConfig } from "./config.js";
import { TaboolaAuth } from "./auth.js";

// Json kept as a loose `unknown` so callers can hand us arbitrary
// already-validated payloads without the type system second-guessing the
// shape. Network serialization is JSON.stringify, which accepts anything.
export type Json = unknown;

export interface RequestOptions {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  query?: Record<string, string | number | boolean | undefined | null>;
  body?: Json | FormData;
  /** If true, body is form-urlencoded (rare — used only for the token endpoint). */
  formUrlencoded?: boolean;
}

export class TaboolaApiError extends Error {
  constructor(
    public readonly status: number,
    public readonly url: string,
    public readonly method: string,
    public readonly responseBody: unknown,
    message?: string
  ) {
    super(
      message ??
        `Taboola API ${method} ${url} failed with HTTP ${status}: ${
          typeof responseBody === "string"
            ? responseBody
            : JSON.stringify(responseBody)
        }`
    );
    this.name = "TaboolaApiError";
  }
}

export class TaboolaClient {
  private readonly auth: TaboolaAuth;
  constructor(private readonly cfg: TaboolaConfig) {
    this.auth = new TaboolaAuth(cfg);
  }

  /**
   * Resolve the account_id placeholder. If the caller passes an empty/undefined
   * value, fall back to TABOOLA_DEFAULT_ACCOUNT_ID. If neither is set, throw.
   */
  resolveAccountId(accountId?: string): string {
    const v = (accountId ?? "").trim() || this.cfg.defaultAccountId;
    if (!v) {
      throw new Error(
        "No account_id provided. Pass account_id explicitly or set TABOOLA_DEFAULT_ACCOUNT_ID. " +
          "Use the get_account_details tool to discover your account_id."
      );
    }
    return v;
  }

  /**
   * Execute a request against the Backstage API. Path may start with `/` and
   * is appended to the configured base URL. Query params are appended if
   * supplied; null/undefined entries are skipped.
   */
  async request<T = unknown>(path: string, opts: RequestOptions = {}): Promise<T> {
    const method = opts.method ?? "GET";
    const url = this.buildUrl(path, opts.query);

    const attempt = async (retryOn401: boolean): Promise<T> => {
      const token = await this.auth.getAccessToken();
      const headers: Record<string, string> = {
        Authorization: `Bearer ${token}`,
        Accept: "application/json",
      };
      let body: BodyInit | undefined;
      if (opts.body !== undefined) {
        if (opts.body instanceof FormData) {
          body = opts.body;
        } else if (opts.formUrlencoded && typeof opts.body === "object" && opts.body !== null) {
          const params = new URLSearchParams();
          for (const [k, v] of Object.entries(opts.body)) {
            if (v !== undefined && v !== null) params.append(k, String(v));
          }
          body = params;
          headers["Content-Type"] = "application/x-www-form-urlencoded";
        } else {
          headers["Content-Type"] = "application/json";
          body = JSON.stringify(opts.body);
        }
      }

      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), this.cfg.httpTimeoutMs);

      let res: Response;
      try {
        res = await fetch(url, { method, headers, body, signal: controller.signal });
      } finally {
        clearTimeout(timer);
      }

      // 401 -> refresh token once and retry
      if (res.status === 401 && retryOn401) {
        this.auth.invalidate();
        return attempt(false);
      }

      // 429 / 5xx -> simple exponential backoff (max 2 retries handled by caller)
      const text = await res.text();
      let parsed: unknown = text;
      if (text) {
        try {
          parsed = JSON.parse(text);
        } catch {
          /* leave as string */
        }
      }

      if (!res.ok) {
        // Surface Retry-After when present
        const retryAfter = res.headers.get("Retry-After");
        const suffix = retryAfter ? ` (Retry-After: ${retryAfter})` : "";
        throw new TaboolaApiError(
          res.status,
          url,
          method,
          parsed,
          `Taboola API ${method} ${url} failed with HTTP ${res.status}${suffix}: ${
            typeof parsed === "string" ? parsed : JSON.stringify(parsed)
          }`
        );
      }

      return parsed as T;
    };

    // Outer retry loop for 429 + 5xx with capped exponential backoff.
    const maxAttempts = 4;
    let lastErr: unknown;
    for (let i = 0; i < maxAttempts; i++) {
      try {
        return await attempt(true);
      } catch (e) {
        lastErr = e;
        if (!(e instanceof TaboolaApiError)) throw e;
        const retriable = e.status === 429 || (e.status >= 500 && e.status < 600);
        if (!retriable || i === maxAttempts - 1) throw e;
        const delay = Math.min(2 ** i * 500, 4000);
        await new Promise((r) => setTimeout(r, delay));
      }
    }
    throw lastErr;
  }

  private buildUrl(
    path: string,
    query?: Record<string, string | number | boolean | undefined | null>
  ): string {
    const base = this.cfg.apiBaseUrl;
    const p = path.startsWith("/") ? path : `/${path}`;
    const url = new URL(base + p);
    if (query) {
      for (const [k, v] of Object.entries(query)) {
        if (v !== undefined && v !== null && v !== "") url.searchParams.append(k, String(v));
      }
    }
    return url.toString();
  }
}

import type { D1Database, Fetcher, R2Bucket } from "@cloudflare/workers-types";

/** Cloudflare Email Sending Workers binding (see [[send_email]] in wrangler.toml). */
type CloudflareSendEmail = {
  send(message: {
    to?:
      | string
      | { email: string; name: string }
      | (string | { email: string; name: string })[];
    from: string | { email: string; name: string };
    subject: string;
    html?: string;
    text?: string;
    replyTo?: string | { email: string; name: string };
    headers?: Record<string, string>;
  }): Promise<{ messageId: string }>;
};

declare global {
  interface CloudflareEnv {
    DB: D1Database;
    ASSETS: Fetcher;
    IMAGES: R2Bucket;
    /** Cloudflare Email Sending binding. */
    EMAIL?: CloudflareSendEmail;
    IMAGES_BASE_URL?: string;
    CLERK_SECRET_KEY?: string;
    NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY?: string;
    EMAIL_FROM?: string;
    MARKETING_EMAIL_FROM?: string;
    CLERK_WEBHOOK_SIGNING_SECRET?: string;
    ADMIN_API_KEY?: string;
    MARKETING_UNSUBSCRIBE_SECRET?: string;
    TURNSTILE_SECRET_KEY?: string;
    GOOGLE_SITE_VERIFICATION?: string;
    COMING_SOON?: string;
    COMING_SOON_BYPASS?: string;
  }
}

export {};

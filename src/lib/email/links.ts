type Env = Record<string, string | undefined>;

/**
 * The app's absolute base URL, without a trailing slash.
 *
 * `APP_URL` wins if set. Otherwise the Vercel system env vars
 * (`VERCEL_PROJECT_PRODUCTION_URL`, then `VERCEL_URL`, both host only),
 * then `http://localhost:3000`.
 */
export function appBaseUrl(env: Env = process.env): string {
  const explicit = env.APP_URL?.trim();
  if (explicit) return explicit.replace(/\/+$/, "");

  const host = env.VERCEL_PROJECT_PRODUCTION_URL?.trim() || env.VERCEL_URL?.trim();
  if (host) return `https://${host.replace(/^https?:\/\//, "").replace(/\/+$/, "")}`;

  return "http://localhost:3000";
}

/** The absolute Ticket link for a Ticket's secret token: `<base>/t/<token>`. */
export function ticketLink(token: string, env: Env = process.env): string {
  return `${appBaseUrl(env)}/t/${encodeURIComponent(token)}`;
}

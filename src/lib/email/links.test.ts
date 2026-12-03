import { describe, expect, it } from "vitest";
import { appBaseUrl, ticketLink } from "./links";

describe("appBaseUrl", () => {
  it("prefers APP_URL and drops a trailing slash", () => {
    expect(
      appBaseUrl({
        APP_URL: "https://nextup.me.uk/",
        VERCEL_PROJECT_PRODUCTION_URL: "nextup.vercel.app",
        VERCEL_URL: "nextup-abc.vercel.app",
      }),
    ).toBe("https://nextup.me.uk");
  });

  it("falls back to VERCEL_PROJECT_PRODUCTION_URL over https", () => {
    expect(
      appBaseUrl({ VERCEL_PROJECT_PRODUCTION_URL: "nextup.me.uk", VERCEL_URL: "nextup-abc.vercel.app" }),
    ).toBe("https://nextup.me.uk");
  });

  it("uses the branch URL on preview deployments, not production", () => {
    expect(
      appBaseUrl({
        VERCEL_ENV: "preview",
        VERCEL_PROJECT_PRODUCTION_URL: "nextup.me.uk",
        VERCEL_BRANCH_URL: "nextup-git-feature-x.vercel.app",
        VERCEL_URL: "nextup-abc.vercel.app",
      }),
    ).toBe("https://nextup-git-feature-x.vercel.app");
  });

  it("then VERCEL_URL over https", () => {
    expect(appBaseUrl({ VERCEL_URL: "nextup-abc.vercel.app" })).toBe("https://nextup-abc.vercel.app");
  });

  it("ignores empty values", () => {
    expect(appBaseUrl({ APP_URL: "  ", VERCEL_PROJECT_PRODUCTION_URL: "", VERCEL_URL: "x.vercel.app" })).toBe(
      "https://x.vercel.app",
    );
  });

  it("does not double the scheme if a Vercel var has one", () => {
    expect(appBaseUrl({ VERCEL_URL: "https://x.vercel.app/" })).toBe("https://x.vercel.app");
  });

  it("defaults to localhost", () => {
    expect(appBaseUrl({})).toBe("http://localhost:3000");
  });
});

describe("ticketLink", () => {
  it("builds /t/<token> on the base URL", () => {
    expect(ticketLink("a1-B2_c3", { APP_URL: "https://nextup.me.uk" })).toBe(
      "https://nextup.me.uk/t/a1-B2_c3",
    );
    expect(ticketLink("abc", {})).toBe("http://localhost:3000/t/abc");
  });

  it("encodes the token", () => {
    expect(ticketLink("a/b?c", {})).toBe("http://localhost:3000/t/a%2Fb%3Fc");
  });
});

import { randomBytes } from "node:crypto";

/** A random, URL-safe secret for Ticket links and Host links. */
export function newToken(): string {
  return randomBytes(16).toString("base64url");
}

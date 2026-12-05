import { createHash, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { cookieBase, sign, unsign } from "./auth";

// Admin access: one shared key (ADMIN_KEY), exchanged for a signed cookie.
// Locally, without ADMIN_KEY, the key is "dev-admin". In production with no
// ADMIN_KEY the panel is simply closed.
const KEY = process.env.ADMIN_KEY || (process.env.NODE_ENV === "production" ? "" : "dev-admin");
const COOKIE = "nomi_admin";
const HOURS = 12;

export const adminEnabled = !!KEY;

const digest = (s: string) => createHash("sha256").update(s).digest();

export function keyMatches(given: unknown) {
  return adminEnabled && typeof given === "string" && timingSafeEqual(digest(given), digest(KEY));
}

export async function isAdmin() {
  if (!adminEnabled) return false;
  const s = unsign<{ admin: true; iat: number }>((await cookies()).get(COOKIE)?.value);
  return !!s?.admin && Date.now() - s.iat < HOURS * 3600e3;
}

export async function startAdminSession() {
  (await cookies()).set({ name: COOKIE, value: sign({ admin: true, iat: Date.now() }), ...cookieBase, sameSite: "strict", maxAge: HOURS * 3600 });
}

export async function endAdminSession() {
  (await cookies()).set({ name: COOKIE, value: "", ...cookieBase, maxAge: 0 });
}

export const denied = () => Response.json({ error: "Not signed in." }, { status: 401 });

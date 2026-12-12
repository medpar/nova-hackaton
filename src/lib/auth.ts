// Admin is open on a developer's machine. On a public deployment, setting
// ADMIN_PASSWORD puts Admin and its API behind that password. Server-only.
import { createHash, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";

const COOKIE = "orbit_admin";
const token = (password: string) => createHash("sha256").update(`orbit-admin:${password}`).digest("hex");
const same = (a: string, b: string) => a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b));

export async function adminAllowed(): Promise<boolean> {
  const password = process.env.ADMIN_PASSWORD;
  if (!password) return true;
  return same((await cookies()).get(COOKIE)?.value ?? "", token(password));
}

export async function adminLogin(attempt: string): Promise<boolean> {
  const password = process.env.ADMIN_PASSWORD;
  if (!password) return true;
  if (!same(attempt, password)) return false;
  (await cookies()).set(COOKIE, token(password), { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: 60 * 60 * 24 * 7 });
  return true;
}

export const adminDenied = () => Response.json({ error: "Admin is locked. Open /admin and enter the password." }, { status: 401 });

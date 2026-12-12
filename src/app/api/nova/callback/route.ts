// OAuth redirect target for Nova Recruiter. Exchanges the code and returns to Admin.
import { novaFinish } from "@/lib/nova";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const url = new URL(req.url);
  const code = url.searchParams.get("code");
  const back = new URL("/admin", url.origin);
  back.searchParams.set("tab", "recruiter");
  if (!code) {
    back.searchParams.set("nova", url.searchParams.get("error_description") ?? url.searchParams.get("error") ?? "Sign-in was cancelled.");
    return Response.redirect(back);
  }
  try {
    await novaFinish(url.origin, code);
    back.searchParams.set("nova", "connected");
  } catch (err) {
    back.searchParams.set("nova", err instanceof Error ? err.message : "Sign-in failed.");
  }
  return Response.redirect(back);
}

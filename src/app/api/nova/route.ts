// Nova Recruiter from inside Orbit: connection status, sign-in, guest search.
import { adminAllowed, adminDenied } from "@/lib/auth";
import { ClaudeError } from "@/lib/claude";
import { findGuest, novaConnect, novaDisconnect, NovaError, novaStatus } from "@/lib/nova";
import { store, withState } from "@/lib/store";

export const dynamic = "force-dynamic";
export const maxDuration = 300;

const origin = (req: Request) => new URL(req.url).origin;

export const GET = withState(async (req: Request) => {
  if (!(await adminAllowed())) return adminDenied();
  return Response.json({ ...(await novaStatus(origin(req))), guests: store.guests() });
});

type Body = { action: "connect" } | { action: "disconnect" } | { action: "find_guest"; circleId: string };

export const POST = withState(async (req: Request) => {
  if (!(await adminAllowed())) return adminDenied();
  const body = (await req.json()) as Body;
  try {
    if (body.action === "connect") {
      // A human opens this address and clicks Allow; Orbit never does it for them.
      return Response.json({ url: await novaConnect(origin(req)) });
    }
    if (body.action === "disconnect") {
      novaDisconnect();
      return Response.json({ ok: true });
    }
    if (body.action === "find_guest") {
      return Response.json({ guest: await findGuest(origin(req), body.circleId) });
    }
    return Response.json({ error: "Unknown action." }, { status: 400 });
  } catch (err) {
    const known = err instanceof NovaError || err instanceof ClaudeError;
    const message = err instanceof Error ? err.message : "Something went wrong.";
    return Response.json({ error: message }, { status: known ? 502 : 500 });
  }
});

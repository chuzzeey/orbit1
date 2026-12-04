import { timingSafeEqual } from "node:crypto";

export const runtime = "nodejs";

const maxFailedAttempts = 5;
const attemptWindowMs = 15 * 60 * 1000;
const failedAttemptsByUser = new Map();

function jsonResponse(body, status = 200) {
  return Response.json(body, {
    status,
    headers: { "Cache-Control": "no-store" },
  });
}

export async function POST(request) {
  const projectUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.replace(/\/+$/, "");
  const publishableKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  const accessToken = /^Bearer\s+(.+)$/i.exec(request.headers.get("authorization") || "")?.[1];

  if (!projectUrl || !publishableKey) {
    return jsonResponse({ error: "Card PIN verification is unavailable." }, 503);
  }
  if (!accessToken) {
    return jsonResponse({ error: "Sign in again before changing the card lock." }, 401);
  }

  let authResponse;
  try {
    authResponse = await fetch(`${projectUrl}/auth/v1/user`, {
      cache: "no-store",
      headers: {
        apikey: publishableKey,
        Authorization: `Bearer ${accessToken}`,
      },
    });
  } catch {
    return jsonResponse({ error: "Card PIN verification is unavailable. Try again shortly." }, 502);
  }
  if (!authResponse.ok) {
    return jsonResponse({ error: "Sign in again before changing the card lock." }, 401);
  }

  let authUser;
  try {
    authUser = await authResponse.json();
  } catch {
    return jsonResponse({ error: "Could not verify the signed-in profile." }, 502);
  }
  if (typeof authUser?.id !== "string") {
    return jsonResponse({ error: "Could not verify the signed-in profile." }, 401);
  }

  const configuredPin = process.env.ORBIT_CARD_CONTROL_PIN?.trim();
  if (!configuredPin || !/^\d{4}$/.test(configuredPin)) {
    console.error("ORBIT_CARD_CONTROL_PIN must be configured as a private four-digit server environment variable.");
    return jsonResponse({ error: "Card PIN verification is not configured." }, 503);
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return jsonResponse({ error: "Enter the four-digit card PIN." }, 400);
  }
  if (typeof body?.pin !== "string" || !/^\d{4}$/.test(body.pin)) {
    return jsonResponse({ error: "Enter the four-digit card PIN." }, 400);
  }

  const now = Date.now();
  const previousAttempts = failedAttemptsByUser.get(authUser.id);
  if (previousAttempts?.lockedUntil > now) {
    return jsonResponse({ error: "Too many incorrect PIN attempts. Try again later." }, 429);
  }

  const suppliedPin = Buffer.from(body.pin, "utf8");
  const expectedPin = Buffer.from(configuredPin, "utf8");
  if (!timingSafeEqual(suppliedPin, expectedPin)) {
    const sameWindow = previousAttempts && now - previousAttempts.windowStartedAt < attemptWindowMs;
    const count = sameWindow ? previousAttempts.count + 1 : 1;
    failedAttemptsByUser.set(authUser.id, {
      count,
      windowStartedAt: sameWindow ? previousAttempts.windowStartedAt : now,
      lockedUntil: count >= maxFailedAttempts ? now + attemptWindowMs : 0,
    });
    return jsonResponse({ error: "Wrong PIN." }, 401);
  }

  failedAttemptsByUser.delete(authUser.id);
  return jsonResponse({ verified: true });
}

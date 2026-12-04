import { getServiceIdAuthEmail } from "../../../../lib/service-id-auth";

function jsonResponse(body, status = 200) {
  return Response.json(body, {
    status,
    headers: { "Cache-Control": "no-store" },
  });
}

export async function POST(request) {
  const projectUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.replace(/\/+$/, "");
  const publishableKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

  if (!projectUrl || !publishableKey) {
    return jsonResponse({ error: "Supabase authentication is not configured." }, 503);
  }

  let credentials;
  try {
    credentials = await request.json();
  } catch {
    return jsonResponse({ error: "Enter a Service ID and access code." }, 400);
  }

  const email = getServiceIdAuthEmail(credentials?.serviceId);
  const accessCode = credentials?.accessCode;
  if (!email || typeof accessCode !== "string" || !/^\d{6}$/.test(accessCode)) {
    return jsonResponse({ error: "Enter a valid Service ID and six-digit access code." }, 400);
  }

  let authResponse;
  try {
    authResponse = await fetch(`${projectUrl}/auth/v1/token?grant_type=password`, {
      method: "POST",
      cache: "no-store",
      headers: {
        apikey: publishableKey,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ email, password: accessCode }),
    });
  } catch {
    return jsonResponse({ error: "Supabase sign-in is unavailable. Try again shortly." }, 502);
  }

  if (!authResponse.ok) {
    if (authResponse.status === 429) {
      return jsonResponse({ error: "Too many sign-in attempts. Wait a moment and try again." }, 429);
    }
    if ([400, 401, 422].includes(authResponse.status)) {
      return jsonResponse({ error: "That Service ID or access code is incorrect." }, 401);
    }
    return jsonResponse({ error: "Supabase sign-in is unavailable. Try again shortly." }, 502);
  }

  let session;
  try {
    session = await authResponse.json();
  } catch {
    return jsonResponse({ error: "Supabase returned an unreadable sign-in response." }, 502);
  }

  if (typeof session.access_token !== "string" || typeof session.refresh_token !== "string") {
    return jsonResponse({ error: "Supabase returned an incomplete sign-in response." }, 502);
  }

  return jsonResponse({
    access_token: session.access_token,
    refresh_token: session.refresh_token,
  });
}

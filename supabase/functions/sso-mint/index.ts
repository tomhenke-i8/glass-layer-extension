import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Credentials": "true",
};

function buildCors(origin: string | null) {
  const allowed =
    origin &&
    (origin.endsWith(".glassai.dev") ||
      origin === "https://glassai.dev" ||
      origin.includes("localhost") ||
      origin.includes("lovableproject.com") ||
      origin.includes("lovable.app"));
  return {
    ...corsHeaders,
    "Access-Control-Allow-Origin": allowed ? origin : "https://glassai.dev",
  };
}

// Minimal JWT implementation using Web Crypto (no external deps)
async function signJWT(
  payload: Record<string, unknown>,
  secret: string,
  expiresInSeconds = 300
): Promise<string> {
  const header = { alg: "HS256", typ: "JWT" };
  const now = Math.floor(Date.now() / 1000);
  const fullPayload = { ...payload, iat: now, exp: now + expiresInSeconds };

  const enc = new TextEncoder();
  const b64url = (buf: ArrayBuffer | Uint8Array) =>
    btoa(String.fromCharCode(...new Uint8Array(buf instanceof ArrayBuffer ? buf : buf)))
      .replace(/\+/g, "-")
      .replace(/\//g, "_")
      .replace(/=+$/, "");

  const headerB64 = b64url(enc.encode(JSON.stringify(header)));
  const payloadB64 = b64url(enc.encode(JSON.stringify(fullPayload)));
  const data = enc.encode(`${headerB64}.${payloadB64}`);

  const key = await crypto.subtle.importKey(
    "raw",
    enc.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const sig = await crypto.subtle.sign("HMAC", key, data);

  return `${headerB64}.${payloadB64}.${b64url(sig)}`;
}

Deno.serve(async (req) => {
  const origin = req.headers.get("origin");
  const cors = buildCors(origin);

  if (req.method === "OPTIONS") {
    return new Response(null, { headers: cors });
  }

  try {
    // Validate the user's Supabase session
    const authHeader = req.headers.get("authorization");
    if (!authHeader) {
      return new Response(JSON.stringify({ error: "No auth header" }), {
        status: 401,
        headers: { ...cors, "Content-Type": "application/json" },
      });
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseKey = Deno.env.get("SUPABASE_ANON_KEY")!;
    const ssoSecret = Deno.env.get("SSO_SIGNING_SECRET");

    if (!ssoSecret) {
      return new Response(
        JSON.stringify({ error: "SSO not configured" }),
        {
          status: 500,
          headers: { ...cors, "Content-Type": "application/json" },
        }
      );
    }

    const supabase = createClient(supabaseUrl, supabaseKey, {
      global: { headers: { Authorization: authHeader } },
    });

    const {
      data: { user },
      error,
    } = await supabase.auth.getUser();
    if (error || !user) {
      return new Response(JSON.stringify({ error: "Invalid session" }), {
        status: 401,
        headers: { ...cors, "Content-Type": "application/json" },
      });
    }

    // Mint a short-lived SSO token (5 min)
    const ssoToken = await signJWT(
      {
        sub: user.id,
        email: user.email,
        iss: "glassai-sso",
      },
      ssoSecret,
      300
    );

    // Set cookie on parent .glassai.dev domain
    const isLocal = origin?.includes("localhost");
    const cookieParts = [
      `glass_sso=${ssoToken}`,
      "Path=/",
      `Max-Age=300`,
      "HttpOnly",
      "SameSite=Lax",
    ];
    if (!isLocal) {
      cookieParts.push("Domain=.glassai.dev", "Secure");
    }

    return new Response(
      JSON.stringify({ ok: true }),
      {
        status: 200,
        headers: {
          ...cors,
          "Content-Type": "application/json",
          "Set-Cookie": cookieParts.join("; "),
        },
      }
    );
  } catch (e) {
    console.error("sso-mint error:", e);
    return new Response(
      JSON.stringify({ error: "Internal error" }),
      {
        status: 500,
        headers: { ...cors, "Content-Type": "application/json" },
      }
    );
  }
});

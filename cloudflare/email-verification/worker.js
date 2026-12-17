const json = (body, status = 200, headers = {}) => new Response(JSON.stringify(body), {
  status,
  headers: { "content-type": "application/json; charset=utf-8", ...headers }
});

function corsHeaders(origin, env) {
  const allowed = env.APP_ORIGIN;
  if (!allowed || origin !== allowed) return {};
  return {
    "access-control-allow-origin": allowed,
    "access-control-allow-methods": "POST, OPTIONS",
    "access-control-allow-headers": "content-type",
    "vary": "Origin"
  };
}

function randomToken() {
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  return btoa(String.fromCharCode(...bytes)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

async function hashToken(token) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(token));
  return [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, "0")).join("");
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const origin = request.headers.get("Origin") || "";
    const cors = corsHeaders(origin, env);

    if (request.method === "OPTIONS") {
      if (!cors["access-control-allow-origin"]) return new Response(null, { status: 403 });
      return new Response(null, { headers: cors });
    }

    if (url.pathname === "/api/register" && request.method === "POST") {
      if (!cors["access-control-allow-origin"]) return json({ error: "Origin is not allowed." }, 403);
      if (!env.RESEND_API_KEY || !env.FROM_EMAIL || !env.APP_ORIGIN || !env.VERIFICATION_TOKENS) {
        return json({ error: "Email service is not configured yet." }, 503, cors);
      }

      let body;
      try {
        const raw = await request.text();
        if (raw.length > 2048) return json({ error: "Request is too large." }, 413, cors);
        body = JSON.parse(raw);
      } catch {
        return json({ error: "Invalid request." }, 400, cors);
      }

      const email = String(body.email || "").trim().toLowerCase();
      if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        return json({ error: "Enter a valid email address." }, 400, cors);
      }

      const token = randomToken();
      const key = await hashToken(token);
      await env.VERIFICATION_TOKENS.put(key, JSON.stringify({ email }), { expirationTtl: 900 });

      const verifyUrl = new URL("/api/verify", env.WORKER_ORIGIN || request.url);
      verifyUrl.searchParams.set("token", token);

      const mail = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          "authorization": `Bearer ${env.RESEND_API_KEY}`,
          "content-type": "application/json"
        },
        body: JSON.stringify({
          from: env.FROM_EMAIL,
          to: [email],
          subject: "Подтверждение адреса электронной почты",
          html: `<div style="font-family:Arial,sans-serif;line-height:1.6"><h2>Подтвердите email</h2><p>Нажмите кнопку ниже, чтобы подтвердить владение этим адресом. Ссылка действует 15 минут.</p><p><a href="${verifyUrl.href}" style="display:inline-block;padding:12px 20px;background:#172d35;color:#fff;text-decoration:none;border-radius:6px">Подтвердить email</a></p><p>Если вы не запрашивали это письмо, просто проигнорируйте его.</p></div>`
        })
      });

      if (!mail.ok) {
        await env.VERIFICATION_TOKENS.delete(key);
        return json({ error: "Could not send the email. Check the email service settings." }, 502, cors);
      }
      return json({ sent: true, expiresInSeconds: 900 }, 200, cors);
    }

    if (url.pathname === "/api/verify" && request.method === "GET") {
      const token = url.searchParams.get("token") || "";
      if (!/^[A-Za-z0-9_-]{40,50}$/.test(token) || !env.VERIFICATION_TOKENS || !env.APP_ORIGIN) {
        return Response.redirect(new URL("/?email_verified=0#/account", env.APP_ORIGIN || url.origin), 302);
      }

      const key = await hashToken(token);
      const record = await env.VERIFICATION_TOKENS.get(key);
      if (!record) {
        return Response.redirect(new URL("/?email_verified=0#/account", env.APP_ORIGIN), 302);
      }

      await env.VERIFICATION_TOKENS.delete(key);
      return Response.redirect(new URL("/?email_verified=1#/account", env.APP_ORIGIN), 302);
    }

    return json({ error: "Not found." }, 404, cors);
  }
};

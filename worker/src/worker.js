/**
 * Hop Prod — Contact form → Brevo
 *
 * Receives a POST from contact.html, validates, and sends a transactional
 * email via Brevo's API. The Brevo API key lives as a Cloudflare secret
 * (BREVO_API_KEY) and never appears in this source.
 */

const ALLOWED_ORIGINS = [
  "https://hopprod.fr",
  "https://www.hopprod.fr",
  "http://localhost:3000",
];

const RECIPIENT_EMAIL = "vanille.hopprod@gmail.com";
const RECIPIENT_NAME = "Vanille Bellion";
const SENDER_EMAIL = "vanille.hopprod@gmail.com";
const SENDER_NAME = "Hop Prod — Site";

function corsHeaders(origin) {
  const allowed = ALLOWED_ORIGINS.includes(origin) ? origin : ALLOWED_ORIGINS[0];
  return {
    "Access-Control-Allow-Origin": allowed,
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
    "Access-Control-Max-Age": "86400",
    "Vary": "Origin",
  };
}

function json(body, status, origin) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      ...corsHeaders(origin),
      "Content-Type": "application/json",
    },
  });
}

function escapeHtml(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

export default {
  async fetch(request, env) {
    const origin = request.headers.get("Origin") || "";

    if (request.method === "OPTIONS") {
      return new Response(null, { headers: corsHeaders(origin) });
    }

    if (request.method !== "POST") {
      return json({ error: "Method not allowed" }, 405, origin);
    }

    let data;
    try {
      data = await request.json();
    } catch {
      return json({ error: "Requête invalide" }, 400, origin);
    }

    const { prenom, nom, email, telephone, type, date, message, website } = data;

    // Honeypot — if the hidden "website" field is filled, it's a bot.
    if (website) {
      return json({ ok: true }, 200, origin);
    }

    if (!prenom || !nom || !email || !type || !message) {
      return json({ error: "Champs obligatoires manquants" }, 400, origin);
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return json({ error: "Email invalide" }, 400, origin);
    }

    const htmlContent = `
      <div style="font-family:Helvetica,Arial,sans-serif;color:#2a2a28;max-width:600px;">
        <h2 style="font-family:Georgia,serif;font-style:italic;color:#4a3426;">
          Nouveau message depuis hopprod.fr
        </h2>
        <table style="border-collapse:collapse;width:100%;margin-top:16px;">
          <tr><td style="padding:8px 0;color:#7a7a76;width:140px;">Nom</td><td>${escapeHtml(prenom)} ${escapeHtml(nom)}</td></tr>
          <tr><td style="padding:8px 0;color:#7a7a76;">Email</td><td><a href="mailto:${escapeHtml(email)}">${escapeHtml(email)}</a></td></tr>
          <tr><td style="padding:8px 0;color:#7a7a76;">Téléphone</td><td>${escapeHtml(telephone) || "—"}</td></tr>
          <tr><td style="padding:8px 0;color:#7a7a76;">Type de projet</td><td>${escapeHtml(type)}</td></tr>
          <tr><td style="padding:8px 0;color:#7a7a76;">Date souhaitée</td><td>${escapeHtml(date) || "—"}</td></tr>
        </table>
        <hr style="border:none;border-top:1px solid #e4e1db;margin:20px 0;">
        <p style="white-space:pre-wrap;line-height:1.6;">${escapeHtml(message)}</p>
      </div>
    `;

    const brevoResponse = await fetch("https://api.brevo.com/v3/smtp/email", {
      method: "POST",
      headers: {
        "api-key": env.BREVO_API_KEY,
        "Content-Type": "application/json",
        accept: "application/json",
      },
      body: JSON.stringify({
        sender: { name: SENDER_NAME, email: SENDER_EMAIL },
        to: [{ email: RECIPIENT_EMAIL, name: RECIPIENT_NAME }],
        replyTo: { email, name: `${prenom} ${nom}` },
        subject: `Nouveau projet ${type} — ${prenom} ${nom}`,
        htmlContent,
      }),
    });

    if (!brevoResponse.ok) {
      const errorText = await brevoResponse.text();
      console.error("Brevo API error:", brevoResponse.status, errorText);
      return json({ error: "Envoi impossible, réessayez ou écrivez à " + RECIPIENT_EMAIL }, 502, origin);
    }

    return json({ ok: true }, 200, origin);
  },
};

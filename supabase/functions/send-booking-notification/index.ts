import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const BREVO_API_KEY = Deno.env.get("BREVO_API_KEY");
const ADMIN_EMAIL = "maramsnoussi4@gmail.com";
const ADMIN_NAME = "Rachalya Admin";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

async function sendEmail(to: string, toName: string, subject: string, html: string) {
  const res = await fetch("https://api.brevo.com/v3/smtp/email", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "api-key": BREVO_API_KEY!,
    },
    body: JSON.stringify({
      sender: { name: "Rachalya", email: "maramsnoussi4@gmail.com" },
      to: [{ email: to, name: toName }],
      subject,
      htmlContent: html,
    }),
  });
  return res;
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  const booking = await req.json();

  // Email à l'admin
  await sendEmail(
    ADMIN_EMAIL,
    ADMIN_NAME,
    `🆕 Nouvelle réservation — ${booking.name}`,
    `
      <h2>Nouvelle réservation reçue !</h2>
      <p><strong>Nom:</strong> ${booking.name}</p>
      <p><strong>Téléphone:</strong> ${booking.phone}</p>
      <p><strong>Email:</strong> ${booking.email || "Non fourni"}</p>
      <p><strong>Date:</strong> ${booking.date}</p>
      <p><strong>Service:</strong> ${booking.service}</p>
      <p><strong>Personnes:</strong> ${booking.persons}</p>
      <p><strong>Message:</strong> ${booking.message || "Aucun"}</p>
    `
  );

  // Email au client
  if (booking.email) {
    await sendEmail(
      booking.email,
      booking.name,
      "✅ Demande de réservation reçue — Rachalya",
      `
        <h2>Bonjour ${booking.name} !</h2>
        <p>Nous avons bien reçu votre demande de réservation pour le <strong>${booking.date}</strong>.</p>
        <p>Notre équipe vous contactera dans les <strong>24h</strong> pour confirmer les détails.</p>
        <br/>
        <p>À très bientôt sur la mer Méditerranée ! ⛵</p>
        <p><strong>L'équipe Rachalya</strong></p>
      `
    );
  }

  return new Response(JSON.stringify({ success: true }), {
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
});
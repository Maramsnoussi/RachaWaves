import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const BREVO_API_KEY = Deno.env.get("BREVO_API_KEY");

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

  const { booking, status } = await req.json();

  if (!booking.email) {
    return new Response(JSON.stringify({ success: false, reason: "no email" }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  const confirmed = status === "confirmed";

  await sendEmail(
    booking.email,
    booking.name,
    confirmed ? "✅ Réservation confirmée — Rachalya" : "❌ Réservation annulée — Rachalya",
    confirmed
      ? `
        <h2>Bonjour ${booking.name} !</h2>
        <p>Votre réservation pour le <strong>${booking.date}</strong> (${booking.service}) est <strong>confirmée</strong> ✅</p>
        <p>Rendez-vous au port à l'heure convenue. À bientôt !</p>
        <p><strong>L'équipe Rachalya</strong></p>
      `
      : `
        <h2>Bonjour ${booking.name},</h2>
        <p>Nous sommes désolés, votre réservation pour le <strong>${booking.date}</strong> a été <strong>annulée</strong>.</p>
        <p>N'hésitez pas à nous recontacter pour une nouvelle date.</p>
        <p><strong>L'équipe Rachalya</strong></p>
      `
  );

  return new Response(JSON.stringify({ success: true }), {
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
});
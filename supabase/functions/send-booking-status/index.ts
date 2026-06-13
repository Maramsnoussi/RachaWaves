import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const RESEND_API_KEY = Deno.env.get("RESEND_API_KEY");

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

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

  await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${RESEND_API_KEY}`,
    },
    body: JSON.stringify({
      from: "Rachalya <onboarding@resend.dev>",
      to: booking.email,
      subject: confirmed ? "✅ Réservation confirmée — Rachalya" : "❌ Réservation annulée — Rachalya",
      html: confirmed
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
        `,
    }),
  });

  return new Response(JSON.stringify({ success: true }), {
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
});
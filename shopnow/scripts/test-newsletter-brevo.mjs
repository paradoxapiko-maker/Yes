/**
 * End-to-end testskript för nyhetsbrevets Brevo-bekräftelsemejl.
 *
 * Körs från mappen `shopnow`:
 *   node scripts/test-newsletter-brevo.mjs din.epost@exempel.se
 *
 * Skriptet kontrollerar:
 * 1. Att BREVO_API_KEY (eller BREVO_SMTP_USER/BREVO_SMTP_PASS) finns i .env
 * 2. Att noreply@noweste.com är verifierad som avsändare i Brevo (vid API-nyckel)
 * 3. Att databasanslutningen (Turso) fungerar och att tabellerna finns
 * 4. Skickar ett skarpt test-bekräftelsemejl via Brevo till angiven mottagare
 */
import dotenv from "dotenv";
import { createClient } from "@libsql/client";
import nodemailer from "nodemailer";

dotenv.config({ path: ".env" });
dotenv.config({ path: ".env.local", override: true });

const SENDER_EMAIL = "noreply@noweste.com";
const SENDER_NAME = "Noweste";
const targetEmail = process.argv[2]?.trim();

async function main() {
  console.log("=== Noweste Nyhetsbrev – Brevo-diagnostik & test ===\n");

  const apiKey = process.env.BREVO_API_KEY?.trim();
  const smtpHost = process.env.BREVO_SMTP_HOST?.trim() || "smtp-relay.brevo.com";
  const smtpPort = Number.parseInt(process.env.BREVO_SMTP_PORT?.trim() || "587", 10);
  const smtpUser = process.env.BREVO_SMTP_USER?.trim();
  const smtpPass =
    process.env.BREVO_SMTP_PASS?.trim() || process.env.BREVO_SMTP_KEY?.trim();

  const hasApi = Boolean(apiKey && !/^xkeysib-xxx|your_/i.test(apiKey));
  const hasSmtp = Boolean(smtpUser && smtpPass && !/^your_/i.test(smtpPass));

  console.log("1. Brevo-konfiguration:");
  console.log(`   - BREVO_API_KEY: ${hasApi ? "KONFIGURERAD" : "SAKNAS"}`);
  console.log(
    `   - Brevo SMTP (${smtpHost}:${smtpPort}): ${hasSmtp ? "KONFIGURERAD" : "SAKNAS"}`
  );

  // 2. Kontrollera avsändarverifiering i Brevo
  if (hasApi) {
    console.log("\n2. Kontrollerar avsändarverifiering i Brevo...");
    const res = await fetch("https://api.brevo.com/v3/senders", {
      headers: { accept: "application/json", "api-key": apiKey },
    });
    if (!res.ok) {
      console.error(`   ❌ Brevo API svarade med HTTP ${res.status}:`, await res.text());
    } else {
      const data = await res.json();
      const sender = data.senders?.find(
        (s) => s.email?.toLowerCase() === SENDER_EMAIL
      );
      if (sender && sender.active) {
        console.log(`   ✅ ${SENDER_EMAIL} är verifierad och aktiv i Brevo.`);
      } else if (sender) {
        console.warn(`   ⚠️ ${SENDER_EMAIL} finns i Brevo men är INTE aktiv/verifierad ännu.`);
      } else {
        console.warn(
          `   ⚠️ ${SENDER_EMAIL} hittades inte bland avsändare i Brevo. Kontrollera Senders & IP i Brevo.`
        );
      }
    }
  }

  // 3. Kontrollera Turso-databas
  console.log("\n3. Kontrollerar Turso-databasen...");
  if (!process.env.TURSO_DATABASE_URL) {
    console.error("   ❌ TURSO_DATABASE_URL saknas i .env");
  } else {
    const db = createClient({
      url: process.env.TURSO_DATABASE_URL,
      authToken: process.env.TURSO_AUTH_TOKEN,
    });
    const tables = await db.execute(
      "SELECT name FROM sqlite_master WHERE type='table' AND name IN ('newsletter_subscribers', 'newsletter_email_logs')"
    );
    console.log(
      `   ✅ Databas ansluten. Nyhetsbrevstabeller:`,
      tables.rows.map((r) => r.name)
    );
  }

  // 4. Skicka testmejl om mottagaradress angavs
  if (!targetEmail) {
    console.log(
      "\nTips: Ange en e-postadress som argument för att skicka ett skarpt testmejl:"
    );
    console.log("  node scripts/test-newsletter-brevo.mjs din.epost@exempel.se");
    return;
  }

  if (!hasApi && !hasSmtp) {
    console.error(
      "\n❌ Kan inte skicka testmejl: Lägg till BREVO_API_KEY (eller BREVO_SMTP_USER + BREVO_SMTP_PASS) i shopnow/.env först."
    );
    process.exit(1);
  }

  console.log(`\n4. Skickar test-bekräftelsemejl till ${targetEmail}...`);

  if (hasApi) {
    const sendRes = await fetch("https://api.brevo.com/v3/smtp/email", {
      method: "POST",
      headers: {
        accept: "application/json",
        "content-type": "application/json",
        "api-key": apiKey,
      },
      body: JSON.stringify({
        sender: { name: SENDER_NAME, email: SENDER_EMAIL },
        to: [{ email: targetEmail }],
        subject: "Testbekräftelse: Nowestes nyhetsbrev (Brevo API)",
        htmlContent: `<p>Hej! Detta är en testbekräftelse skickad via <strong>Brevo Transactional Email API</strong> från <strong>${SENDER_EMAIL}</strong>.</p>`,
        tags: ["newsletter-confirmation-test"],
      }),
    });
    const text = await sendRes.text();
    if (!sendRes.ok) {
      console.error(`   ❌ Brevo API misslyckades (HTTP ${sendRes.status}):`, text);
      process.exit(1);
    }
    console.log("   ✅ Skickat via Brevo API! Svar:", text);
  } else if (hasSmtp) {
    const transporter = nodemailer.createTransport({
      host: smtpHost,
      port: smtpPort,
      secure: smtpPort === 465,
      auth: { user: smtpUser, pass: smtpPass },
    });
    const info = await transporter.sendMail({
      from: `${SENDER_NAME} <${SENDER_EMAIL}>`,
      to: targetEmail,
      subject: "Testbekräftelse: Nowestes nyhetsbrev (Brevo SMTP)",
      html: `<p>Hej! Detta är en testbekräftelse skickad via <strong>Brevo SMTP</strong> från <strong>${SENDER_EMAIL}</strong>.</p>`,
    });
    console.log("   ✅ Skickat via Brevo SMTP! Message ID:", info.messageId);
  }
}

main().catch((err) => {
  console.error("Testskriptet misslyckades:", err);
  process.exit(1);
});

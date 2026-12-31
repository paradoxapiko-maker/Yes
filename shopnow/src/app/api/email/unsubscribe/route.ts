import { NextRequest, NextResponse } from "next/server";
import { unsubscribeByToken } from "@/lib/emailMarketing";

export const dynamic = "force-dynamic";

function renderUnsubscribeHtml(params: {
  success: boolean;
  email?: string;
}): string {
  const safeEmail = params.email
    ? params.email
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
    : "";

  const heading = params.success
    ? "Du är nu avregistrerad"
    : "Ogiltig avregistreringslänk";

  const bodyText = params.success
    ? `E-postadressen <strong>${safeEmail}</strong> kommer inte längre att få nyhetsbrev, erbjudanden eller automatiska marknadsföringsmejl från Noweste (noreply@noweste.com). Viktiga order- och leveransbekräftelser påverkas inte.`
    : "Länken kunde inte verifieras eller har redan använts. Du kan alltid hantera dina e-postinställningar direkt på ditt Noweste-konto.";

  return `<!DOCTYPE html>
<html lang="sv">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${heading} – Noweste</title>
</head>
<body style="margin:0;padding:40px 16px;background:#f4f4f4;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#222222;">
  <div style="max-width:480px;margin:0 auto;background:#ffffff;border:1px solid #e5e5e5;padding:36px 28px;text-align:center;">
    <div style="font-size:24px;font-weight:900;letter-spacing:4px;color:#000000;margin-bottom:20px;">NOWESTE</div>
    <h1 style="margin:0 0 12px;font-size:20px;font-weight:700;color:#222222;">${heading}</h1>
    <p style="margin:0 0 24px;font-size:14px;line-height:1.6;color:#666666;">${bodyText}</p>
    <div style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap;">
      <a href="/" style="display:inline-block;padding:12px 24px;background:#000000;color:#ffffff;text-decoration:none;font-size:12px;font-weight:700;letter-spacing:1px;text-transform:uppercase;">Tillbaka till butiken</a>
      <a href="/account" style="display:inline-block;padding:12px 24px;background:#ffffff;color:#000000;border:1px solid #000000;text-decoration:none;font-size:12px;font-weight:700;letter-spacing:1px;text-transform:uppercase;">Mitt konto</a>
    </div>
  </div>
</body>
</html>`;
}

export async function GET(request: NextRequest) {
  const token = request.nextUrl.searchParams.get("token") ?? "";
  const result = await unsubscribeByToken(token);

  return new NextResponse(renderUnsubscribeHtml(result), {
    status: result.success ? 200 : 400,
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "no-store",
    },
  });
}

// Stöder RFC 8058 One-Click Unsubscribe (List-Unsubscribe-Post)
export async function POST(request: NextRequest) {
  const token = request.nextUrl.searchParams.get("token") ?? "";
  const result = await unsubscribeByToken(token);
  return NextResponse.json(result, { status: result.success ? 200 : 400 });
}

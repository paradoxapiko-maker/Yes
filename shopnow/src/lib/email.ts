import { Resend } from "resend";

// Initiera Resend med API-nyckel från miljövariabler
const resend = process.env.RESEND_API_KEY ? new Resend(process.env.RESEND_API_KEY) : null;

interface OrderConfirmationEmailData {
  to: string;
  orderNumber: string;
  customerName: string;
  total: number;
  items: Array<{
    name: string;
    quantity: number;
    price: number;
  }>;
  deliveryNumber?: string;
}

/**
 * Skickar orderbekräftelse via e-post
 */
export async function sendOrderConfirmationEmail(
  data: OrderConfirmationEmailData
): Promise<{ success: boolean; error?: string }> {
  // Om Resend inte är konfigurerat, logga bara och fortsätt
  if (!resend || !process.env.RESEND_API_KEY) {
    console.warn("E-post skickades inte: RESEND_API_KEY saknas i miljövariabler");
    return { success: false, error: "E-postkonfiguration saknas" };
  }

  try {
    const itemsList = data.items
      .map((item) => `• ${item.name} × ${item.quantity} - ${item.price.toLocaleString("sv-SE")} kr`)
      .join("\n");

    const emailHtml = `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8">
          <style>
            body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Helvetica, Arial, sans-serif; line-height: 1.6; color: #333; }
            .container { max-width: 600px; margin: 0 auto; padding: 20px; }
            .header { background: #111; color: white; padding: 30px 20px; text-align: center; }
            .header h1 { margin: 0; font-size: 24px; font-weight: 900; letter-spacing: 1px; }
            .content { background: white; padding: 30px 20px; border: 1px solid #e8e8e8; }
            .order-info { background: #f6f6f6; padding: 20px; margin: 20px 0; border-left: 4px solid #e8485a; }
            .order-info p { margin: 8px 0; }
            .items { margin: 20px 0; }
            .items pre { background: #fafafa; padding: 15px; border: 1px solid #e8e8e8; white-space: pre-wrap; font-family: 'Courier New', monospace; font-size: 14px; }
            .total { font-size: 18px; font-weight: bold; color: #e8485a; margin-top: 15px; }
            .footer { text-align: center; margin-top: 30px; padding: 20px; color: #999; font-size: 12px; }
            .button { display: inline-block; background: #e8485a; color: white; padding: 12px 30px; text-decoration: none; font-weight: 600; margin: 20px 0; }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h1>SHOPNOW</h1>
            </div>
            <div class="content">
              <h2>Tack för din beställning, ${data.customerName}!</h2>
              <p>Din betalning har genomförts och vi har mottagit din beställning. Vi börjar behandla den omedelbart.</p>
              
              <div class="order-info">
                <p><strong>Ordernummer:</strong> ${data.orderNumber}</p>
                ${data.deliveryNumber ? `<p><strong>Leveransnummer:</strong> ${data.deliveryNumber}</p>` : ""}
                <p><strong>E-post:</strong> ${data.to}</p>
              </div>

              <div class="items">
                <h3>Dina produkter:</h3>
                <pre>${itemsList}</pre>
                <p class="total">Totalt: ${data.total.toLocaleString("sv-SE")} kr (inkl. frakt)</p>
              </div>

              <p>Du kan följa din beställning och leveransstatus på vår hemsida:</p>
              <a href="${process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"}/orders" class="button">Spåra min beställning</a>

              <p style="margin-top: 30px; font-size: 14px; color: #767676;">
                Om du har frågor om din beställning, kontakta vår kundtjänst eller svara på detta e-postmeddelande.
              </p>
            </div>
            <div class="footer">
              <p>© ${new Date().getFullYear()} ShopNow. Alla rättigheter förbehållna.</p>
              <p>Detta är en automatiskt genererad orderbekräftelse.</p>
            </div>
          </div>
        </body>
      </html>
    `;

    const emailText = `
Tack för din beställning, ${data.customerName}!

Din betalning har genomförts och vi har mottagit din beställning.

Ordernummer: ${data.orderNumber}
${data.deliveryNumber ? `Leveransnummer: ${data.deliveryNumber}` : ""}
E-post: ${data.to}

Dina produkter:
${itemsList}

Totalt: ${data.total.toLocaleString("sv-SE")} kr (inkl. frakt)

Du kan följa din beställning på: ${process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"}/orders

Med vänliga hälsningar,
ShopNow
    `;

    const result = await resend.emails.send({
      from: process.env.EMAIL_FROM || "ShopNow <noreply@shopnow.se>",
      to: data.to,
      subject: `Orderbekräftelse - ${data.orderNumber}`,
      html: emailHtml,
      text: emailText,
    });

    console.log("E-post skickad till", data.to, "- ID:", result.data?.id);
    return { success: true };
  } catch (error) {
    console.error("Fel vid e-postutskick:", error);
    const errorMessage = error instanceof Error ? error.message : "Okänt fel";
    return { success: false, error: errorMessage };
  }
}

/**
 * Skickar leveransuppdatering via e-post
 */
export async function sendDeliveryUpdateEmail(
  to: string,
  data: {
    orderNumber: string;
    deliveryNumber: string;
    customerName: string;
    status: string;
    statusDescription: string;
    trackingUrl?: string;
  }
): Promise<{ success: boolean; error?: string }> {
  if (!resend || !process.env.RESEND_API_KEY) {
    console.warn("E-post skickades inte: RESEND_API_KEY saknas i miljövariabler");
    return { success: false, error: "E-postkonfiguration saknas" };
  }

  try {
    const emailHtml = `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8">
          <style>
            body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Helvetica, Arial, sans-serif; line-height: 1.6; color: #333; }
            .container { max-width: 600px; margin: 0 auto; padding: 20px; }
            .header { background: #111; color: white; padding: 30px 20px; text-align: center; }
            .header h1 { margin: 0; font-size: 24px; font-weight: 900; letter-spacing: 1px; }
            .content { background: white; padding: 30px 20px; border: 1px solid #e8e8e8; }
            .status-box { background: #e8f0ff; padding: 20px; margin: 20px 0; border-left: 4px solid #1a56db; }
            .button { display: inline-block; background: #e8485a; color: white; padding: 12px 30px; text-decoration: none; font-weight: 600; margin: 20px 0; }
            .footer { text-align: center; margin-top: 30px; padding: 20px; color: #999; font-size: 12px; }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h1>SHOPNOW</h1>
            </div>
            <div class="content">
              <h2>Uppdatering av din leverans</h2>
              <p>Hej ${data.customerName},</p>
              <p>Din beställning <strong>${data.orderNumber}</strong> har uppdaterats.</p>
              
              <div class="status-box">
                <h3 style="margin: 0 0 10px 0;">${data.status}</h3>
                <p style="margin: 0;">${data.statusDescription}</p>
              </div>

              ${
                data.trackingUrl
                  ? `<a href="${data.trackingUrl}" class="button">Spåra försändelse</a>`
                  : ""
              }

              <p>Du kan alltid följa din beställning i realtid på vår hemsida:</p>
              <a href="${process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"}/orders" class="button">Se mina beställningar</a>
            </div>
            <div class="footer">
              <p>© ${new Date().getFullYear()} ShopNow. Alla rättigheter förbehållna.</p>
            </div>
          </div>
        </body>
      </html>
    `;

    const result = await resend.emails.send({
      from: process.env.EMAIL_FROM || "ShopNow <noreply@shopnow.se>",
      to,
      subject: `Leveransuppdatering - ${data.orderNumber}`,
      html: emailHtml,
    });

    console.log("Leveransuppdatering skickad till", to, "- ID:", result.data?.id);
    return { success: true };
  } catch (error) {
    console.error("Fel vid e-postutskick för leveransuppdatering:", error);
    const errorMessage = error instanceof Error ? error.message : "Okänt fel";
    return { success: false, error: errorMessage };
  }
}

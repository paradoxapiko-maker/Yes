/**
 * Kontrollera hur leveransstatus visas
 */
import { createClient } from "@libsql/client";
import * as dotenv from "dotenv";
import { fileURLToPath } from 'url';
import { dirname, resolve } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

dotenv.config({ path: resolve(__dirname, '../.env') });

const db = createClient({
  url: process.env.TURSO_DATABASE_URL,
  authToken: process.env.TURSO_AUTH_TOKEN,
});

const ORDER_NUMBER = 'SN-MXF5G7TO-27R1';

async function main() {
  console.log(`\n🔍 Kontrollerar hur leveransstatus visas för ${ORDER_NUMBER}...\n`);
  
  try {
    // Hämta delivery info
    const result = await db.execute({
      sql: `SELECT 
              o.order_number,
              o.customer_name,
              d.delivery_number,
              d.status,
              d.carrier,
              d.tracking_number
            FROM orders o
            JOIN deliveries d ON d.order_id = o.id
            WHERE o.order_number = ?`,
      args: [ORDER_NUMBER]
    });
    
    if (result.rows.length === 0) {
      console.log("❌ Hittade ingen order");
      return;
    }
    
    const delivery = result.rows[0];
    
    console.log("📦 LEVERANSINFORMATION:");
    console.log("═══════════════════════════════════════");
    console.log(`Order:           ${delivery.order_number}`);
    console.log(`Kund:            ${delivery.customer_name}`);
    console.log(`Leveransnummer:  ${delivery.delivery_number}`);
    console.log(`Status (kod):    ${delivery.status}`);
    console.log(`Transportör:     ${delivery.carrier || 'Ej angiven'}`);
    console.log(`Spårningsnr:     ${delivery.tracking_number || 'Ej angiven'}`);
    console.log("═══════════════════════════════════════\n");
    
    // Hämta alla events
    const eventsResult = await db.execute({
      sql: `SELECT 
              de.status,
              de.title,
              de.description,
              de.location,
              de.created_at
            FROM delivery_events de
            JOIN deliveries d ON d.id = de.delivery_id
            JOIN orders o ON o.id = d.order_id
            WHERE o.order_number = ?
            ORDER BY de.created_at ASC`,
      args: [ORDER_NUMBER]
    });
    
    console.log("📋 LEVERANSHISTORIK (som visas på sidan):");
    console.log("═══════════════════════════════════════");
    
    if (eventsResult.rows.length === 0) {
      console.log("⚠️  Inga händelser hittades!");
    } else {
      eventsResult.rows.forEach((event, index) => {
        console.log(`\n${index + 1}. ${event.title}`);
        console.log(`   Status-kod: ${event.status}`);
        if (event.description) {
          console.log(`   Beskrivning: ${event.description}`);
        }
        if (event.location) {
          console.log(`   Plats: ${event.location}`);
        }
        console.log(`   Tidpunkt: ${event.created_at}`);
      });
    }
    
    console.log("\n═══════════════════════════════════════\n");
    
    // Kontrollera om det finns engelska texter
    const hasEnglish = eventsResult.rows.some(event => {
      const text = `${event.title} ${event.description || ''}`.toLowerCase();
      return text.includes('order') || 
             text.includes('payment') || 
             text.includes('processing') || 
             text.includes('shipped') ||
             text.includes('transit') ||
             text.includes('delivery') ||
             text.includes('delivered');
    });
    
    if (hasEnglish) {
      console.log("⚠️  VARNING: Engelska texter hittades!");
      console.log("💡 Dessa behöver översättas till svenska.\n");
    } else {
      console.log("✅ All text är på svenska!\n");
    }
    
  } catch (error) {
    console.error("❌ FEL:", error.message);
    process.exit(1);
  }
}

main();

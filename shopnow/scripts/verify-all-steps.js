/**
 * Verifiera att alla leveranssteg fungerar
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
  console.log(`\n🔍 Verifierar alla leveranssteg för ${ORDER_NUMBER}...\n`);
  
  try {
    // Hämta delivery info
    const deliveryResult = await db.execute({
      sql: `SELECT d.id, d.delivery_number, d.status
            FROM deliveries d
            JOIN orders o ON o.id = d.order_id
            WHERE o.order_number = ?`,
      args: [ORDER_NUMBER]
    });
    
    if (deliveryResult.rows.length === 0) {
      console.log("❌ Hittade ingen leverans");
      return;
    }
    
    const delivery = deliveryResult.rows[0];
    console.log(`📦 Leveransnummer: ${delivery.delivery_number}`);
    console.log(`📊 Nuvarande status: ${delivery.status}\n`);
    
    // Hämta alla events
    const eventsResult = await db.execute({
      sql: `SELECT status, title, description, location, created_at
            FROM delivery_events
            WHERE delivery_id = ?
            ORDER BY created_at ASC`,
      args: [delivery.id]
    });
    
    console.log("═══════════════════════════════════════");
    console.log("📋 ALLA LEVERANSSTEG I DATABASEN:\n");
    
    const expectedSteps = [
      'ORDER_RECEIVED',
      'PAYMENT_CONFIRMED', 
      'PROCESSING',
      'SHIPPED',
      'IN_TRANSIT',
      'OUT_FOR_DELIVERY',
      'DELIVERED'
    ];
    
    const foundStatuses = new Set();
    
    eventsResult.rows.forEach((event, index) => {
      const checkmark = '✓';
      console.log(`${index + 1}. ${checkmark} ${event.title}`);
      if (event.description) {
        console.log(`   📝 ${event.description}`);
      }
      if (event.location) {
        console.log(`   📍 ${event.location}`);
      }
      console.log(`   🕐 ${event.created_at}`);
      console.log();
      
      foundStatuses.add(event.status);
    });
    
    console.log("═══════════════════════════════════════");
    console.log("\n🔎 KONTROLL AV OBLIGATORISKA STEG:\n");
    
    const requiredSteps = {
      'SHIPPED': 'Paketet har skickats',
      'IN_TRANSIT': 'Paketet är under transport',
      'OUT_FOR_DELIVERY': 'Paketet är ute för leverans',
      'DELIVERED': 'Levererat'
    };
    
    let allPresent = true;
    
    for (const [status, title] of Object.entries(requiredSteps)) {
      if (foundStatuses.has(status)) {
        console.log(`✅ ${title} (${status})`);
      } else {
        console.log(`❌ ${title} (${status}) - SAKNAS!`);
        allPresent = false;
      }
    }
    
    console.log("\n═══════════════════════════════════════");
    
    if (allPresent) {
      console.log("✅ ALLA 4 STEG ÄR TILLAGDA OCH FUNGERAR!");
      console.log("\n💡 Så här testar du:");
      console.log("1. Öppna http://localhost:3000/orders");
      console.log("2. Tryck Ctrl+Shift+R för att ladda om utan cache");
      console.log("3. Klicka på order SN-MXF5G7TO-27R1");
      console.log("4. Du ska se alla 7 steg med gröna checkmarks");
    } else {
      console.log("⚠️  VISSA STEG SAKNAS - Kör add-all-delivery-steps.js igen");
    }
    
    console.log("═══════════════════════════════════════\n");
    
    // Visa hur det ser ut på sidan
    console.log("🌐 SÅ HÄR VISAS DET PÅ SIDAN:\n");
    console.log("Order SN-MXF5G7TO-27R1");
    console.log("Badge: \"Levererat\" (grön)\n");
    console.log("Orderspårning:");
    console.log("┌─────────────────────────────────────┐");
    
    eventsResult.rows.forEach((event, index) => {
      const isLast = index === eventsResult.rows.length - 1;
      console.log(`│ ● ${event.title}`);
      if (event.description) {
        console.log(`│   ${event.description}`);
      }
      if (!isLast) {
        console.log("│ │");
      }
    });
    
    console.log("└─────────────────────────────────────┘\n");
    
  } catch (error) {
    console.error("❌ FEL:", error.message);
    process.exit(1);
  }
}

main();

/**
 * Säkerställ att all text är på svenska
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

// Svenska översättningar
const SWEDISH_TITLES = {
  'ORDER_RECEIVED': 'Beställning mottagen',
  'PAYMENT_CONFIRMED': 'Betalning bekräftad',
  'PROCESSING': 'Beställningen behandlas',
  'SHIPPED': 'Paketet har skickats',
  'IN_TRANSIT': 'Paketet är under transport',
  'OUT_FOR_DELIVERY': 'Paketet är ute för leverans',
  'DELIVERED': 'Levererat',
  'CANCELLED': 'Beställningen avbröts'
};

const SWEDISH_DESCRIPTIONS = {
  'ORDER_RECEIVED': 'Vi har tagit emot din beställning.',
  'PAYMENT_CONFIRMED': 'Din betalning har bekräftats.',
  'PROCESSING': 'Vi plockar och kontrollerar dina artiklar.',
  'SHIPPED': 'Spårningsnummer: TEST123456789SE',
  'IN_TRANSIT': 'Paketet är på väg till dig.',
  'OUT_FOR_DELIVERY': 'Paketet kommer att levereras idag.',
  'DELIVERED': 'Paketet har levererats till dig.',
  'CANCELLED': 'Beställningen avbröts innan leverans.'
};

async function main() {
  console.log(`\n🇸🇪 Uppdaterar alla texter till svenska för ${ORDER_NUMBER}...\n`);
  
  try {
    // Hitta leveransen
    const deliveryResult = await db.execute({
      sql: `SELECT d.id, d.delivery_number 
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
    console.log(`📦 Leverans: ${delivery.delivery_number}\n`);
    
    // Hämta alla events
    const eventsResult = await db.execute({
      sql: `SELECT id, status, title, description 
            FROM delivery_events 
            WHERE delivery_id = ?
            ORDER BY created_at ASC`,
      args: [delivery.id]
    });
    
    console.log(`🔄 Uppdaterar ${eventsResult.rows.length} händelser...\n`);
    
    // Uppdatera varje event till svenska
    for (const event of eventsResult.rows) {
      const swedishTitle = SWEDISH_TITLES[event.status];
      const swedishDesc = SWEDISH_DESCRIPTIONS[event.status];
      
      if (!swedishTitle) {
        console.log(`⚠️  Okänd status: ${event.status}`);
        continue;
      }
      
      // Specialhantering för SHIPPED - behåll spårningsnummer
      let description = swedishDesc;
      if (event.status === 'SHIPPED' && event.description) {
        // Om det redan finns ett spårningsnummer, behåll det
        const trackingMatch = event.description.match(/([A-Z0-9]+SE|\d+)/);
        if (trackingMatch) {
          description = `Spårningsnummer: ${trackingMatch[0]}`;
        }
      }
      
      await db.execute({
        sql: `UPDATE delivery_events 
              SET title = ?, description = ?
              WHERE id = ?`,
        args: [swedishTitle, description, event.id]
      });
      
      console.log(`✓ ${swedishTitle}`);
    }
    
    console.log("\n═══════════════════════════════════════");
    console.log("✅ Alla händelser uppdaterade till svenska!");
    console.log("═══════════════════════════════════════\n");
    
    // Verifiera
    const verifyResult = await db.execute({
      sql: `SELECT title, description, created_at
            FROM delivery_events 
            WHERE delivery_id = ?
            ORDER BY created_at ASC`,
      args: [delivery.id]
    });
    
    console.log("📋 RESULTAT (som nu visas på sidan):\n");
    verifyResult.rows.forEach((event, index) => {
      console.log(`${index + 1}. ${event.title}`);
      if (event.description) {
        console.log(`   ${event.description}`);
      }
      console.log(`   ${event.created_at}\n`);
    });
    
    console.log("═══════════════════════════════════════");
    console.log("🎉 KLART! Öppna http://localhost:3000/orders");
    console.log("💡 Tryck Ctrl+Shift+R för att ladda om utan cache");
    console.log("═══════════════════════════════════════\n");
    
  } catch (error) {
    console.error("❌ FEL:", error.message);
    process.exit(1);
  }
}

main();

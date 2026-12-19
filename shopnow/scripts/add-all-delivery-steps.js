/**
 * Lägg till alla leveranssteg för att visa fullständig spårning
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
  console.log(`\n🚚 Lägger till alla leveranssteg för ${ORDER_NUMBER}...\n`);
  
  try {
    // Hitta leveransen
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
    console.log(`📦 Leverans: ${delivery.delivery_number}`);
    console.log(`📊 Nuvarande status: ${delivery.status}\n`);
    
    // Definiera alla steg som ska läggas till
    const steps = [
      {
        status: 'SHIPPED',
        title: 'Paketet har skickats',
        description: 'Spårningsnummer: TEST123456789SE',
        location: 'PostNord'
      },
      {
        status: 'IN_TRANSIT',
        title: 'Paketet är under transport',
        description: 'Paketet är på väg till dig.',
        location: 'Stockholm'
      },
      {
        status: 'OUT_FOR_DELIVERY',
        title: 'Paketet är ute för leverans',
        description: 'Paketet kommer att levereras idag.',
        location: 'Din stad'
      },
      {
        status: 'DELIVERED',
        title: 'Levererat',
        description: 'Paketet har levererats till dig.',
        location: null
      }
    ];
    
    console.log("🔄 Lägger till leveranssteg...\n");
    
    for (const step of steps) {
      // Kolla om steget redan finns
      const existingResult = await db.execute({
        sql: "SELECT id FROM delivery_events WHERE delivery_id = ? AND status = ?",
        args: [delivery.id, step.status]
      });
      
      if (existingResult.rows.length > 0) {
        console.log(`✓ ${step.title} (finns redan)`);
        // Uppdatera befintlig händelse
        await db.execute({
          sql: `UPDATE delivery_events 
                SET title = ?, description = ?, location = ?
                WHERE delivery_id = ? AND status = ?`,
          args: [step.title, step.description, step.location, delivery.id, step.status]
        });
      } else {
        console.log(`➕ ${step.title} (lägger till ny)`);
        // Lägg till ny händelse
        await db.execute({
          sql: `INSERT INTO delivery_events (id, delivery_id, status, title, description, location, created_at)
                VALUES (?, ?, ?, ?, ?, ?, datetime('now', '+' || ? || ' minutes'))`,
          args: [
            crypto.randomUUID(),
            delivery.id,
            step.status,
            step.title,
            step.description,
            step.location,
            steps.indexOf(step) * 30 // Lägg till 30 min mellan varje steg
          ]
        });
      }
    }
    
    // Uppdatera leveransstatus till det senaste steget (DELIVERED)
    console.log("\n🔧 Uppdaterar leveransstatus till DELIVERED...");
    await db.execute({
      sql: `UPDATE deliveries 
            SET status = 'DELIVERED',
                updated_at = datetime('now')
            WHERE id = ?`,
      args: [delivery.id]
    });
    console.log("✅ Status uppdaterad\n");
    
    // Uppdatera orders-tabellen
    await db.execute({
      sql: `UPDATE orders
            SET status = 'DELIVERED',
                delivered_at = datetime('now'),
                updated_at = datetime('now')
            WHERE order_number = ?`,
      args: [ORDER_NUMBER]
    });
    
    // Verifiera resultatet
    console.log("═══════════════════════════════════════");
    console.log("📋 LEVERANSHISTORIK (alla steg):\n");
    
    const eventsResult = await db.execute({
      sql: `SELECT title, description, location, created_at
            FROM delivery_events
            WHERE delivery_id = ?
            ORDER BY created_at ASC`,
      args: [delivery.id]
    });
    
    eventsResult.rows.forEach((event, index) => {
      console.log(`${index + 1}. ✓ ${event.title}`);
      if (event.description) {
        console.log(`   ${event.description}`);
      }
      if (event.location) {
        console.log(`   📍 ${event.location}`);
      }
      console.log(`   🕐 ${event.created_at}\n`);
    });
    
    console.log("═══════════════════════════════════════");
    console.log("🎉 KLART! Alla 4 leveranssteg är nu tillagda!");
    console.log("💡 Öppna http://localhost:3000/orders");
    console.log("💡 Tryck Ctrl+Shift+R för att ladda om utan cache");
    console.log("═══════════════════════════════════════\n");
    
  } catch (error) {
    console.error("❌ FEL:", error.message);
    console.error(error);
    process.exit(1);
  }
}

main();

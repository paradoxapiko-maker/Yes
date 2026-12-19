/**
 * Script för att uppdatera leveransstatus till "Paketet har skickats"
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
  console.log(`\n🚀 Uppdaterar leveransstatus för order ${ORDER_NUMBER}...\n`);
  
  try {
    // Steg 1: Hitta order och delivery
    console.log("🔍 Steg 1: Hittar order och leverans...");
    const orderResult = await db.execute({
      sql: "SELECT id, order_number, customer_name FROM orders WHERE order_number = ?",
      args: [ORDER_NUMBER]
    });
    
    if (orderResult.rows.length === 0) {
      console.log(`❌ Hittade ingen order med nummer ${ORDER_NUMBER}`);
      return;
    }
    
    const order = orderResult.rows[0];
    console.log(`✅ Hittade order: ${order.customer_name} - ${order.order_number}\n`);
    
    // Steg 2: Hitta eller skapa delivery
    const deliveryResult = await db.execute({
      sql: "SELECT id, delivery_number, status FROM deliveries WHERE order_id = ?",
      args: [order.id]
    });
    
    if (deliveryResult.rows.length === 0) {
      console.log("⚠️  Ingen leverans finns. Skapa en först med migration 001_deliveries.sql");
      return;
    }
    
    const delivery = deliveryResult.rows[0];
    console.log(`📦 Leveransnummer: ${delivery.delivery_number}`);
    console.log(`📊 Nuvarande status: ${delivery.status}\n`);
    
    // Steg 3: Uppdatera deliveries-tabellen till SHIPPED
    console.log("🔧 Steg 2: Uppdaterar leveransstatus till SHIPPED...");
    await db.execute({
      sql: `UPDATE deliveries 
            SET status = 'SHIPPED',
                carrier = 'PostNord',
                tracking_number = 'TEST123456789SE',
                tracking_url = 'https://tracking.postnord.com/tracking.html?id=TEST123456789SE',
                updated_at = datetime('now')
            WHERE id = ?`,
      args: [delivery.id]
    });
    console.log("✅ Deliveries-tabellen uppdaterad\n");
    
    // Steg 4: Kontrollera om SHIPPED-event redan finns
    console.log("🔍 Steg 3: Kontrollerar befintliga händelser...");
    const existingEvent = await db.execute({
      sql: "SELECT id FROM delivery_events WHERE delivery_id = ? AND status = 'SHIPPED'",
      args: [delivery.id]
    });
    
    if (existingEvent.rows.length > 0) {
      console.log("⚠️  SHIPPED-händelse finns redan. Uppdaterar den...");
      await db.execute({
        sql: `UPDATE delivery_events 
              SET title = 'Paketet har skickats',
                  description = 'Spårningsnummer: TEST123456789SE',
                  location = 'PostNord',
                  created_at = datetime('now')
              WHERE delivery_id = ? AND status = 'SHIPPED'`,
        args: [delivery.id]
      });
      console.log("✅ Händelse uppdaterad\n");
    } else {
      console.log("➕ Lägger till ny SHIPPED-händelse...");
      await db.execute({
        sql: `INSERT INTO delivery_events (id, delivery_id, status, title, description, location, created_at)
              VALUES (?, ?, 'SHIPPED', 'Paketet har skickats', 'Spårningsnummer: TEST123456789SE', 'PostNord', datetime('now'))`,
        args: [crypto.randomUUID(), delivery.id]
      });
      console.log("✅ Händelse tillagd\n");
    }
    
    // Steg 5: Synkronisera orders-tabellen
    console.log("🔄 Steg 4: Synkroniserar orders-tabellen...");
    await db.execute({
      sql: `UPDATE orders
            SET status = 'SHIPPED',
                carrier = 'PostNord',
                tracking_number = 'TEST123456789SE',
                tracking_url = 'https://tracking.postnord.com/tracking.html?id=TEST123456789SE',
                shipped_at = datetime('now'),
                updated_at = datetime('now')
            WHERE id = ?`,
      args: [order.id]
    });
    console.log("✅ Orders-tabellen synkroniserad\n");
    
    // Steg 6: Verifiera resultatet
    console.log("🔍 Steg 5: Verifierar uppdateringen...\n");
    const verifyResult = await db.execute({
      sql: `SELECT 
              o.order_number,
              o.customer_name,
              o.status AS order_status,
              d.delivery_number,
              d.status AS delivery_status,
              d.carrier,
              d.tracking_number,
              o.shipped_at
            FROM orders o
            JOIN deliveries d ON d.order_id = o.id
            WHERE o.order_number = ?`,
      args: [ORDER_NUMBER]
    });
    
    if (verifyResult.rows.length > 0) {
      const result = verifyResult.rows[0];
      console.log("✅ RESULTAT:");
      console.log("═══════════════════════════════════════");
      console.log(`  Ordernummer:        ${result.order_number}`);
      console.log(`  Kund:               ${result.customer_name}`);
      console.log(`  Order Status:       ${result.order_status}`);
      console.log(`  Leveransnummer:     ${result.delivery_number}`);
      console.log(`  Delivery Status:    ${result.delivery_status}`);
      console.log(`  Transportör:        ${result.carrier}`);
      console.log(`  Spårningsnummer:    ${result.tracking_number}`);
      console.log(`  Skickat:            ${result.shipped_at}`);
      console.log("═══════════════════════════════════════\n");
    }
    
    // Steg 7: Visa timeline
    console.log("📋 Steg 6: Visar leveranshistorik...\n");
    const eventsResult = await db.execute({
      sql: `SELECT status, title, description, location, created_at
            FROM delivery_events
            WHERE delivery_id = ?
            ORDER BY created_at ASC`,
      args: [delivery.id]
    });
    
    console.log("LEVERANSHISTORIK:");
    console.log("═══════════════════════════════════════");
    eventsResult.rows.forEach(event => {
      console.log(`✓ ${event.title}`);
      if (event.description) console.log(`  ${event.description}`);
      if (event.location) console.log(`  📍 ${event.location}`);
      console.log(`  🕐 ${event.created_at}\n`);
    });
    console.log("═══════════════════════════════════════\n");
    
    console.log("🎉 KLART! Leveransstatusen har uppdaterats och visas nu på sidan.");
    console.log("💡 Öppna http://localhost:3000/orders för att se uppdateringen.\n");
    
  } catch (error) {
    console.error("❌ FEL:", error.message);
    console.error(error);
    process.exit(1);
  }
}

main();

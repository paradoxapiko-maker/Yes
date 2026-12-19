/**
 * Script för att lägga till delivery_status kolumn och uppdatera order
 */
import { createClient } from "@libsql/client";
import * as dotenv from "dotenv";
import { fileURLToPath } from 'url';
import { dirname, resolve } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Ladda environment variables
dotenv.config({ path: resolve(__dirname, '../.env') });

const db = createClient({
  url: process.env.TURSO_DATABASE_URL,
  authToken: process.env.TURSO_AUTH_TOKEN,
});

async function main() {
  console.log("🔍 Steg 1: Kontrollerar befintlig struktur...\n");
  
  try {
    // Steg 1: Kontrollera befintlig struktur
    const tableInfo = await db.execute("PRAGMA table_info(orders)");
    console.log("📋 Befintliga kolumner i orders-tabellen:");
    tableInfo.rows.forEach(row => {
      console.log(`  - ${row.name} (${row.type})`);
    });
    
    // Kolla om delivery_status redan finns
    const hasDeliveryStatus = tableInfo.rows.some(row => row.name === 'delivery_status');
    
    if (hasDeliveryStatus) {
      console.log("\n✅ Kolumnen 'delivery_status' finns redan!");
    } else {
      console.log("\n⚠️  Kolumnen 'delivery_status' saknas. Lägger till den...\n");
      
      // Steg 2: Lägg till kolumnen
      console.log("🔧 Steg 2: Kör ALTER TABLE...");
      await db.execute("ALTER TABLE orders ADD COLUMN delivery_status TEXT DEFAULT NULL");
      console.log("✅ Kolumnen 'delivery_status' har lagts till!\n");
    }
    
    // Steg 3: Uppdatera ordern
    console.log("📝 Steg 3: Uppdaterar order SN-MXF5G7TO-27R1...");
    const updateResult = await db.execute({
      sql: "UPDATE orders SET delivery_status = ?, updated_at = datetime('now') WHERE order_number = ?",
      args: ["Paketet har skickats", "SN-MXF5G7TO-27R1"]
    });
    
    console.log(`✅ Uppdaterade ${updateResult.rowsAffected} rad(er)\n`);
    
    // Steg 4: Verifiera resultatet
    console.log("🔍 Steg 4: Verifierar uppdateringen...\n");
    const result = await db.execute({
      sql: "SELECT order_number, customer_name, delivery_status, status, updated_at FROM orders WHERE order_number = ?",
      args: ["SN-MXF5G7TO-27R1"]
    });
    
    if (result.rows.length > 0) {
      const order = result.rows[0];
      console.log("✅ RESULTAT:");
      console.log("═══════════════════════════════════════");
      console.log(`  Ordernummer:      ${order.order_number}`);
      console.log(`  Kund:             ${order.customer_name}`);
      console.log(`  Delivery Status:  ${order.delivery_status}`);
      console.log(`  Order Status:     ${order.status}`);
      console.log(`  Uppdaterad:       ${order.updated_at}`);
      console.log("═══════════════════════════════════════\n");
      console.log("🎉 KLART! Leveransstatusen har uppdaterats.");
    } else {
      console.log("⚠️  Hittade ingen order med nummer SN-MXF5G7TO-27R1");
    }
    
  } catch (error) {
    console.error("❌ FEL:", error.message);
    process.exit(1);
  }
}

main();

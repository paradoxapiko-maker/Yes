// Load environment variables if running standalone
if (require.main === module) {
  const dotenv = require('dotenv');
  const path = require('path');
  dotenv.config({ path: path.join(__dirname, '../../.env') });
}

import { db } from "./db";

export async function addVariantsMigration() {
  console.log("Running variants migration...");

  try {
    // Check if columns already exist
    const result = await db.execute("PRAGMA table_info(products)");
    const columns = result.rows.map((row: any) => row.name);

    if (!columns.includes("parent_product_id")) {
      console.log("Adding parent_product_id column...");
      await db.execute(`ALTER TABLE products ADD COLUMN parent_product_id TEXT`);
      await db.execute(`
        CREATE INDEX IF NOT EXISTS idx_products_parent_id ON products(parent_product_id)
      `);
    }

    if (!columns.includes("color")) {
      console.log("Adding color column...");
      await db.execute(`ALTER TABLE products ADD COLUMN color TEXT`);
    }

    console.log("Variants migration completed successfully.");
  } catch (error) {
    console.error("Variants migration failed:", error);
    throw error;
  }
}

// Run if executed directly
if (require.main === module) {
  addVariantsMigration()
    .then(() => {
      console.log("Migration completed!");
      process.exit(0);
    })
    .catch((error) => {
      console.error("Migration failed:", error);
      process.exit(1);
    });
}

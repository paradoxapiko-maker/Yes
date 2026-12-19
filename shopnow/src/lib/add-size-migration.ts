if (require.main === module) {
  const dotenv = require("dotenv");
  const path = require("path");
  dotenv.config({ path: path.join(__dirname, "../../.env") });
}

import { db } from "./db";

export async function addSizeMigration() {
  console.log("Running size migration...");
  try {
    const result = await db.execute("PRAGMA table_info(products)");
    const columns = result.rows.map((r: any) => r.name as string);

    if (!columns.includes("size")) {
      console.log("Adding size column...");
      await db.execute(`ALTER TABLE products ADD COLUMN size TEXT`);
    } else {
      console.log("size column already exists, skipping.");
    }
    console.log("Size migration completed.");
  } catch (error) {
    console.error("Size migration failed:", error);
    throw error;
  }
}

if (require.main === module) {
  addSizeMigration()
    .then(() => process.exit(0))
    .catch(() => process.exit(1));
}

// Load environment variables if running standalone
if (require.main === module) {
  const dotenv = require('dotenv');
  const path = require('path');
  dotenv.config({ path: path.join(__dirname, '../../.env') });
}

import { db } from "./db";

export async function addReviewsMigration() {
  console.log("Running reviews migration...");

  try {
    // Create reviews table
    await db.execute(`
      CREATE TABLE IF NOT EXISTS reviews (
        id TEXT PRIMARY KEY,
        product_id TEXT NOT NULL,
        user_id TEXT NOT NULL,
        rating INTEGER NOT NULL CHECK(rating >= 1 AND rating <= 5),
        title TEXT,
        comment TEXT,
        verified_purchase INTEGER NOT NULL DEFAULT 0,
        helpful_count INTEGER NOT NULL DEFAULT 0,
        created_at TEXT NOT NULL DEFAULT (datetime('now')),
        updated_at TEXT NOT NULL DEFAULT (datetime('now')),
        FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
      )
    `);

    console.log("✓ Created reviews table");

    // Create review_images table for review photos
    await db.execute(`
      CREATE TABLE IF NOT EXISTS review_images (
        id TEXT PRIMARY KEY,
        review_id TEXT NOT NULL,
        url TEXT NOT NULL,
        created_at TEXT NOT NULL DEFAULT (datetime('now')),
        FOREIGN KEY (review_id) REFERENCES reviews(id) ON DELETE CASCADE
      )
    `);

    console.log("✓ Created review_images table");

    // Create indexes for better performance
    await db.execute(`
      CREATE INDEX IF NOT EXISTS idx_reviews_product_id ON reviews(product_id)
    `);

    await db.execute(`
      CREATE INDEX IF NOT EXISTS idx_reviews_user_id ON reviews(user_id)
    `);

    await db.execute(`
      CREATE INDEX IF NOT EXISTS idx_reviews_rating ON reviews(rating)
    `);

    console.log("✓ Created indexes");

    console.log("Reviews migration completed successfully.");
  } catch (error) {
    console.error("Reviews migration failed:", error);
    throw error;
  }
}

// Run if executed directly
if (require.main === module) {
  addReviewsMigration()
    .then(() => {
      console.log("Migration completed!");
      process.exit(0);
    })
    .catch((error) => {
      console.error("Migration failed:", error);
      process.exit(1);
    });
}

// Load environment variables if running standalone
if (require.main === module) {
  const dotenv = require('dotenv');
  const path = require('path');
  dotenv.config({ path: path.join(__dirname, '../../.env') });
}

import { db } from "./db";

export async function addProductImages() {
  console.log("Adding multiple images to products...");

  try {
    // Get all products
    const productsResult = await db.execute({
      sql: "SELECT id, slug FROM products",
      args: [],
    });

    for (const product of productsResult.rows) {
      const productId = product.id as string;
      const slug = product.slug as string;

      // Check how many images already exist
      const existingImages = await db.execute({
        sql: "SELECT COUNT(*) as count FROM product_images WHERE product_id = ?",
        args: [productId],
      });

      const imageCount = existingImages.rows[0].count as number;

      // Add 3 more images if only 1 exists
      if (imageCount === 1) {
        for (let i = 2; i <= 4; i++) {
          await db.execute({
            sql: `INSERT INTO product_images (id, product_id, url, alt, sort_order)
                  VALUES (?, ?, ?, ?, ?)`,
            args: [
              crypto.randomUUID(),
              productId,
              `https://picsum.photos/seed/${slug}-${i}/600/600`,
              `Product image ${i}`,
              i - 1,
            ],
          });
        }
        console.log(`✓ Added 3 images to ${slug}`);
      }
    }

    console.log("Product images added successfully!");
  } catch (error) {
    console.error("Error adding product images:", error);
    throw error;
  }
}

// Run if executed directly
if (require.main === module) {
  addProductImages()
    .then(() => {
      console.log("Images added!");
      process.exit(0);
    })
    .catch((error) => {
      console.error("Failed:", error);
      process.exit(1);
    });
}

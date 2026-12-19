// Load environment variables if running standalone
if (require.main === module) {
  const dotenv = require('dotenv');
  const path = require('path');
  dotenv.config({ path: path.join(__dirname, '../../.env') });
}

import { db } from "./db";

export async function seedVariants() {
  console.log("Seeding product variants...");

  try {
    // Find the T-shirt product
    const tshirtResult = await db.execute({
      sql: "SELECT * FROM products WHERE slug = ?",
      args: ["klassisk-bomullst-shirt"],
    });

    if (tshirtResult.rows.length > 0) {
      const tshirt = tshirtResult.rows[0];
      const tshirtId = tshirt.id as string;
      const categoryId = tshirt.category_id as string;

      // Update parent with color
      await db.execute({
        sql: "UPDATE products SET color = ? WHERE id = ?",
        args: ["Vit", tshirtId],
      });

      console.log("Creating T-shirt variants...");
      const tshirtVariants = [
        { color: "Svart", slug: "klassisk-bomullst-shirt-svart", price: 249, stock: 120 },
        { color: "Marinblå", slug: "klassisk-bomullst-shirt-marinbla", price: 249, stock: 95 },
        { color: "Grå", slug: "klassisk-bomullst-shirt-gra", price: 249, stock: 110 },
        { color: "Rosa", slug: "klassisk-bomullst-shirt-rosa", price: 249, stock: 85 },
      ];

      for (const variant of tshirtVariants) {
        const variantId = crypto.randomUUID();
        await db.execute({
          sql: `INSERT INTO products (id, name, slug, description, price, compare_price, stock, is_active, is_featured, category_id, parent_product_id, color, created_at, updated_at)
                VALUES (?, ?, ?, ?, ?, ?, ?, 1, 0, ?, ?, ?, datetime('now'), datetime('now'))`,
          args: [
            variantId,
            `Klassisk Bomullst-shirt - ${variant.color}`,
            variant.slug,
            "Tidlös t-shirt i 100% ekologisk bomull. Finns i flera färger och storlekar.",
            variant.price,
            null,
            variant.stock,
            categoryId,
            tshirtId,
            variant.color,
          ],
        });

        await db.execute({
          sql: `INSERT INTO product_images (id, product_id, url, alt, sort_order)
                VALUES (?, ?, ?, ?, 0)`,
          args: [
            crypto.randomUUID(),
            variantId,
            `https://picsum.photos/seed/${variant.slug}/400/400`,
            `Klassisk Bomullst-shirt - ${variant.color}`,
          ],
        });
      }
      console.log(`✓ Created ${tshirtVariants.length} T-shirt variants`);
    }

    // Find the Jeans product
    const jeansResult = await db.execute({
      sql: "SELECT * FROM products WHERE slug = ?",
      args: ["slim-fit-jeans"],
    });

    if (jeansResult.rows.length > 0) {
      const jeans = jeansResult.rows[0];
      const jeansId = jeans.id as string;
      const categoryId = jeans.category_id as string;

      // Update parent with color
      await db.execute({
        sql: "UPDATE products SET color = ? WHERE id = ?",
        args: ["Blå", jeansId],
      });

      console.log("Creating Jeans variants...");
      const jeansVariants = [
        { color: "Svart", slug: "slim-fit-jeans-svart", price: 699, compare_price: 899, stock: 65 },
        { color: "Ljusblå", slug: "slim-fit-jeans-ljusbla", price: 699, compare_price: 899, stock: 55 },
        { color: "Grå", slug: "slim-fit-jeans-gra", price: 699, compare_price: 899, stock: 48 },
      ];

      for (const variant of jeansVariants) {
        const variantId = crypto.randomUUID();
        await db.execute({
          sql: `INSERT INTO products (id, name, slug, description, price, compare_price, stock, is_active, is_featured, category_id, parent_product_id, color, created_at, updated_at)
                VALUES (?, ?, ?, ?, ?, ?, ?, 1, 0, ?, ?, ?, datetime('now'), datetime('now'))`,
          args: [
            variantId,
            `Slim Fit Jeans - ${variant.color}`,
            variant.slug,
            "Moderna slim fit jeans i stretch-denim för maximal komfort och stil.",
            variant.price,
            variant.compare_price,
            variant.stock,
            categoryId,
            jeansId,
            variant.color,
          ],
        });

        await db.execute({
          sql: `INSERT INTO product_images (id, product_id, url, alt, sort_order)
                VALUES (?, ?, ?, ?, 0)`,
          args: [
            crypto.randomUUID(),
            variantId,
            `https://picsum.photos/seed/${variant.slug}/400/400`,
            `Slim Fit Jeans - ${variant.color}`,
          ],
        });
      }
      console.log(`✓ Created ${jeansVariants.length} Jeans variants`);
    }

    // Find the Yoga Mat product
    const yogaResult = await db.execute({
      sql: "SELECT * FROM products WHERE slug = ?",
      args: ["yoga-matta-premium"],
    });

    if (yogaResult.rows.length > 0) {
      const yoga = yogaResult.rows[0];
      const yogaId = yoga.id as string;
      const categoryId = yoga.category_id as string;

      // Update parent with color
      await db.execute({
        sql: "UPDATE products SET color = ? WHERE id = ?",
        args: ["Lila", yogaId],
      });

      console.log("Creating Yoga Mat variants...");
      const yogaVariants = [
        { color: "Blå", slug: "yoga-matta-premium-bla", price: 449, compare_price: 599, stock: 50 },
        { color: "Rosa", slug: "yoga-matta-premium-rosa", price: 449, compare_price: 599, stock: 42 },
        { color: "Svart", slug: "yoga-matta-premium-svart", price: 449, compare_price: 599, stock: 38 },
      ];

      for (const variant of yogaVariants) {
        const variantId = crypto.randomUUID();
        await db.execute({
          sql: `INSERT INTO products (id, name, slug, description, price, compare_price, stock, is_active, is_featured, category_id, parent_product_id, color, created_at, updated_at)
                VALUES (?, ?, ?, ?, ?, ?, ?, 1, 0, ?, ?, ?, datetime('now'), datetime('now'))`,
          args: [
            variantId,
            `Yoga Matta Premium - ${variant.color}`,
            variant.slug,
            "Halkfri yogamatta i miljövänligt TPE-material. 6mm tjock för extra komfort och stöd.",
            variant.price,
            variant.compare_price,
            variant.stock,
            categoryId,
            yogaId,
            variant.color,
          ],
        });

        await db.execute({
          sql: `INSERT INTO product_images (id, product_id, url, alt, sort_order)
                VALUES (?, ?, ?, ?, 0)`,
          args: [
            crypto.randomUUID(),
            variantId,
            `https://picsum.photos/seed/${variant.slug}/400/400`,
            `Yoga Matta Premium - ${variant.color}`,
          ],
        });
      }
      console.log(`✓ Created ${yogaVariants.length} Yoga Mat variants`);
    }

    console.log("Product variants seeded successfully!");
  } catch (error) {
    console.error("Error seeding variants:", error);
    throw error;
  }
}

// Run if executed directly
if (require.main === module) {
  seedVariants()
    .then(() => {
      console.log("Seeding completed!");
      process.exit(0);
    })
    .catch((error) => {
      console.error("Seeding failed:", error);
      process.exit(1);
    });
}

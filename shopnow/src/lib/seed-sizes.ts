if (require.main === module) {
  const dotenv = require("dotenv");
  const path = require("path");
  dotenv.config({ path: path.join(__dirname, "../../.env") });
}

import { db } from "./db";

/*
 * Lägger till storleksvarianter för kläder/skor.
 * Strategi:
 *  - Produkter med color-varianter (t-shirt, jeans) → S, M, L, XL per färgvariant
 *  - Yogamatta → One Size
 *  - Övriga kläder → S, M, L, XL
 *  - Skor → 38–43
 */

const CLOTHES_SIZES = ["S", "M", "L", "XL"];
const SHOE_SIZES   = ["38", "39", "40", "41", "42", "43"];

async function seedSizes() {
  console.log("Seeding sizes...");

  // Hämta alla produkter (inklusive varianter)
  const { rows } = await db.execute(`
    SELECT p.*, c.slug as cat_slug
    FROM products p
    LEFT JOIN categories c ON p.category_id = c.id
    WHERE p.is_active = 1
  `);

  let updated = 0;

  for (const row of rows) {
    const catSlug = (row.cat_slug as string | null) ?? "";
    const existing = row.size as string | null;
    if (existing) continue; // redan satt

    let size: string | null = null;

    if (catSlug === "klader" || catSlug === "sport") {
      // Tilldela storlekarna cykliskt baserat på index (för variation i datan)
      const idx = updated % CLOTHES_SIZES.length;
      size = CLOTHES_SIZES[idx];
    } else if (catSlug === "skor") {
      const idx = updated % SHOE_SIZES.length;
      size = SHOE_SIZES[idx];
    } else {
      continue; // elektronik, hem-kok, etc. — inga storlekar
    }

    await db.execute({
      sql: "UPDATE products SET size = ? WHERE id = ?",
      args: [size, row.id as string],
    });
    updated++;
  }

  console.log(`Updated ${updated} products with sizes.`);

  // Sätt storlekar på T-shirt och jeans varianter mer strukturerat
  const { rows: variants } = await db.execute(`
    SELECT p.id, p.slug, p.parent_product_id, c.slug as cat_slug
    FROM products p
    LEFT JOIN categories c ON p.category_id = c.id
    WHERE p.parent_product_id IS NOT NULL AND p.is_active = 1
  `);

  // Grupp per parent
  const byParent: Record<string, string[]> = {};
  for (const v of variants) {
    const pid = v.parent_product_id as string;
    if (!byParent[pid]) byParent[pid] = [];
    byParent[pid].push(v.id as string);
  }

  for (const [, ids] of Object.entries(byParent)) {
    for (let i = 0; i < ids.length; i++) {
      const catRow = variants.find(v => v.id === ids[i]);
      const catSlug = (catRow?.cat_slug as string | null) ?? "";
      const sizeList = catSlug === "skor" ? SHOE_SIZES : CLOTHES_SIZES;
      const size = sizeList[i % sizeList.length];
      await db.execute({
        sql: "UPDATE products SET size = ? WHERE id = ?",
        args: [size, ids[i]],
      });
    }
  }

  console.log("Sizes seeded successfully.");
}

seedSizes()
  .then(() => process.exit(0))
  .catch((e) => { console.error(e); process.exit(1); });

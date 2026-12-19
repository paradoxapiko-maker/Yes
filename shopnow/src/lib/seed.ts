import { db } from "./db";

export async function seed() {
  console.log("Seeding database...");

  // Check if already seeded
  const existing = await db.execute("SELECT COUNT(*) as count FROM categories");
  const count = existing.rows[0].count as number;
  if (count > 0) {
    console.log("Database already seeded, skipping.");
    return;
  }

  // Categories
  const categories = [
    {
      id: crypto.randomUUID(),
      name: "Elektronik",
      slug: "elektronik",
      description: "Senaste inom elektronik och teknik",
      image: "https://picsum.photos/seed/elektronik/400/400",
      icon: "Laptop",
      sort_order: 1,
    },
    {
      id: crypto.randomUUID(),
      name: "Kläder",
      slug: "klader",
      description: "Mode och kläder för alla tillfällen",
      image: "https://picsum.photos/seed/klader/400/400",
      icon: "Shirt",
      sort_order: 2,
    },
    {
      id: crypto.randomUUID(),
      name: "Hem & Kök",
      slug: "hem-kok",
      description: "Allt du behöver för hemmet",
      image: "https://picsum.photos/seed/hem-kok/400/400",
      icon: "Home",
      sort_order: 3,
    },
    {
      id: crypto.randomUUID(),
      name: "Sport",
      slug: "sport",
      description: "Sportutrustning och träningskläder",
      image: "https://picsum.photos/seed/sport/400/400",
      icon: "Dumbbell",
      sort_order: 4,
    },
  ];

  for (const cat of categories) {
    await db.execute({
      sql: `INSERT OR IGNORE INTO categories (id, name, slug, description, image, icon, is_active, sort_order)
            VALUES (?, ?, ?, ?, ?, ?, 1, ?)`,
      args: [cat.id, cat.name, cat.slug, cat.description, cat.image, cat.icon, cat.sort_order],
    });
  }

  console.log("Categories seeded.");

  // Products
  const products = [
    // Electronics
    {
      id: crypto.randomUUID(),
      name: "Trådlösa Hörlurar Pro",
      slug: "tradlosa-horlurar-pro",
      description:
        "Upplev kristallklart ljud med våra trådlösa hörlurar. Aktiv brusreducering och 30 timmars batteritid.",
      price: 1299,
      compare_price: 1799,
      stock: 45,
      is_featured: 1,
      category_slug: "elektronik",
      color: "Svart",
      parent_product_id: null,
    },
    {
      id: crypto.randomUUID(),
      name: "Smart Watch Elite",
      slug: "smart-watch-elite",
      description:
        "Håll koll på din hälsa och notifikationer med denna eleganta smartklocka. GPS, puls och sömnspårning.",
      price: 2499,
      compare_price: 3299,
      stock: 23,
      is_featured: 1,
      category_slug: "elektronik",
      color: "Silver",
      parent_product_id: null,
    },
    // Clothing - with variants
    {
      id: crypto.randomUUID(),
      name: "Klassisk Bomullst-shirt",
      slug: "klassisk-bomullst-shirt",
      description:
        "Tidlös t-shirt i 100% ekologisk bomull. Finns i flera färger och storlekar.",
      price: 249,
      compare_price: null,
      stock: 150,
      is_featured: 0,
      category_slug: "klader",
      color: "Vit",
      parent_product_id: null,
    },
    {
      id: crypto.randomUUID(),
      name: "Slim Fit Jeans",
      slug: "slim-fit-jeans",
      description:
        "Moderna slim fit jeans i stretch-denim för maximal komfort och stil.",
      price: 699,
      compare_price: 899,
      stock: 80,
      is_featured: 1,
      category_slug: "klader",
      color: "Blå",
      parent_product_id: null,
    },
    // Home & Kitchen
    {
      id: crypto.randomUUID(),
      name: "Automatisk Kaffemaskin",
      slug: "automatisk-kaffemaskin",
      description:
        "Brygga perfekt kaffe varje gång. Inbyggd kvarn, mjölkskummare och touchskärm.",
      price: 3999,
      compare_price: 4999,
      stock: 15,
      is_featured: 1,
      category_slug: "hem-kok",
      color: null,
      parent_product_id: null,
    },
    {
      id: crypto.randomUUID(),
      name: "Premium Knivset 6-delar",
      slug: "premium-knivset-6-delar",
      description:
        "Professionellt knivset i rostfritt stål. Inklusive kockkniv, brödkniv, filékniv och mer.",
      price: 1199,
      compare_price: 1599,
      stock: 32,
      is_featured: 0,
      category_slug: "hem-kok",
      color: null,
      parent_product_id: null,
    },
    // Sports
    {
      id: crypto.randomUUID(),
      name: "Yoga Matta Premium",
      slug: "yoga-matta-premium",
      description:
        "Halkfri yogamatta i miljövänligt TPE-material. 6mm tjock för extra komfort och stöd.",
      price: 449,
      compare_price: 599,
      stock: 60,
      is_featured: 0,
      category_slug: "sport",
      color: "Lila",
      parent_product_id: null,
    },
    {
      id: crypto.randomUUID(),
      name: "Löparskor Ultra Light",
      slug: "loparskor-ultra-light",
      description:
        "Ultralätta löparskor med dämpningsteknologi. Perfekta för både träning och tävling.",
      price: 1599,
      compare_price: 1999,
      stock: 40,
      is_featured: 1,
      category_slug: "sport",
      color: "Röd",
      parent_product_id: null,
    },
  ];

  // Fetch category IDs
  const catRows = await db.execute("SELECT id, slug FROM categories");
  const catMap: Record<string, string> = {};
  for (const row of catRows.rows) {
    catMap[row.slug as string] = row.id as string;
  }

  // Store product IDs for creating variants
  const productIdMap: Record<string, string> = {};

  for (const product of products) {
    const categoryId = catMap[product.category_slug];
    if (!categoryId) continue;

    await db.execute({
      sql: `INSERT OR IGNORE INTO products (id, name, slug, description, price, compare_price, stock, is_active, is_featured, category_id, parent_product_id, color)
            VALUES (?, ?, ?, ?, ?, ?, ?, 1, ?, ?, ?, ?)`,
      args: [
        product.id,
        product.name,
        product.slug,
        product.description,
        product.price,
        product.compare_price,
        product.stock,
        product.is_featured,
        categoryId,
        product.parent_product_id,
        product.color,
      ],
    });

    productIdMap[product.slug] = product.id;

    // Add product image
    await db.execute({
      sql: `INSERT OR IGNORE INTO product_images (id, product_id, url, alt, sort_order)
            VALUES (?, ?, ?, ?, 0)`,
      args: [
        crypto.randomUUID(),
        product.id,
        `https://picsum.photos/seed/${product.slug}/400/400`,
        product.name,
      ],
    });
  }

  // Add color variants for T-shirt
  const tshirtParentId = productIdMap["klassisk-bomullst-shirt"];
  const tshirtCategoryId = catMap["klader"];
  
  if (tshirtParentId && tshirtCategoryId) {
    const tshirtVariants = [
      { color: "Svart", slug: "klassisk-bomullst-shirt-svart", price: 249, stock: 120 },
      { color: "Marinblå", slug: "klassisk-bomullst-shirt-marinbla", price: 249, stock: 95 },
      { color: "Grå", slug: "klassisk-bomullst-shirt-gra", price: 249, stock: 110 },
      { color: "Rosa", slug: "klassisk-bomullst-shirt-rosa", price: 249, stock: 85 },
    ];

    for (const variant of tshirtVariants) {
      const variantId = crypto.randomUUID();
      await db.execute({
        sql: `INSERT OR IGNORE INTO products (id, name, slug, description, price, compare_price, stock, is_active, is_featured, category_id, parent_product_id, color)
              VALUES (?, ?, ?, ?, ?, ?, ?, 1, 0, ?, ?, ?)`,
        args: [
          variantId,
          `Klassisk Bomullst-shirt - ${variant.color}`,
          variant.slug,
          "Tidlös t-shirt i 100% ekologisk bomull. Finns i flera färger och storlekar.",
          variant.price,
          null,
          variant.stock,
          tshirtCategoryId,
          tshirtParentId,
          variant.color,
        ],
      });

      await db.execute({
        sql: `INSERT OR IGNORE INTO product_images (id, product_id, url, alt, sort_order)
              VALUES (?, ?, ?, ?, 0)`,
        args: [
          crypto.randomUUID(),
          variantId,
          `https://picsum.photos/seed/${variant.slug}/400/400`,
          `Klassisk Bomullst-shirt - ${variant.color}`,
        ],
      });
    }
  }

  // Add color variants for Jeans
  const jeansParentId = productIdMap["slim-fit-jeans"];
  
  if (jeansParentId && tshirtCategoryId) {
    const jeansVariants = [
      { color: "Svart", slug: "slim-fit-jeans-svart", price: 699, compare_price: 899, stock: 65 },
      { color: "Ljusblå", slug: "slim-fit-jeans-ljusbla", price: 699, compare_price: 899, stock: 55 },
      { color: "Grå", slug: "slim-fit-jeans-gra", price: 699, compare_price: 899, stock: 48 },
    ];

    for (const variant of jeansVariants) {
      const variantId = crypto.randomUUID();
      await db.execute({
        sql: `INSERT OR IGNORE INTO products (id, name, slug, description, price, compare_price, stock, is_active, is_featured, category_id, parent_product_id, color)
              VALUES (?, ?, ?, ?, ?, ?, ?, 1, 0, ?, ?, ?)`,
        args: [
          variantId,
          `Slim Fit Jeans - ${variant.color}`,
          variant.slug,
          "Moderna slim fit jeans i stretch-denim för maximal komfort och stil.",
          variant.price,
          variant.compare_price,
          variant.stock,
          tshirtCategoryId,
          jeansParentId,
          variant.color,
        ],
      });

      await db.execute({
        sql: `INSERT OR IGNORE INTO product_images (id, product_id, url, alt, sort_order)
              VALUES (?, ?, ?, ?, 0)`,
        args: [
          crypto.randomUUID(),
          variantId,
          `https://picsum.photos/seed/${variant.slug}/400/400`,
          `Slim Fit Jeans - ${variant.color}`,
        ],
      });
    }
  }

  // Add color variants for Yoga Mat
  const yogaParentId = productIdMap["yoga-matta-premium"];
  const sportCategoryId = catMap["sport"];
  
  if (yogaParentId && sportCategoryId) {
    const yogaVariants = [
      { color: "Blå", slug: "yoga-matta-premium-bla", price: 449, compare_price: 599, stock: 50 },
      { color: "Rosa", slug: "yoga-matta-premium-rosa", price: 449, compare_price: 599, stock: 42 },
      { color: "Svart", slug: "yoga-matta-premium-svart", price: 449, compare_price: 599, stock: 38 },
    ];

    for (const variant of yogaVariants) {
      const variantId = crypto.randomUUID();
      await db.execute({
        sql: `INSERT OR IGNORE INTO products (id, name, slug, description, price, compare_price, stock, is_active, is_featured, category_id, parent_product_id, color)
              VALUES (?, ?, ?, ?, ?, ?, ?, 1, 0, ?, ?, ?)`,
        args: [
          variantId,
          `Yoga Matta Premium - ${variant.color}`,
          variant.slug,
          "Halkfri yogamatta i miljövänligt TPE-material. 6mm tjock för extra komfort och stöd.",
          variant.price,
          variant.compare_price,
          variant.stock,
          sportCategoryId,
          yogaParentId,
          variant.color,
        ],
      });

      await db.execute({
        sql: `INSERT OR IGNORE INTO product_images (id, product_id, url, alt, sort_order)
              VALUES (?, ?, ?, ?, 0)`,
        args: [
          crypto.randomUUID(),
          variantId,
          `https://picsum.photos/seed/${variant.slug}/400/400`,
          `Yoga Matta Premium - ${variant.color}`,
        ],
      });
    }
  }

  console.log("Products seeded.");
  console.log("Database seeding completed successfully.");
}

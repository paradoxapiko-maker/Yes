// Load environment variables if running standalone
if (require.main === module) {
  const dotenv = require('dotenv');
  const path = require('path');
  dotenv.config({ path: path.join(__dirname, '../../.env') });
}

import { db } from "./db";

export async function seedReviews() {
  console.log("Seeding reviews...");

  try {
    // Check if we have any users
    const usersResult = await db.execute({
      sql: "SELECT id FROM users LIMIT 1",
      args: [],
    });

    let demoUserId: string;

    // Create a demo user if none exists
    if (usersResult.rows.length === 0) {
      demoUserId = crypto.randomUUID();
      await db.execute({
        sql: `INSERT INTO users (id, name, email, role, created_at, updated_at)
              VALUES (?, ?, ?, ?, datetime('now'), datetime('now'))`,
        args: [demoUserId, "Anna Andersson", "anna@example.com", "USER"],
      });
      console.log("✓ Created demo user");
    } else {
      demoUserId = usersResult.rows[0].id as string;
    }

    // Get some products
    const productsResult = await db.execute({
      sql: "SELECT id, name FROM products WHERE parent_product_id IS NULL LIMIT 5",
      args: [],
    });

    if (productsResult.rows.length === 0) {
      console.log("No products found. Skipping review seeding.");
      return;
    }

    const reviewTemplates = [
      {
        rating: 5,
        title: "Fantastisk produkt!",
        comment: "Jag är supernöjd med mitt köp. Produkten överträffade mina förväntningar och kvaliteten är toppklass. Rekommenderar starkt!",
        verified: 1,
      },
      {
        rating: 4,
        title: "Bra men kan förbättras",
        comment: "Generellt sett en bra produkt med hög kvalitet. Dock kunde leveranstiden varit snabbare. Men jag är nöjd med mitt köp!",
        verified: 1,
      },
      {
        rating: 5,
        title: "Perfekt!",
        comment: "Exakt vad jag letade efter. Snabb leverans och produkten ser precis ut som på bilderna. Mycket nöjd!",
        verified: 1,
      },
      {
        rating: 3,
        title: "OK produkt",
        comment: "Det är okej för priset. Inte fantastisk men inte dålig heller. Funkar för mig.",
        verified: 0,
      },
      {
        rating: 5,
        title: "Älskar den!",
        comment: "Så nöjd med mitt köp! Kvaliteten är mycket bättre än förväntat och passar perfekt. Kommer definitivt handla här igen.",
        verified: 1,
      },
    ];

    const additionalNames = [
      "Emma Eriksson",
      "Lars Larsson",
      "Maria Nilsson",
      "Johan Johansson",
      "Sara Svensson",
    ];

    for (let i = 0; i < productsResult.rows.length; i++) {
      const product = productsResult.rows[i];
      const productId = product.id as string;
      const numReviews = Math.floor(Math.random() * 3) + 2; // 2-4 reviews per product

      for (let j = 0; j < numReviews; j++) {
        const template = reviewTemplates[Math.floor(Math.random() * reviewTemplates.length)];
        
        // Create a user for this review with unique email
        const reviewUserId = crypto.randomUUID();
        const userName = additionalNames[Math.floor(Math.random() * additionalNames.length)];
        const uniqueEmail = `${userName.toLowerCase().replace(' ', '.')}.${Date.now()}.${j}@example.com`;
        
        await db.execute({
          sql: `INSERT INTO users (id, name, email, role, created_at, updated_at)
                VALUES (?, ?, ?, ?, datetime('now'), datetime('now'))`,
          args: [reviewUserId, userName, uniqueEmail, "USER"],
        });

        // Create review
        const reviewId = crypto.randomUUID();
        const daysAgo = Math.floor(Math.random() * 90); // Random date within last 90 days
        
        await db.execute({
          sql: `INSERT INTO reviews (id, product_id, user_id, rating, title, comment, verified_purchase, helpful_count, created_at, updated_at)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, datetime('now', '-${daysAgo} days'), datetime('now', '-${daysAgo} days'))`,
          args: [
            reviewId,
            productId,
            reviewUserId,
            template.rating,
            template.title,
            template.comment,
            template.verified,
            Math.floor(Math.random() * 15), // Random helpful count 0-14
          ],
        });
      }

      console.log(`✓ Added ${numReviews} reviews to ${product.name}`);
    }

    console.log("Reviews seeded successfully!");
  } catch (error) {
    console.error("Error seeding reviews:", error);
    throw error;
  }
}

// Run if executed directly
if (require.main === module) {
  seedReviews()
    .then(() => {
      console.log("Seeding completed!");
      process.exit(0);
    })
    .catch((error) => {
      console.error("Seeding failed:", error);
      process.exit(1);
    });
}

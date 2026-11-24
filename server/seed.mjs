import mysql from "mysql2/promise";
import dotenv from "dotenv";
dotenv.config();

async function seed() {
  const connection = await mysql.createConnection(process.env.DATABASE_URL);

  const categories = [
    { name: "TMA (Tutor Marked Assignments)", slug: "tma", description: "Complete solved TMA assignments for NIOS students", sortOrder: 1 },
    { name: "Solved Papers", slug: "solved-papers", description: "Previous year solved question papers with detailed answers", sortOrder: 2 },
    { name: "Guess Papers", slug: "guess-papers", description: "Expected questions and guess papers for upcoming exams", sortOrder: 3 },
    { name: "Study Materials", slug: "study-materials", description: "Comprehensive study notes and materials", sortOrder: 4 },
  ];

  console.log("Seeding categories...");
  for (const cat of categories) {
    await connection.execute(
      `INSERT IGNORE INTO categories (name, slug, description, sortOrder) VALUES (?, ?, ?, ?)`,
      [cat.name, cat.slug, cat.description, cat.sortOrder]
    );
  }

  const [catRows] = await connection.execute(`SELECT id, slug FROM categories`);
  const catMap = {};
  for (const row of catRows) {
    catMap[row.slug] = row.id;
  }

  const class10Subjects = ["Hindi", "English", "Mathematics", "Science & Technology", "Social Science", "Business Studies", "Home Science", "Psychology", "Data Entry Operations"];
  const class12Subjects = ["Physics", "Chemistry", "Biology", "History", "Political Science", "Geography", "Economics", "Accountancy", "Sociology"];
  const materialTypes = ["TMA", "Solved Papers", "Guess Papers", "Notes"];

  function slugify(text) {
    return text.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
  }

  const prices = { "TMA": "149.00", "Solved Papers": "199.00", "Guess Papers": "99.00", "Notes": "249.00" };
  const originalPrices = { "TMA": "299.00", "Solved Papers": "399.00", "Guess Papers": "199.00", "Notes": "499.00" };
  const catSlugs = { "TMA": "tma", "Solved Papers": "solved-papers", "Guess Papers": "guess-papers", "Notes": "study-materials" };

  console.log("Seeding products...");
  let productCount = 0;
  for (const classLevel of ["10th", "12th"]) {
      const subjects = classLevel === "10th" ? class10Subjects : class12Subjects;
      for (const subject of subjects) {
        for (const materialType of materialTypes) {
        const session = materialType === "TMA" ? "2026-2027" : "2026";
        const title = `NIOS Class ${classLevel} ${subject} - ${materialType} ${session}`;
        const slug = slugify(`nios-class-${classLevel}-${subject}-${materialType}-${session}`);
        const description = `Complete ${materialType} for NIOS Class ${classLevel} ${subject}. Prepared by expert teachers with detailed explanations and solutions. Updated for ${session} session.`;
        const categoryId = catMap[catSlugs[materialType]] || 1;
        const isFeatured = productCount < 8;

        await connection.execute(
          `INSERT IGNORE INTO products (title, slug, description, price, originalPrice, categoryId, classLevel, subject, materialType, downloadLimit, isActive, isFeatured) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [title, slug, description, prices[materialType], originalPrices[materialType], categoryId, classLevel, subject, materialType, 5, true, isFeatured]
        );
        productCount++;
      }
    }
  }

  // Seed coupons
  console.log("Seeding coupons...");
  await connection.execute(
    `INSERT IGNORE INTO coupons (code, discountType, discountValue, minOrderAmount, maxUses, isActive) VALUES (?, ?, ?, ?, ?, ?)`,
    ["WELCOME10", "percentage", "10.00", "100.00", 1000, true]
  );
  await connection.execute(
    `INSERT IGNORE INTO coupons (code, discountType, discountValue, minOrderAmount, maxUses, isActive) VALUES (?, ?, ?, ?, ?, ?)`,
    ["FLAT50", "fixed", "50.00", "200.00", 500, true]
  );

  console.log(`Seeded ${categories.length} categories and ${productCount} products.`);
  await connection.end();
  process.exit(0);
}

seed().catch(e => { console.error(e); process.exit(1); });

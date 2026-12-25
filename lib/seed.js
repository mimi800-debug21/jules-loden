import { client, initializeDb } from './db.js';

export const CATALOG = [
  {
    name: 'Kaffee & Tee',
    description: 'Kaffee, Tee und Getränkepulver zum Anrühren',
    products: [
      { name: 'Ovomaltine Klassiker', price: 9.49, description: 'Malz- und Kakaogetränkepulver, 500 g Dose', tags: 'Ovomaltine, Kakao' },
      { name: 'Kaba Kakaogetränk', price: 4.99, description: 'Kakaohaltiges Getränkepulver, 500 g', tags: 'Kaba, Kakao' },
      { name: 'Nestlé Nesquik Kakao', price: 4.79, description: 'Kakaopulver für Milch, 500 g', tags: 'Nestlé, Kakao' },
      { name: 'Tanner Kakao Express', price: 3.29, description: 'Instant-Kakaogetränk, 400 g Dose', tags: 'Tanner, Kakao' },
      { name: 'Teekanne Ostfriesen Gold', price: 9.49, description: 'Kräftiger schwarzer Tee, loser Blatttee, 500 g', tags: 'Teekanne, schwarzer Tee' },
      { name: 'Gala Kaffee', price: 6.99, description: 'Gemahlener Röstkaffee, 500 g', tags: 'Kaffee, geröstet' },
      { name: 'Tchibo Kaffee', price: 8.49, description: 'Gemahlener Röstkaffee, 500 g', tags: 'Tchibo, Kaffee' },
    ],
  },
  {
    name: 'Frühstück & Vorrat',
    description: 'Butter, Aufstriche, Müsli und Vorrat für die Küche',
    products: [
      { name: 'Kerrygold Original Irisch Butter', price: 2.79, description: 'Irische Butter aus frischer Weidemilch, 250 g', tags: 'Kerrygold, Butter, Irland' },
      { name: 'Nutella', price: 0.99, description: 'Haselnuss-Aufstrich im kleinen Glas, 25 g', tags: 'Ferrero, Aufstrich' },
      { name: 'Kölln Müsli Schoko', price: 3.49, description: 'Schoko-Müsli, 600 g', tags: 'Kölln, Müsli' },
      { name: 'Bad Reichenhaller Marken Jodsalz', price: 1.19, description: 'Speisesalz mit Jod, 500 g', tags: 'Bad Reichenhaller, Salz' },
      { name: 'Bad Reichenhaller Alpen Jodsalz', price: 1.39, description: 'Alpen-Speisesalz mit Jod, 500 g', tags: 'Bad Reichenhaller, Salz' },
      { name: 'Blütenhonig', price: 5.99, description: 'Deutscher Blütenhonig, 500 g Glas', tags: 'Honig, Brotaufstrich' },
      { name: 'Leicht & Cross Knäckebrot', price: 1.69, description: 'Knuspriges Knäckebrot, 250 g', tags: 'Leicht & Cross, Knäckebrot' },
      { name: 'Corn Flakes', price: 2.29, description: 'Knusprige Cornflakes, 500 g', tags: 'Frühstück, Cornflakes' },
      { name: 'Spiralnudeln', price: 1.49, description: 'Hartweizennudeln, 500 g', tags: 'Nudeln, Vorrat' },
      { name: 'Gazi Grill- und Pfannenkäse', price: 3.49, description: 'Original griechischer Grill- und Pfannenkäse, 200 g', tags: 'Gazi, Käse, Griechenland' },
      { name: 'iglo Rahm-Spinat', price: 2.49, description: 'Rahm-Spinat, 450 g', tags: 'iglo, Spinat' },
      { name: 'Nestlé Cini Minis', price: 3.79, description: 'Knusprige Frühstücksflocken mit Zimtgeschmack, 375 g', tags: 'Nestlé, Frühstück' },
      { name: 'Diamant Zucker', price: 1.29, description: 'Raffinierter Haushaltszucker, 1 kg', tags: 'Zucker, Vorrat' },
    ],
  },
  {
    name: 'Getränke',
    description: 'Milch, Saft und Durstlöscher',
    products: [
      { name: 'Apfelsaft naturtrüb', price: 4.29, description: 'Naturtrüber Apfelsaft in der Glasflasche, 1 l', tags: 'Apfelsaft, Saft' },
      { name: 'Milbona Haltbare Vollmilch 3,5 %', price: 1.19, description: 'H-Vollmilch, 1 l', tags: 'Milch, Vollmilch' },
      { name: 'Landliebe Milch Vanille', price: 1.29, description: 'Vanille-Milchmischgetränk, 500 ml', tags: 'Landliebe, Milch' },
      { name: 'Landliebe Milch Schoko', price: 1.29, description: 'Schoko-Milchmischgetränk, 500 ml', tags: 'Landliebe, Milch' },
      { name: 'Kölln Smelk Haferdrink Classic', price: 2.29, description: 'Pflanzlicher Haferdrink, 1 l', tags: 'Kölln, Haferdrink, vegan' },
    ],
  },
  {
    name: 'Süßes & Snacks',
    description: 'Kekse, Schokolade, Pralinen und Bonbons für zwischendurch',
    products: [
      { name: 'Lindt Edelbitter Schokolade', price: 2.49, description: 'Feine Edelbitterschokolade, 100 g Tafel', tags: 'Lindt, Schokolade' },
      { name: 'Toffifee', price: 1.99, description: 'Haselnuss-Karamell-Spezialität, 125 g', tags: 'Toffifee, Süßes' },
      { name: 'Leibniz Butterkeks', price: 1.89, description: 'Klassischer Butterkeks, 200 g', tags: 'Bahlsen, Keks' },
      { name: 'Hitschies Kaubonbons', price: 1.69, description: 'Fruchtige Kaubonbons, 150 g', tags: 'Hitschies, Bonbons' },
      { name: 'Caramell-Köpfe Toffee Caramel', price: 1.79, description: 'Weiche Karamellbonbons', tags: 'Bonbons, Karamell' },
      { name: 'Törööö! Waffelgebäck', price: 2.29, description: 'Gefüllte Waffeln mit Schokocreme', tags: 'Waffeln, Gebäck' },
      { name: 'Eis Zauber', price: 1.99, description: 'Instant-Eiscremepulver, 100 g Beutel', tags: 'Eiscreme, Dessert' },
    ],
  },
  {
    name: 'Haushalt',
    description: 'Waschmittel und Pflege für Zuhause',
    products: [
      { name: 'Ariel Actilift Colorwaschmittel', price: 5.99, description: 'Colorwaschmittel Pulver, 20 Waschladungen', tags: 'Ariel, Colorwaschmittel' },
      { name: 'Ariel Actilift Vollwaschmittel', price: 5.99, description: 'Vollwaschmittel Pulver, 20 Waschladungen', tags: 'Ariel, Vollwaschmittel' },
      { name: 'Persil Waschmittel', price: 5.49, description: 'Vollwaschmittel Pulver, 20 Waschladungen', tags: 'Persil, Waschmittel' },
      { name: 'Maga Waschmittel XXL', price: 4.99, description: 'Colorwaschmittel im Vorteilspack', tags: 'Maga, Waschmittel' },
    ],
  },
  {
    name: 'Pflege',
    description: 'Seife und Cremes für Gesicht und Hände',
    products: [
      { name: 'Nivea Creme', price: 3.49, description: 'Klassische Pflegecreme, 150 ml Dose', tags: 'Nivea, Creme' },
      { name: 'Nivea Creme Soft Pflegeseife', price: 1.45, description: 'Pflegeseife mit Mandelöl, 90 g', tags: 'Nivea, Seife' },
    ],
  },
];

/**
 * Add missing Jules Loden categories and products to the database.
 * Existing rows and the admin's category order stay untouched.
 */
export async function seedDatabase() {
  await initializeDb();

  const categoryRows = await client.execute('SELECT id, name FROM categories');
  const categoryIds = {};
  for (const row of categoryRows.rows) {
    categoryIds[row.name] = Number(row.id);
  }

  const sortRow = await client.execute('SELECT COALESCE(MAX(sort_order), -1) AS max_sort FROM categories');
  let nextSort = Number(sortRow.rows[0].max_sort) + 1;

  const productStatements = [];
  for (const category of CATALOG) {
    let categoryId = categoryIds[category.name];
    if (categoryId == null) {
      const result = await client.execute({
        sql: 'INSERT INTO categories (name, description, sort_order) VALUES (?, ?, ?)',
        args: [category.name, category.description, nextSort],
      });
      nextSort += 1;
      categoryId = Number(result.lastInsertRowid);
    } else {
      await client.execute({
        sql: 'UPDATE categories SET description = ? WHERE id = ?',
        args: [category.description, categoryId],
      });
    }

    for (const product of category.products) {
      productStatements.push({
        sql: 'INSERT INTO products (name, price, description, tags, category_id) VALUES (?, ?, ?, ?, ?)',
        args: [product.name, product.price, product.description, product.tags, categoryId],
      });
    }
  }

  const existing = await client.execute('SELECT name FROM products');
  const existingNames = new Set(existing.rows.map((row) => row.name));
  const missing = productStatements.filter((statement) => !existingNames.has(statement.args[0]));

  if (missing.length > 0) {
    await client.batch(missing, 'write');
  }

  console.log(
    `Catalog ready: ${CATALOG.length} categories, ${missing.length} new products added, ${existingNames.size} already present.`
  );
}

// Run the seeding function if this file is executed directly
if (process.argv[1] && process.argv[1].endsWith('seed.js')) {
  seedDatabase().then(
    () => process.exit(0),
    (error) => {
      console.error('Error seeding database:', error);
      process.exit(1);
    }
  );
}

import { client, initializeDb } from './db.js';

// Main products: the sweets and little treasures from the wooden boxes.
// This category must always sit at the top of every page.
export const MAIN_CATEGORY = 'Bestsellers';

// Old name of the main category. Existing databases are renamed in place.
const LEGACY_MAIN_CATEGORIES = ['Aus der Holzkiste'];

export const CATALOG = [
  {
    name: MAIN_CATEGORY,
    description: 'Unsere Bestseller: Süßes und kleine Schätze zum Mitnehmen',
    products: [
      { name: 'Tic Tac Mint', price: 1.29, description: 'Dragees mit Minzgeschmack, 18 g', tags: 'tic tac, Minze, Dragees' },
      { name: 'Tic Tac Orange', price: 1.29, description: 'Dragees mit Orangengeschmack, 18 g', tags: 'tic tac, Orange, Dragees' },
      { name: 'HARIBO Goldbären', price: 1.39, description: 'Fruchtgummi Goldbären, 100 g Beutel', tags: 'HARIBO, Goldbären, Fruchtgummi' },
      { name: 'Mentos Fruit', price: 0.99, description: 'Kaubonbons mit Fruchtgeschmack, 38 g Rolle', tags: 'Mentos, Kaubonbons, Frucht' },
      { name: 'Mentos Strawberry', price: 0.99, description: 'Kaubonbons mit Erdbeergeschmack, 38 g Rolle', tags: 'Mentos, Kaubonbons, Erdbeere' },
      { name: 'Trolli Weihnachtsmischung', price: 1.49, description: 'Weihnachtlicher Fruchtgummi-Mix, 100 g Beutel', tags: 'Trolli, Weihnachten, Fruchtgummi' },
      { name: 'Fruchtwürfel Mischung', price: 1.29, description: 'Fruchtige Kaubonbons, einzeln verpackt: Himbeer, Zitrone, Orange, Kirsche und Erdbeer', tags: 'Fruchtwürfel, Bonbons, Fruchtmischung' },
      { name: 'Holz-Christbaumanhänger', price: 2.49, description: 'Handbemalte Holzkugeln mit Weihnachtsmotiv, 2 Stück', tags: 'Weihnachten, Holz, Anhänger' },
    ],
  },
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
      { name: 'Teekanne Heiße Liebe', price: 2.79, description: 'Früchtetee, 20 Teebeutel', tags: 'Teekanne, Früchtetee' },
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
      { name: 'Nestlé Cookie Crisp', price: 3.79, description: 'Knusprige Frühstücksflocken mit Schokogeschmack, 375 g', tags: 'Nestlé, Cookie Crisp, Frühstück' },
      { name: 'Nestlé Nesquik Knusper-Frühstück', price: 3.79, description: 'Knusprige Frühstücksflocken mit Kakaogeschmack, 375 g', tags: 'Nestlé, Nesquik, Frühstück' },
      { name: 'Dr. Oetker Caramelköpfli Flan Caramel', price: 1.19, description: 'Dessertpulver für Flan Caramel', tags: 'Dr. Oetker, Karamell, Dessert' },
      { name: 'Dr. Oetker Gelierzucker für Erdbeer-Konfitüre', price: 1.49, description: 'Gelier-Zucker für Erdbeer-Konfitüre, für 1000 g Erdbeeren', tags: 'Dr. Oetker, Gelierzucker, Erdbeer' },
      { name: 'Diamant Gelierzucker', price: 1.39, description: 'Gelierzucker zum Einkochen von Früchten, 500 g', tags: 'Diamant, Gelierzucker' },
      { name: 'Leicht & Cross Goldweizen', price: 1.79, description: 'Knusperbrot aus Goldweizen, 250 g', tags: 'Leicht & Cross, Goldweizen, Knäckebrot' },
      { name: 'Alpenhain Mozzarella Sticks', price: 3.49, description: 'Paniertes Mozzarella-Stäbchen zum Knuspern', tags: 'Alpenhain, Mozzarella, Snack' },
      { name: 'Costa Lachs Lasagne', price: 4.99, description: 'Lachs-Lasagne mit Blattspinat, tiefgekühlt', tags: 'Costa, Lachs, Lasagne' },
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
      { name: 'Kölln Smelk Haferdrink + Calcium', price: 2.29, description: 'Pflanzlicher Haferdrink mit Calcium, laktosefrei, 1 l', tags: 'Kölln, Haferdrink, Calcium' },
      { name: 'Kinderpunsch', price: 1.49, description: 'Alkoholfreier Früchtepunsch, 0,33 l Flasche', tags: 'Kinderpunsch, Punsch, alkoholfrei' },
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
      { name: "Storck Dickmann's Schoko Strolche", price: 4.49, description: 'Mini-Schokoküsse in der Dose', tags: "Storck, Dickmann's, Schoko Strolche" },
      { name: 'Törööö! Himbeer-Joghurt-Sahne-Torte', price: 2.29, description: 'Backmischung für eine Himbeer-Joghurt-Sahne-Torte, 500 g', tags: 'Törööö, Torte, Himbeer' },
      { name: 'Törööö! Erdbeer-Schoko-Sahne-Torte', price: 2.29, description: 'Backmischung für eine Erdbeer-Schoko-Sahne-Torte, 500 g', tags: 'Törööö, Torte, Erdbeer' },
      { name: 'Hitschies 4er-Pack', price: 1.99, description: 'Kaubonbons-Dragées mit Fruchtsaft, 4 kleine Packungen', tags: 'hitschler, Hitschies, Kaubonbons' },
      { name: 'Nutella Biscuits', price: 1.99, description: 'Knusprige Kekse mit Nutella-Füllung', tags: 'Nutella, Ferrero, Kekse' },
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
      { name: 'Maga compact Colorwaschmittel', price: 4.49, description: 'Colorwaschmittel kompakt, 20 Waschladungen', tags: 'Maga, Colorwaschmittel, kompakt' },
      { name: 'Tempo Kids Taschentücher', price: 2.49, description: 'Taschentücher für Kinder, 4 × 9 Tücher', tags: 'Tempo, Taschentücher, Kinder' },
    ],
  },
  {
    name: 'Pflege',
    description: 'Seife, Cremes und Pflaster für die ganze Familie',
    products: [
      { name: 'Nivea Creme', price: 3.49, description: 'Klassische Pflegecreme, 150 ml Dose', tags: 'Nivea, Creme' },
      { name: 'Nivea Creme Soft Pflegeseife', price: 1.45, description: 'Pflegeseife mit Mandelöl, 90 g', tags: 'Nivea, Seife' },
      { name: 'Hansaplast Kids Pflaster', price: 2.99, description: 'Pflaster für Kinder, 20 Strips', tags: 'Hansaplast, Pflaster, Kinder' },
      { name: 'Pampers Sensitive Feuchttücher', price: 4.99, description: 'Feuchttücher für empfindliche Babyhaut', tags: 'Pampers, Feuchttücher, Baby' },
    ],
  },
];

/**
 * Add missing Jules Loden categories and products to the database.
 * Existing rows stay untouched, except that the main category
 * "Bestsellers" is always moved to the top of the category order.
 */
export async function seedDatabase() {
  await initializeDb();

  // Rename the main category in older databases instead of adding a duplicate.
  const mainNow = await client.execute({
    sql: 'SELECT id FROM categories WHERE name = ?',
    args: [MAIN_CATEGORY],
  });
  if (mainNow.rows.length === 0) {
    for (const legacyName of LEGACY_MAIN_CATEGORIES) {
      const legacy = await client.execute({
        sql: 'SELECT id FROM categories WHERE name = ?',
        args: [legacyName],
      });
      if (legacy.rows.length > 0) {
        await client.execute({
          sql: 'UPDATE categories SET name = ? WHERE id = ?',
          args: [MAIN_CATEGORY, Number(legacy.rows[0].id)],
        });
        break;
      }
    }
  }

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

  // Keep the main products (Bestsellers) at the top of every page.
  const mainCategory = await client.execute({
    sql: 'SELECT id, sort_order FROM categories WHERE name = ?',
    args: [MAIN_CATEGORY],
  });
  if (mainCategory.rows.length > 0 && Number(mainCategory.rows[0].sort_order ?? 0) !== 0) {
    const mainId = Number(mainCategory.rows[0].id);
    await client.batch(
      [
        {
          sql: 'UPDATE categories SET sort_order = sort_order + 1 WHERE id != ?',
          args: [mainId],
        },
        {
          sql: 'UPDATE categories SET sort_order = 0 WHERE id = ?',
          args: [mainId],
        },
      ],
      'write'
    );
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

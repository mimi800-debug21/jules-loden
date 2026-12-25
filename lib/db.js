import { createClient } from '@libsql/client';
import dotenv from 'dotenv';

// Only load dotenv in development
if (process.env.NODE_ENV !== 'production') {
  dotenv.config();
}

// Create a single client instance
const client = createClient({
  url: process.env.TURSO_DATABASE_URL || 'file:local.db', // Use local file in development if no URL provided
  authToken: process.env.TURSO_AUTH_TOKEN || '',
});

const SCHEMA_VERSION = 1;

// Shared across route modules and dev hot reloads so a warm process never re-checks the schema.
const state =
  globalThis.__teichDbState ||
  (globalThis.__teichDbState = { initialized: false, promise: null });

async function migrateSchema() {
  // Fast path: one tiny read on cold start instead of 6 DDL/PRAGMA statements.
  // Turso rejects PRAGMA writes, so the schema version lives in schema_meta.
  try {
    const meta = await client.execute('SELECT version FROM schema_meta WHERE id = 1');
    if (Number(meta.rows[0]?.version) >= SCHEMA_VERSION) {
      return;
    }
  } catch (error) {
    // schema_meta does not exist yet: fall through to create the schema.
  }

  await client.batch(
    [
      `CREATE TABLE IF NOT EXISTS categories (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL UNIQUE,
        description TEXT,
        available_from TEXT,
        available_until TEXT,
        sort_order INTEGER NOT NULL DEFAULT 0,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )`,
      `CREATE TABLE IF NOT EXISTS products (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        price REAL NOT NULL,
        description TEXT,
        tags TEXT,
        category_id INTEGER,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE SET NULL
      )`,
      `CREATE TABLE IF NOT EXISTS orders (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        customer_name TEXT NOT NULL,
        waiter_name TEXT,
        total REAL NOT NULL,
        status TEXT DEFAULT 'open',
        payment_method TEXT DEFAULT 'julespay',
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )`,
      `CREATE TABLE IF NOT EXISTS order_items (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        order_id INTEGER,
        product_id INTEGER,
        quantity INTEGER DEFAULT 1,
        price REAL NOT NULL,
        FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
        FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
      )`,
    ],
    'write'
  );

  // Migrate existing databases that were created with older schemas.
  // CREATE TABLE IF NOT EXISTS never adds columns to existing tables.
  const [orderColumns, categoryColumns] = await client.batch(
    ['PRAGMA table_info(orders)', 'PRAGMA table_info(categories)'],
    'read'
  );
  const orderColNames = new Set(orderColumns.rows.map((c) => c.name));
  const categoryColNames = new Set(categoryColumns.rows.map((c) => c.name));

  const alters = [];
  if (!orderColNames.has('waiter_name')) {
    alters.push('ALTER TABLE orders ADD COLUMN waiter_name TEXT');
  }
  if (!orderColNames.has('delivery_address')) {
    alters.push('ALTER TABLE orders ADD COLUMN delivery_address TEXT');
  }
  if (!categoryColNames.has('available_from')) {
    alters.push('ALTER TABLE categories ADD COLUMN available_from TEXT');
  }
  if (!categoryColNames.has('available_until')) {
    alters.push('ALTER TABLE categories ADD COLUMN available_until TEXT');
  }
  if (!categoryColNames.has('sort_order')) {
    alters.push('ALTER TABLE categories ADD COLUMN sort_order INTEGER NOT NULL DEFAULT 0');
  }
  if (alters.length > 0) {
    await client.batch(alters, 'write');
  }

  await client.batch(
    [
      'CREATE TABLE IF NOT EXISTS schema_meta (id INTEGER PRIMARY KEY CHECK (id = 1), version INTEGER NOT NULL)',
      {
        sql: 'INSERT OR REPLACE INTO schema_meta (id, version) VALUES (1, ?)',
        args: [SCHEMA_VERSION],
      },
    ],
    'write'
  );
}

// Initialize the database with tables (runs the migration at most once per process)
export async function initializeDb() {
  if (state.initialized) return;
  if (!state.promise) {
    state.promise = migrateSchema()
      .then(() => {
        state.initialized = true;
      })
      .catch((error) => {
        state.promise = null;
        throw error;
      });
  }
  return state.promise;
}

export { client };

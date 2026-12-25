import { client, initializeDb } from '../../lib/db';
import { getMenuCache, MENU_CACHE_TTL_MS } from '../../lib/cache';

const mapCategory = (row) => ({
  id: row.id,
  name: row.name,
  description: row.description,
  availableFrom: row.available_from || null,
  availableUntil: row.available_until || null,
  sortOrder: row.sort_order ?? 0,
  createdAt: row.created_at,
});

const mapProduct = (row) => ({
  id: row.id,
  name: row.name,
  price: parseFloat(row.price),
  description: row.description,
  tags: row.tags,
  categoryId: row.category_id,
  categoryName: row.category_name,
  createdAt: row.created_at,
});

// Stable small hash for ETag checks.
const hash = (value) => {
  let h = 2166136261;
  for (let i = 0; i < value.length; i += 1) {
    h ^= value.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(36);
};

export default async function handler(req, res) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', ['GET']);
    return res.status(405).end(`Method ${req.method} Not Allowed`);
  }

  try {
    await initializeDb();
    const fresh = req.query.fresh === '1';
    const cache = getMenuCache();

    if (fresh || !cache.body || cache.expires <= Date.now()) {
      // Both tables in one round trip (read-only batch).
      const [categoriesResult, productsResult] = await client.batch(
        [
          'SELECT * FROM categories ORDER BY sort_order ASC, id ASC',
          `SELECT p.*, c.name AS category_name
           FROM products p
           LEFT JOIN categories c ON p.category_id = c.id
           ORDER BY COALESCE(c.sort_order, 999999) ASC, p.id ASC`,
        ],
        'read'
      );

      const body = JSON.stringify({
        categories: categoriesResult.rows.map(mapCategory),
        products: productsResult.rows.map(mapProduct),
      });

      cache.body = body;
      cache.etag = `W/"${hash(body)}"`;
      cache.expires = Date.now() + MENU_CACHE_TTL_MS;
    }

    // Admin calls with fresh=1 after edits, so that response must never be cached.
    if (fresh) {
      res.setHeader('Cache-Control', 'no-store');
    } else {
      res.setHeader('Cache-Control', 'public, s-maxage=10, stale-while-revalidate=60');
      res.setHeader('ETag', cache.etag);
      if (req.headers['if-none-match'] === cache.etag) {
        return res.status(304).end();
      }
    }

    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.status(200).send(cache.body);
  } catch (error) {
    console.error('Error loading menu:', error);
    res.status(500).json({ error: 'Failed to load menu' });
  }
}

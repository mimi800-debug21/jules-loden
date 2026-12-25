import { client, initializeDb } from '../../lib/db';
import { getOrdersCache, invalidateOrdersCache, ORDERS_CACHE_TTL_MS } from '../../lib/cache';

export default async function handler(req, res) {
  // Initialize database on first request
  if (req.method === 'GET' || req.method === 'POST') {
    try {
      await initializeDb();
    } catch (error) {
      console.error('Database initialization error:', error);
      return res.status(500).json({ error: 'Database initialization failed' });
    }
  }

  switch (req.method) {
    case 'GET':
      return handleGet(req, res);
    case 'POST':
      return handlePost(req, res);
    case 'PUT':
      return handlePut(req, res);
    default:
      res.setHeader('Allow', ['GET', 'POST', 'PUT']);
      res.status(405).end(`Method ${req.method} Not Allowed`);
  }
}

async function handleGet(req, res) {
  try {
    const cache = getOrdersCache();

    if (!cache.body || cache.expires <= Date.now()) {
      // Get orders with their items and product details
      const ordersResult = await client.execute(`
        SELECT o.*,
               GROUP_CONCAT(
                 json_object(
                   'id', p.id,
                   'name', p.name,
                   'price', p.price,
                   'quantity', oi.quantity
                 )
               ) as products_json
        FROM orders o
        LEFT JOIN order_items oi ON o.id = oi.order_id
        LEFT JOIN products p ON oi.product_id = p.id
        GROUP BY o.id
        ORDER BY o.created_at DESC
      `);

      const orders = ordersResult.rows.map((row) => {
        const order = {
          id: row.id,
          customerName: row.customer_name,
          waiterName: row.waiter_name,
          deliveryAddress: row.delivery_address,
          total: parseFloat(row.total),
          status: row.status,
          paymentMethod: row.payment_method,
          createdAt: row.created_at,
        };

        // Parse products JSON
        if (row.products_json) {
          try {
            const productsArray = JSON.parse(`[${row.products_json}]`);
            // Remove duplicates that occur due to GROUP_CONCAT
            const uniqueProducts = [];
            const seenIds = new Set();

            for (const raw of productsArray) {
              const product = typeof raw === 'string' ? JSON.parse(raw) : raw;
              // Orders whose products were deleted leave a row of NULLs from the LEFT JOIN.
              if (!product || product.id == null || seenIds.has(product.id)) continue;
              uniqueProducts.push({
                id: product.id,
                name: product.name,
                price: parseFloat(product.price),
                quantity: product.quantity,
              });
              seenIds.add(product.id);
            }

            order.products = uniqueProducts;
          } catch (e) {
            console.error('Error parsing products JSON:', e);
            order.products = [];
          }
        } else {
          order.products = [];
        }

        return order;
      });

      cache.body = JSON.stringify(orders);
      cache.expires = Date.now() + ORDERS_CACHE_TTL_MS;
    }

    // Staff screens poll this endpoint; keep it out of shared caches so updates appear at once.
    res.setHeader('Cache-Control', 'private, no-store');
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.status(200).send(cache.body);
  } catch (error) {
    console.error('Error fetching orders:', error);
    res.status(500).json({ error: 'Failed to fetch orders' });
  }
}

async function handlePost(req, res) {
  const { customerName, waiterName, deliveryAddress, products, total, status, paymentMethod } = req.body;

  if (!customerName || !products || !Array.isArray(products) || products.length === 0 || total === undefined) {
    return res.status(400).json({ error: 'Customer name, products, and total are required' });
  }

  let tx;
  try {
    tx = await client.transaction('write');
    const orderResult = await tx.execute({
      sql: 'INSERT INTO orders (customer_name, waiter_name, delivery_address, total, status, payment_method) VALUES (?, ?, ?, ?, ?, ?)',
      args: [customerName, waiterName || null, deliveryAddress || null, parseFloat(total), status || 'open', paymentMethod || 'julespay'],
    });

    const orderId = Number(orderResult.lastInsertRowid);

    // All order lines in one batch instead of one round trip per product.
    await tx.batch(
      products.map((product) => ({
        sql: 'INSERT INTO order_items (order_id, product_id, quantity, price) VALUES (?, ?, ?, ?)',
        args: [orderId, product.id, product.quantity || 1, product.price],
      }))
    );

    await tx.commit();
    invalidateOrdersCache();

    res.status(201).json({
      id: orderId,
      customerName,
      waiterName: waiterName || null,
      deliveryAddress: deliveryAddress || null,
      total: parseFloat(total),
      status: status || 'open',
      paymentMethod: paymentMethod || 'julespay',
      createdAt: new Date().toISOString(),
    });
  } catch (error) {
    if (tx) {
      try {
        await tx.rollback();
      } catch (rollbackError) {
        // ignore rollback errors
      }
    }
    console.error('Error creating order:', error);
    res.status(500).json({ error: 'Failed to create order' });
  }
}

async function handlePut(req, res) {
  const { id } = req.query;
  const { status } = req.body;

  if (!id) {
    return res.status(400).json({ error: 'Order ID is required' });
  }

  try {
    const result = await client.execute({
      sql: 'UPDATE orders SET status = ? WHERE id = ?',
      args: [status, parseInt(id)],
    });

    if (result.rowsAffected === 0) {
      return res.status(404).json({ error: 'Order not found' });
    }

    invalidateOrdersCache();

    const updatedOrder = await client.execute({
      sql: 'SELECT * FROM orders WHERE id = ?',
      args: [parseInt(id)],
    });

    res.status(200).json({
      id: updatedOrder.rows[0].id,
      customerName: updatedOrder.rows[0].customer_name,
      waiterName: updatedOrder.rows[0].waiter_name,
      total: parseFloat(updatedOrder.rows[0].total),
      status: updatedOrder.rows[0].status,
      paymentMethod: updatedOrder.rows[0].payment_method,
      createdAt: updatedOrder.rows[0].created_at,
    });
  } catch (error) {
    console.error('Error updating order:', error);
    res.status(500).json({ error: error.message || 'Failed to update order' });
  }
}

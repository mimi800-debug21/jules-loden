import Head from 'next/head';
import { useState, useEffect, useRef, useCallback } from 'react';
import Link from 'next/link';
import { LodenMark, LockIcon } from '../components/Icons';
import { formatSchedule } from '../lib/availability';

const EMPTY_CATEGORY = { name: '', description: '', availableFrom: '', availableUntil: '' };

const getOrderAudioContext = () => {
  if (typeof window === 'undefined') return null;
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtx) return null;
  if (!window.__orderAudioCtx) {
    window.__orderAudioCtx = new AudioCtx();
  }
  return window.__orderAudioCtx;
};

const playOrderChime = async () => {
  try {
    const ctx = getOrderAudioContext();
    if (!ctx) return;
    if (ctx.state === 'suspended') {
      await ctx.resume();
    }

    const now = ctx.currentTime + 0.02;
    const notes = [
      { freq: 880, at: 0, dur: 0.16 },
      { freq: 1174.66, at: 0.2, dur: 0.2 },
      { freq: 1567.98, at: 0.42, dur: 0.32 },
    ];

    notes.forEach((n) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = n.freq;
      gain.gain.setValueAtTime(0.0001, now + n.at);
      gain.gain.exponentialRampToValueAtTime(0.6, now + n.at + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + n.at + n.dur);
      osc.connect(gain).connect(ctx.destination);
      osc.start(now + n.at);
      osc.stop(now + n.at + n.dur + 0.05);
    });
  } catch (error) {
    console.error('Bestellton konnte nicht abgespielt werden:', error);
  }
};

const toIso = (v) => {
  if (!v) return null;
  const d = new Date(v);
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
};

const toLocalInput = (iso) => {
  if (!iso) return '';
  const d = new Date(iso);
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
};

export default function AdminPage() {
  const [products, setProducts] = useState([]);
  const [productFilter, setProductFilter] = useState('');
  const [orders, setOrders] = useState([]);
  const [categories, setCategories] = useState([]);
  const [newProduct, setNewProduct] = useState({ name: '', price: '', description: '', tags: '', categoryId: '' });
  const [newCategory, setNewCategory] = useState(EMPTY_CATEGORY);
  const [editingProduct, setEditingProduct] = useState(null);
  const [editingCategory, setEditingCategory] = useState(null);
  const [loading, setLoading] = useState(true);
  const [soundOn, setSoundOn] = useState(true);
  const soundOnRef = useRef(true);
  const prevOrderIdsRef = useRef(null);

  // Create and unlock the audio context on the first user gesture (browser autoplay policy)
  useEffect(() => {
    const unlock = () => {
      const ctx = getOrderAudioContext();
      if (ctx && ctx.state === 'suspended') {
        ctx.resume().catch(() => {});
      }
    };
    window.addEventListener('pointerdown', unlock);
    window.addEventListener('keydown', unlock);
    window.addEventListener('touchstart', unlock, { passive: true });
    return () => {
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
      window.removeEventListener('touchstart', unlock);
    };
  }, []);

  // Products and categories come together from one cached request.
  const loadMenu = useCallback(async ({ fresh = false, silent = false } = {}) => {
    try {
      const res = await fetch(`/api/menu${fresh ? '?fresh=1' : ''}`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      setProducts(Array.isArray(data.products) ? data.products : []);
      setCategories(Array.isArray(data.categories) ? data.categories : []);
    } catch (error) {
      console.error('Error loading products and categories:', error);
      if (!silent) {
        setProducts([]);
        setCategories([]);
      }
    }
  }, []);

  // Orders are polled on their own; the menu only changes when the admin edits it.
  const loadOrders = useCallback(async () => {
    try {
      const res = await fetch('/api/orders');
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const ordersData = await res.json();
      const ordersList = Array.isArray(ordersData) ? ordersData : [];
      setOrders(ordersList);

      const ids = new Set(ordersList.map((o) => o.id));
      const prev = prevOrderIdsRef.current;
      if (prev && ordersList.some((o) => !prev.has(o.id)) && soundOnRef.current) {
        playOrderChime();
      }
      prevOrderIdsRef.current = ids;
    } catch (error) {
      console.error('Error loading orders:', error);
    }
  }, []);

  const loadAll = useCallback(async () => {
    await Promise.all([loadMenu(), loadOrders()]);
    setLoading(false);
  }, [loadMenu, loadOrders]);

  useEffect(() => {
    loadAll();

    // Poll orders only, and pause while the tab is hidden to save database reads.
    const interval = setInterval(() => {
      if (document.visibilityState === 'visible') loadOrders();
    }, 10000);
    const onVisibility = () => {
      if (document.visibilityState === 'visible') loadOrders();
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      clearInterval(interval);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [loadAll, loadOrders]);


  const handleAddProduct = async (e) => {
    e.preventDefault();

    try {
      const productData = {
        ...newProduct,
        price: parseFloat(newProduct.price) || 0,
        categoryId: newProduct.categoryId ? parseInt(newProduct.categoryId) : null
      };

      const response = editingProduct
        ? await fetch(`/api/products/${editingProduct.id}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(productData)
          })
        : await fetch('/api/products', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(productData)
          });

      if (response.ok) {
        setNewProduct({ name: '', price: '', description: '', tags: '', categoryId: '' });
        setEditingProduct(null);
        loadMenu({ fresh: true });
      } else {
        const errorData = await response.json().catch(() => ({}));
        alert(`Fehler beim Speichern des Produkts: ${errorData.error || response.statusText}`);
      }
    } catch (error) {
      console.error('Error saving product:', error);
      alert('Fehler beim Speichern des Produkts: ' + (error.message || 'Verbindung fehlgeschlagen'));
    }
  };

  const handleDeleteProduct = async (id) => {
    if (confirm('Sind Sie sicher, dass Sie dieses Produkt löschen möchten?')) {
      try {
        const response = await fetch(`/api/products/${id}`, { method: 'DELETE' });
        if (response.ok) {
          loadMenu({ fresh: true });
        } else {
          const errorData = await response.json();
          console.error('Error deleting product:', errorData);
          alert(`Fehler beim Löschen des Produkts: ${errorData.error || 'Unbekannter Fehler'}`);
        }
      } catch (error) {
        console.error('Error deleting product:', error);
        alert('Fehler beim Löschen des Produkts: Verbindung fehlgeschlagen');
      }
    }
  };

  const handleEditProduct = (product) => {
    setNewProduct({
      name: product.name,
      price: product.price ? product.price.toString() : '',
      description: product.description || '',
      tags: product.tags || '',
      categoryId: product.categoryId || ''
    });
    setEditingProduct(product);
  };

  const handleCancelEdit = () => {
    setNewProduct({ name: '', price: '', description: '', tags: '', categoryId: '' });
    setEditingProduct(null);
  };

  const handleAddCategory = async (e) => {
    e.preventDefault();

    try {
      const categoryData = {
        name: newCategory.name,
        description: newCategory.description,
        availableFrom: toIso(newCategory.availableFrom),
        availableUntil: toIso(newCategory.availableUntil)
      };

      const response = editingCategory
        ? await fetch(`/api/categories/${editingCategory.id}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(categoryData)
          })
        : await fetch('/api/categories', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(categoryData)
          });

      if (response.ok) {
        setNewCategory(EMPTY_CATEGORY);
        setEditingCategory(null);
        loadMenu({ fresh: true });
      } else {
        alert('Fehler beim Speichern der Kategorie');
      }
    } catch (error) {
      console.error('Error saving category:', error);
      alert('Fehler beim Speichern der Kategorie');
    }
  };

  const handleDeleteCategory = async (id) => {
    if (confirm('Sind Sie sicher, dass Sie diese Kategorie löschen möchten?')) {
      try {
        const response = await fetch(`/api/categories/${id}`, { method: 'DELETE' });
        if (response.ok) {
          loadMenu({ fresh: true });
        } else {
          const errorData = await response.json();
          console.error('Error deleting category:', errorData);
          alert(`Fehler beim Löschen der Kategorie: ${errorData.error || 'Unbekannter Fehler'}`);
        }
      } catch (error) {
        console.error('Error deleting category:', error);
        alert('Fehler beim Löschen der Kategorie: Verbindung fehlgeschlagen');
      }
    }
  };

  const handleEditCategory = (category) => {
    setNewCategory({
      name: category.name,
      description: category.description || '',
      availableFrom: toLocalInput(category.availableFrom),
      availableUntil: toLocalInput(category.availableUntil)
    });
    setEditingCategory(category);
  };

  const handleCancelCategoryEdit = () => {
    setNewCategory(EMPTY_CATEGORY);
    setEditingCategory(null);
  };

  const moveCategory = async (index, direction) => {
    const next = [...categories];
    const target = index + direction;
    if (target < 0 || target >= next.length) return;

    [next[index], next[target]] = [next[target], next[index]];

    try {
      const updates = next.map((c, i) =>
        fetch(`/api/categories/${c.id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: c.name,
            description: c.description || '',
            availableFrom: c.availableFrom,
            availableUntil: c.availableUntil,
            sortOrder: i,
          }),
        })
      );
      const results = await Promise.all(updates);
      if (results.every((r) => r.ok)) {
        loadMenu({ fresh: true });
      } else {
        alert('Fehler beim Speichern der Reihenfolge');
      }
    } catch (error) {
      console.error('Error reordering categories:', error);
      alert('Fehler beim Speichern der Reihenfolge');
    }
  };

  const deleteOrder = async (orderId) => {
    if (confirm('Sind Sie sicher, dass Sie diese Bestellung löschen möchten?')) {
      try {
        const response = await fetch(`/api/orders/${orderId}`, { method: 'DELETE' });
        if (response.ok) {
          loadOrders();
        } else {
          const errorData = await response.json();
          console.error('Error deleting order:', errorData);
          alert(`Fehler beim Löschen der Bestellung: ${errorData.error || 'Unbekannter Fehler'}`);
        }
      } catch (error) {
        console.error('Error deleting order:', error);
        alert('Fehler beim Löschen der Bestellung: Verbindung fehlgeschlagen');
      }
    }
  };

  const calculatePaymentStats = () => {
    const julesPayOrders = Array.isArray(orders) ? orders.filter(order => order.paymentMethod === 'julespay') : [];
    const totalAmount = julesPayOrders.reduce((sum, order) => {
      return sum + (order.total || 0);
    }, 0);

    return {
      totalPayments: julesPayOrders.length,
      totalAmount: totalAmount.toFixed(2)
    };
  };

  const productQuery = productFilter.trim().toLowerCase();
  const visibleProducts = productQuery
    ? products.filter((product) =>
        [product.name, product.description, product.tags, product.categoryName].some((value) =>
          (value || '').toLowerCase().includes(productQuery)
        )
      )
    : products;

  return (
    <div className="staff adm">
      <Head>
        <title>Verwaltung | Jules Loden</title>
        <meta name="description" content="Verwaltung für Jules Loden: Bestellungen, Produkte und Kategorien." />
        <meta name="theme-color" content="#0b3437" />
      </Head>

      <header className="appbar">
        <div className="appbar-inner">
          <Link href="/" className="appbar-brand">
            <span className="appbar-mark"><LodenMark size={18} /></span>
            <span className="appbar-name">Jules Loden</span>
            <span className="appbar-role">Verwaltung</span>
          </Link>
          <nav className="appbar-nav" aria-label="Bereiche">
            <Link href="/admin" className="appbar-link is-active" aria-current="page">Verwaltung</Link>
            <Link href="/client" className="appbar-link">Sortiment</Link>
            <Link href="/waiter" className="appbar-link">Laden</Link>
          </nav>
        </div>
      </header>

      <div className="staff-main adm-main">
        <main>
        <div className="adm-head">
          <h1>Verwaltung</h1>
          <p>Bestellungen, Produkte und Kategorien für Jules Loden.</p>
        </div>

        {loading ? (
          <div className="loading-data">
            <div className="spinner"></div>
            <p>Daten werden geladen...</p>
          </div>
        ) : (
          <div className="admin-layout">
            <div className="admin-sidebar">
              <nav className="admin-nav">
                <a href="#orders" className="nav-link active">Bestellungen</a>
                <a href="#products" className="nav-link">Produkte</a>
                <a href="#categories" className="nav-link">Kategorien</a>
              </nav>
            </div>

            <div className="admin-content">
              <section id="orders" className="admin-section">
                <div className="section-header">
                  <h2>Eingehende Bestellungen</h2>
                  <div className="section-actions">
                    <button
                      onClick={() => {
                        const next = !soundOnRef.current;
                        soundOnRef.current = next;
                        setSoundOn(next);
                        if (next) playOrderChime();
                      }}
                      className="btn ghost"
                      title={soundOn ? 'Bestellton aus' : 'Bestellton an'}
                    >
                      <span className={`adm-sound-dot ${soundOn ? 'is-on' : ''}`} aria-hidden="true" />
                      {soundOn ? 'Ton an' : 'Ton aus'}
                    </button>
                  </div>
                </div>

                <div className="order-list">
                  {orders.length > 0 ? (
                    orders.map(order => (
                      <div key={order.id} className="order-item">
                        <div className="order-header">
                          <div className="order-info">
                            <strong>{order.customerName}</strong>
                            {order.waiterName && <div className="order-meta adm-order-by">Aufgenommen von {order.waiterName}</div>}
                            <div className="order-meta">
                              Bestellt am {new Date(order.createdAt).toLocaleString('de-DE')}
                            </div>
                          </div>
                          <div className="order-statuses">
                            {(() => {
                              const statusClass = order.status === 'done' ? 'ok' : order.status === 'in_progress' ? 'warn' : '';
                              const statusText = order.status === 'done' ? 'erledigt' : order.status === 'in_progress' ? 'in Arbeit' : 'offen';
                              return <span className={`badge ${statusClass}`}>{statusText}</span>;
                            })()}
                            <span className="badge">
                              {order.paymentMethod === 'julespay' ? 'Jules Pay' : (order.paymentMethod || 'Nicht angegeben')}
                            </span>
                          </div>
                        </div>

                        <div className="order-products">
                          <ul>
                            {order.products && order.products.map(product => (
                              <li key={product.id}>
                                {product.quantity || 1}x {product.name}{product.price ? ` (${product.price.toFixed(2)} €)` : ''}
                              </li>
                            ))}
                          </ul>
                          {order.deliveryAddress && (
                            <div className="delivery-address">
                              <strong>Hinweis:</strong> {order.deliveryAddress}
                            </div>
                          )}
                        </div>

                        <div className="order-actions">
                          <button
                            onClick={() => deleteOrder(order.id)}
                            className="btn danger"
                          >
                            Löschen
                          </button>
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className="empty">Keine Bestellungen vorhanden</div>
                  )}
                </div>
              </section>

              <section id="products" className="admin-section">
                <div className="section-header">
                  <h2>Produkte verwalten</h2>
                </div>

                <div className="form-container">
                  <form onSubmit={handleAddProduct} className="product-form">
                    <div className="form-row">
                      <div className="form-group">
                        <label htmlFor="product-name">Produktname</label>
                        <input
                          type="text"
                          id="product-name"
                          value={newProduct.name}
                          onChange={(e) => setNewProduct({...newProduct, name: e.target.value})}
                          placeholder="z. B. Kerrygold Butter"
                          required
                        />
                      </div>

                      <div className="form-group">
                        <label htmlFor="product-price">Preis (€)</label>
                        <input
                          type="number"
                          id="product-price"
                          value={newProduct.price}
                          onChange={(e) => setNewProduct({...newProduct, price: e.target.value})}
                          placeholder="9.90"
                          step="0.01"
                          min="0"
                        />
                      </div>
                    </div>

                    <div className="form-row">
                      <div className="form-group">
                        <label htmlFor="product-category">Kategorie</label>
                        <select
                          id="product-category"
                          value={newProduct.categoryId}
                          onChange={(e) => setNewProduct({...newProduct, categoryId: e.target.value || ''})}
                        >
                          <option value="">Ohne Kategorie</option>
                          {categories.map(category => (
                            <option key={category.id} value={category.id}>
                              {category.name}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="form-group">
                        <label htmlFor="product-tags">Tags (optional)</label>
                        <input
                          type="text"
                          id="product-tags"
                          value={newProduct.tags}
                          onChange={(e) => setNewProduct({...newProduct, tags: e.target.value})}
                          placeholder="z. B. Marke, Kaffee"
                        />
                      </div>
                    </div>

                    <div className="form-group">
                      <label htmlFor="product-description">Beschreibung (optional)</label>
                      <textarea
                        id="product-description"
                        value={newProduct.description}
                        onChange={(e) => setNewProduct({...newProduct, description: e.target.value})}
                        placeholder="z. B. Irische Butter aus Weidemilch, 250 g"
                      ></textarea>
                    </div>

                    <div className="form-actions">
                      <button type="submit" className="btn primary">
                        {editingProduct ? 'Produkt aktualisieren' : 'Produkt hinzufügen'}
                      </button>
                      {editingProduct && (
                        <button type="button" onClick={handleCancelEdit} className="btn">Abbrechen</button>
                      )}
                    </div>
                  </form>
                </div>

                <div className="section-content">
                  <div className="adm-list-head">
                    <h3>Vorhandene Produkte <span className="adm-count">{visibleProducts.length}</span></h3>
                    <input
                      type="search"
                      className="adm-search"
                      value={productFilter}
                      onChange={(e) => setProductFilter(e.target.value)}
                      placeholder="Produkt suchen"
                      aria-label="Produkt suchen"
                    />
                  </div>
                  <div className="product-list">
                    {visibleProducts.length > 0 ? (
                      visibleProducts.map(product => (
                        <div key={product.id} className="product-item">
                          <div className="product-info">
                            <div className="product-header">
                              <strong>{product.name}</strong>
                              {product.price && <span className="badge">{product.price.toFixed(2)} €</span>}
                            </div>
                            {product.categoryName && <div className="muted">Kategorie: {product.categoryName}</div>}
                            {product.description && <div className="muted">{product.description}</div>}
                            {product.tags && <div className="muted">Tags: {product.tags}</div>}
                          </div>
                          <div className="product-actions">
                            <button onClick={() => handleEditProduct(product)} className="btn primary">Bearbeiten</button>
                            <button onClick={() => handleDeleteProduct(product.id)} className="btn danger">Löschen</button>
                          </div>
                        </div>
                      ))
                    ) : (
                      <div className="empty">
                        {products.length === 0
                          ? 'Keine Produkte vorhanden'
                          : 'Kein Produkt passt zu deiner Suche.'}
                      </div>
                    )}
                  </div>
                </div>
              </section>

              <section id="categories" className="admin-section">
                <div className="section-header">
                  <h2>Kategorien verwalten</h2>
                </div>

                <div className="form-container">
                  <form onSubmit={handleAddCategory} className="category-form">
                    <div className="form-row">
                      <div className="form-group">
                        <label htmlFor="category-name">Kategoriename</label>
                        <input
                          type="text"
                          id="category-name"
                          value={newCategory.name}
                          onChange={(e) => setNewCategory({...newCategory, name: e.target.value})}
                          placeholder="z. B. Kaffee & Tee"
                          required
                        />
                      </div>

                      <div className="form-group">
                        <label htmlFor="category-description">Beschreibung (optional)</label>
                        <textarea
                          id="category-description"
                          value={newCategory.description}
                          onChange={(e) => setNewCategory({...newCategory, description: e.target.value})}
                          placeholder="Was gehört in diese Kategorie?"
                        ></textarea>
                      </div>
                    </div>

                    <div className="form-row">
                      <div className="form-group">
                        <label htmlFor="category-available-from">Frei ab (optional)</label>
                        <input
                          type="datetime-local"
                          id="category-available-from"
                          value={newCategory.availableFrom}
                          onChange={(e) => setNewCategory({...newCategory, availableFrom: e.target.value})}
                        />
                        <div className="muted" style={{ marginTop: 4 }}>Kategorie öffnet automatisch um diese Uhrzeit.</div>
                      </div>

                      <div className="form-group">
                        <label htmlFor="category-available-until">Frei bis (optional)</label>
                        <input
                          type="datetime-local"
                          id="category-available-until"
                          value={newCategory.availableUntil}
                          onChange={(e) => setNewCategory({...newCategory, availableUntil: e.target.value})}
                        />
                        <div className="muted" style={{ marginTop: 4 }}>Kategorie schließt automatisch um diese Uhrzeit.</div>
                      </div>
                    </div>

                    <div className="form-actions">
                      <button type="submit" className="btn primary">
                        {editingCategory ? 'Kategorie aktualisieren' : 'Kategorie hinzufügen'}
                      </button>
                      {editingCategory && (
                        <button type="button" onClick={handleCancelCategoryEdit} className="btn">Abbrechen</button>
                      )}
                    </div>
                  </form>
                </div>

                <div className="section-content">
                  <h3>Vorhandene Kategorien</h3>
                  <div className="category-list">
                    {categories.length > 0 ? (
                      categories.map((category, index) => (
                        <div key={category.id} className="category-item">
                          <div className="category-reorder">
                            <button
                              type="button"
                              className="reorder-btn"
                              onClick={() => moveCategory(index, -1)}
                              disabled={index === 0}
                              aria-label={`${category.name} nach oben`}
                            >
                              ▲
                            </button>
                            <button
                              type="button"
                              className="reorder-btn"
                              onClick={() => moveCategory(index, 1)}
                              disabled={index === categories.length - 1}
                              aria-label={`${category.name} nach unten`}
                            >
                              ▼
                            </button>
                          </div>
                          <div className="category-info">
                            <div className="category-header">
                              <strong>{category.name}</strong>
                            </div>
                            {category.description && <div className="muted">{category.description}</div>}
                            <div className="muted">Erstellt: {new Date(category.createdAt).toLocaleDateString('de-DE')}</div>
                            <div className="muted" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                              {(category.availableFrom || category.availableUntil) && <LockIcon size={14} />}
                              {formatSchedule(category.availableFrom, category.availableUntil)}
                            </div>
                          </div>
                          <div className="category-actions">
                            <button onClick={() => handleEditCategory(category)} className="btn primary">Bearbeiten</button>
                            <button onClick={() => handleDeleteCategory(category.id)} className="btn danger">Löschen</button>
                          </div>
                        </div>
                      ))
                    ) : (
                      <div className="empty">Keine Kategorien vorhanden</div>
                    )}
                  </div>
                </div>
              </section>
            </div>
          </div>
        )}
        </main>

        <footer className="staff-footer">© 2026 Jules Loden · Verwaltung</footer>
      </div>
    </div>
  );
}
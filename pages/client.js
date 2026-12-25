import Head from 'next/head';
import { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { LodenMark, LockIcon } from '../components/Icons';
import { getCategoryState, formatCountdown } from '../lib/availability';
import useCart from '../hooks/useCart';

const euro = (n) => `${(n || 0).toFixed(2).replace('.', ',')} €`;

const CHECKOUT_STEPS = [
  { title: 'Bestellung wird geprüft', text: 'Wir prüfen deine Auswahl.' },
  { title: 'Zahlung wird bestätigt', text: 'Jules Pay bestätigt den Betrag.' },
  { title: 'Bestellung geht an den Laden', text: 'Jules Loden bekommt deine Bestellung.' },
  { title: 'Fertig', text: 'Deine Bestellung ist eingegangen.' },
];

const prefersReducedMotion = () =>
  typeof window !== 'undefined' &&
  typeof window.matchMedia === 'function' &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export default function ClientPage() {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [status, setStatus] = useState('loading'); // 'loading' | 'ready' | 'error'
  const [customerName, setCustomerName] = useState('');
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [nameError, setNameError] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [checkoutStep, setCheckoutStep] = useState(null);
  const [checkoutTotal, setCheckoutTotal] = useState(0);
  const [checkoutName, setCheckoutName] = useState('');
  const [bumpId, setBumpId] = useState(null);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [receipt, setReceipt] = useState(null);
  const [activeCategory, setActiveCategory] = useState(null);
  const [now, setNow] = useState(() => Date.now());
  const sheetRef = useRef(null);
  const bumpTimer = useRef(null);
  const submittingRef = useRef(false);
  const payRef = useRef(null);
  const doneRef = useRef(null);

  const cart = useCart(products);

  const load = useCallback(async ({ silent = false } = {}) => {
    if (!silent) setStatus('loading');
    try {
      const res = await fetch('/api/menu');
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      setProducts(Array.isArray(data.products) ? data.products : []);
      setCategories(Array.isArray(data.categories) ? data.categories : []);
      setStatus('ready');
    } catch (error) {
      console.error('Sortiment konnte nicht geladen werden:', error);
      if (!silent) setStatus('error');
    }
  }, []);

  useEffect(() => {
    load();
    // The menu changes rarely: refresh every 10 minutes, and only while the tab is visible.
    const interval = setInterval(() => {
      if (document.visibilityState === 'visible') load({ silent: true });
    }, 600000);
    return () => clearInterval(interval);
  }, [load]);

  // Only categories that actually have dishes are part of the menu.
  const groups = useMemo(
    () =>
      categories
        .map((category) => ({
          category,
          items: products.filter((p) => p.categoryId === category.id),
        }))
        .filter((group) => group.items.length > 0),
    [categories, products]
  );

  const hasSchedule = useMemo(
    () => groups.some((g) => g.category.availableFrom || g.category.availableUntil),
    [groups]
  );

  // Tick the countdown only when a category actually has a schedule.
  useEffect(() => {
    if (!hasSchedule) return undefined;
    setNow(Date.now());
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [hasSchedule]);

  const sections = useMemo(
    () =>
      groups.map((group) => {
        const availability = getCategoryState(group.category, now);
        return { ...group, availability, open: availability.state === 'open' };
      }),
    [groups, now]
  );

  const sectionIds = useMemo(() => groups.map((g) => g.category.id), [groups]);
  const sectionKey = sectionIds.join(',');
  const hasOpenItems = sections.some((section) => section.open);
  const navActive = activeCategory ?? sectionIds[0];

  // Highlight the category that is currently in view.
  useEffect(() => {
    if (status !== 'ready' || !sectionKey) return undefined;
    const ids = sectionKey.split(',').map(Number);
    const onScroll = () => {
      const line = window.scrollY + 140;
      let current = ids[0];
      for (const id of ids) {
        const el = document.getElementById(`cat-${id}`);
        if (el && el.offsetTop <= line) current = id;
      }
      setActiveCategory((prev) => (prev === current ? prev : current));
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [status, sectionKey]);

  // Lock page scroll while the order sheet, the payment screen or the receipt covers the page.
  const payOpen = checkoutStep !== null && !receipt;
  const overlayOpen = sheetOpen || !!receipt || payOpen;
  useEffect(() => {
    if (!overlayOpen) return undefined;
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previous;
    };
  }, [overlayOpen]);

  // Move keyboard and screen-reader focus into the payment screen and the receipt.
  useEffect(() => {
    if (payOpen && payRef.current) payRef.current.focus();
  }, [payOpen]);

  useEffect(() => {
    if (receipt && doneRef.current) doneRef.current.focus();
  }, [receipt]);

  useEffect(
    () => () => {
      if (bumpTimer.current) clearTimeout(bumpTimer.current);
    },
    []
  );

  useEffect(() => {
    if (!sheetOpen) return undefined;
    const onKey = (event) => {
      if (event.key === 'Escape') setSheetOpen(false);
    };
    window.addEventListener('keydown', onKey);
    if (sheetRef.current) sheetRef.current.focus();
    return () => window.removeEventListener('keydown', onKey);
  }, [sheetOpen]);

  const addItem = (productId) => {
    cart.add(productId);
    if (submitError) setSubmitError('');
    setBumpId(productId);
    if (bumpTimer.current) clearTimeout(bumpTimer.current);
    bumpTimer.current = setTimeout(() => setBumpId(null), 320);
  };

  const scrollToCategory = (id) => {
    setActiveCategory(id);
    const el = document.getElementById(`cat-${id}`);
    if (!el) return;
    const reduceMotion =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    el.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
  };

  const placeOrder = async (event) => {
    if (event) event.preventDefault();
    if (submittingRef.current || cart.count === 0) return;

    if (!customerName.trim()) {
      setNameError(true);
      setSubmitError('');
      const input = document.getElementById(sheetOpen ? 'sheet-customer-name' : 'aside-customer-name');
      if (input) input.focus();
      return;
    }

    const snapshot = {
      lines: cart.lines.map((line) => ({
        id: line.id,
        name: line.name,
        qty: line.qty,
        itemTotal: line.itemTotal,
      })),
      total: cart.total,
      name: customerName.trim(),
      place: deliveryAddress.trim(),
    };

    const reduceMotion = prefersReducedMotion();
    const pause = (ms) => new Promise((resolve) => setTimeout(resolve, reduceMotion ? 0 : ms));

    submittingRef.current = true;
    setSubmitting(true);
    setSubmitError('');
    setCheckoutTotal(snapshot.total);
    setCheckoutName(snapshot.name);
    if (!reduceMotion) setCheckoutStep(0);

    // Give up after 12 s so the payment screen never waits forever.
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 12000);

    // Send the order right away. The payment steps play while it is on its way.
    const request = fetch('/api/orders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        customerName: snapshot.name,
        deliveryAddress: snapshot.place || null,
        products: cart.lines.map((l) => ({ id: l.id, quantity: l.qty, price: l.price })),
        total: snapshot.total,
        status: 'open',
        paymentMethod: 'julespay',
      }),
      signal: controller.signal,
    })
      .then(async (res) => {
        const data = await res.json().catch(() => ({}));
        return { ok: res.ok, data };
      })
      .catch((error) => ({ ok: false, networkError: error }));

    try {
      await pause(750);
      if (!reduceMotion) setCheckoutStep(1);
      await pause(900);
      if (!reduceMotion) setCheckoutStep(2);

      const outcome = await request;
      if (!outcome.ok) {
        // Show a calm German message; never the raw browser or server text.
        if (outcome.networkError && outcome.networkError.name !== 'AbortError') {
          throw new Error('Keine Verbindung zum Laden. Prüf dein Internet und versuch es noch einmal.');
        }
        if (outcome.networkError) {
          throw new Error('Das dauert länger als erwartet. Bitte versuch es noch einmal.');
        }
        throw new Error('Die Bestellung konnte nicht gesendet werden. Bitte versuch es noch einmal.');
      }

      await pause(850);
      if (!reduceMotion) setCheckoutStep(3);
      await pause(450);

      const order = outcome.data || {};
      setReceipt({ ...snapshot, id: order.id });
      cart.clear();
      setCustomerName('');
      setDeliveryAddress('');
      setNameError(false);
      setSheetOpen(false);
    } catch (error) {
      console.error('Bestellung fehlgeschlagen:', error);
      setSubmitError(
        error.message || 'Die Bestellung konnte nicht gesendet werden. Bitte versuch es noch einmal.'
      );
    } finally {
      clearTimeout(timeoutId);
      submittingRef.current = false;
      setCheckoutStep(null);
      setSubmitting(false);
    }
  };

  const closeReceipt = () => setReceipt(null);

  const renderOrderPanel = (prefix) => {
    if (cart.count === 0) {
      return (
        <div className="ord-order">
          <h2 className="ord-order-title">Deine Bestellung</h2>
          <p className="ord-order-empty">
            Noch nichts ausgewählt. Tippe bei einem Produkt auf +, dann erscheint es hier.
          </p>
          {prefix === 'sheet' && (
            <button
              type="button"
              className="ord-submit ord-submit-quiet"
              onClick={() => setSheetOpen(false)}
            >
              Weiter zum Sortiment
            </button>
          )}
        </div>
      );
    }

    return (
      <div className="ord-order">
        <h2 className="ord-order-title">Deine Bestellung</h2>

        <ul className="ord-lines">
          {cart.lines.map((line) => (
            <li key={line.id} className="ord-line">
              <div className="ord-line-top">
                <span className="ord-line-name">{line.name}</span>
                <span className="ord-line-price">{euro(line.itemTotal)}</span>
              </div>
              <div className="ord-step">
                <button
                  type="button"
                  className="ord-step-btn"
                  onClick={() => cart.remove(line.id)}
                  disabled={submitting}
                  aria-label={`${line.name} weniger`}
                >
                  −
                </button>
                <span className="ord-step-value">{line.qty}</span>
                <button
                  type="button"
                  className="ord-step-btn is-plus"
                  onClick={() => addItem(line.id)}
                  disabled={submitting}
                  aria-label={`${line.name} mehr`}
                >
                  +
                </button>
              </div>
            </li>
          ))}
        </ul>

        <div className="ord-total">
          <span>Gesamt</span>
          <strong>{euro(cart.total)}</strong>
        </div>

        <form className="ord-form" onSubmit={placeOrder} noValidate>
          <div className="ord-field">
            <label htmlFor={`${prefix}-customer-name`}>Dein Name</label>
            <input
              id={`${prefix}-customer-name`}
              type="text"
              value={customerName}
              onChange={(event) => {
                setCustomerName(event.target.value);
                if (nameError && event.target.value.trim()) setNameError(false);
              }}
              placeholder="z. B. Anna"
              autoComplete="name"
              aria-invalid={nameError || undefined}
              aria-describedby={nameError ? `${prefix}-name-error` : undefined}
            />
            {nameError && (
              <p className="ord-field-error" id={`${prefix}-name-error`}>
                Bitte trag deinen Namen ein.
              </p>
            )}
          </div>

          <div className="ord-field">
            <label htmlFor={`${prefix}-address`}>
              Hinweis <span>optional</span>
            </label>
            <input
              id={`${prefix}-address`}
              type="text"
              value={deliveryAddress}
              onChange={(event) => setDeliveryAddress(event.target.value)}
              placeholder="z. B. Abholung heute um 17 Uhr"
              autoComplete="off"
            />
          </div>

          {submitError && (
            <p className="ord-submit-error" role="alert">
              {submitError}
            </p>
          )}

          <button type="submit" className="ord-submit" disabled={submitting}>
            {submitting ? 'Wird gesendet…' : 'Bestellung aufgeben'}
          </button>
          <p className="ord-note">Die Bestellung geht direkt an den Laden.</p>
        </form>
      </div>
    );
  };

  const renderSkeleton = () => (
    <div className="ord-skeleton" aria-hidden="true">
      {[0, 1].map((block) => (
        <div key={block} className="ord-skeleton-block">
          <div className="ord-sk ord-sk-title" />
          {[0, 1, 2].map((row) => (
            <div key={row} className="ord-skeleton-row">
              <div className="ord-skeleton-text">
                <div className="ord-sk ord-sk-name" />
                <div className="ord-sk ord-sk-desc" />
              </div>
              <div className="ord-sk ord-sk-price" />
            </div>
          ))}
        </div>
      ))}
    </div>
  );

  const renderSection = (section) => {
    const { category, items, availability, open } = section;

    return (
      <section key={category.id} id={`cat-${category.id}`} className="ord-section">
        <div className="ord-section-head">
          <h2>{category.name}</h2>
          {category.description && <p>{category.description}</p>}
        </div>

        {!open ? (
          <div className="ord-locked">
            <LockIcon size={18} />
            <p>
              {availability.state === 'locked' ? (
                <>
                  Öffnet in{' '}
                  <strong className="ord-count">
                    {formatCountdown(availability.opensAt.getTime() - now)}
                  </strong>
                </>
              ) : (
                'Für heute geschlossen.'
              )}
            </p>
          </div>
        ) : (
          <ul className="ord-items">
            {items.map((product, itemIndex) => {
              const qty = cart.items[product.id] || 0;
              return (
                <li
                  key={product.id}
                  className="ord-item"
                  style={{ animationDelay: `${Math.min(itemIndex * 22, 160)}ms` }}
                >
                  <div className="ord-item-text">
                    <h3 className="ord-item-name">{product.name}</h3>
                    {product.description && (
                      <p className="ord-item-desc">{product.description}</p>
                    )}
                  </div>
                  <div className="ord-item-side">
                    <span className="ord-item-price">{euro(product.price)}</span>
                    <div className="ord-item-action">
                      {qty === 0 ? (
                        <button
                          type="button"
                          className="ord-add"
                          onClick={() => addItem(product.id)}
                          aria-label={`${product.name} hinzufügen`}
                        >
                          +
                        </button>
                      ) : (
                        <div className="ord-step">
                          <button
                            type="button"
                            className="ord-step-btn"
                            onClick={() => cart.remove(product.id)}
                            aria-label={`${product.name} weniger`}
                          >
                            −
                          </button>
                          <span
                            className={`ord-step-value ${bumpId === product.id ? 'is-bump' : ''}`}
                            aria-live="polite"
                          >
                            {qty}
                          </span>
                          <button
                            type="button"
                            className="ord-step-btn is-plus"
                            onClick={() => addItem(product.id)}
                            aria-label={`${product.name} mehr`}
                          >
                            +
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    );
  };

  const showOrderChrome = status === 'ready' && sections.length > 0 && (hasOpenItems || cart.count > 0);

  return (
    <div className="ord-page">
      <Head>
        <title>Sortiment | Jules Loden</title>
        <meta
          name="description"
          content="Sortiment von Jules Loden am Tegernsee: Marken für Küche, Haushalt und Alltag. Produkte wählen und direkt zur Abholung bestellen."
        />
        <meta name="theme-color" content="#0b3437" />
      </Head>

      <header className="ord-masthead">
        <div className="ord-masthead-inner">
          <div className="ord-topline">
            <span className="ord-brand">
              <LodenMark size={20} />
              Jules Loden
            </span>
            <span className="ord-loc">Am Tegernsee</span>
          </div>
          <h1 className="ord-title">Sortiment</h1>
          <p className="ord-lead">Der kleine Laden mit den großen Marken.</p>
        </div>
      </header>

      {status === 'ready' && sections.length > 0 && (
        <nav className="ord-nav" aria-label="Kategorien">
          <div className="ord-nav-inner">
            {sections.map((section) => {
              const id = section.category.id;
              const isActive = navActive === id;
              return (
                <button
                  key={id}
                  type="button"
                  className={`ord-nav-item ${isActive ? 'is-active' : ''}`}
                  onClick={() => scrollToCategory(id)}
                  aria-current={isActive ? 'true' : undefined}
                >
                  {section.category.name}
                </button>
              );
            })}
          </div>
        </nav>
      )}

      <div className="ord-layout">
        <main className="ord-menu">
          {status === 'loading' && renderSkeleton()}

          {status === 'error' && (
            <div className="ord-state">
              <h2>Das Sortiment lässt sich gerade nicht laden.</h2>
              <p>Prüf deine Verbindung und versuch es noch einmal.</p>
              <button type="button" className="ord-retry" onClick={() => load()}>
                Neu laden
              </button>
            </div>
          )}

          {status === 'ready' && sections.length === 0 && (
            <div className="ord-state">
              <h2>Das Sortiment ist gerade leer.</h2>
              <p>Wir räumen die Regale neu ein. Schau gleich noch einmal vorbei.</p>
              <button type="button" className="ord-retry" onClick={() => load()}>
                Neu laden
              </button>
            </div>
          )}

          {status === 'ready' && sections.map(renderSection)}

          <footer className="ord-footer">Jules Loden · Am Tegernsee</footer>
        </main>

        {showOrderChrome && (
          <aside className="ord-aside" aria-label="Deine Bestellung">
            {renderOrderPanel('aside')}
          </aside>
        )}
      </div>

      {showOrderChrome && cart.count > 0 && !receipt && (
        <div className="ord-bar">
          <button type="button" className="ord-bar-btn" onClick={() => setSheetOpen(true)}>
            <span className="ord-bar-count" key={cart.count}>
              {cart.count}
            </span>
            <span className="ord-bar-label">Zur Bestellung</span>
            <span className="ord-bar-total">{euro(cart.total)}</span>
          </button>
        </div>
      )}

      {sheetOpen && (
        <div className="ord-sheet-layer">
          <div
            className="ord-sheet-overlay"
            onClick={() => setSheetOpen(false)}
            aria-hidden="true"
          />
          <div
            className="ord-sheet"
            role="dialog"
            aria-modal="true"
            aria-label="Deine Bestellung"
            ref={sheetRef}
            tabIndex={-1}
          >
            <div className="ord-sheet-head">
              <span className="ord-sheet-grip" aria-hidden="true" />
              <button
                type="button"
                className="ord-sheet-close"
                onClick={() => setSheetOpen(false)}
                aria-label="Schließen"
              >
                ×
              </button>
            </div>
            <div className="ord-sheet-body">{renderOrderPanel('sheet')}</div>
          </div>
        </div>
      )}

      {receipt && (
        <div
          className="ord-done"
          role="dialog"
          aria-modal="true"
          aria-labelledby="ord-done-title"
          ref={doneRef}
          tabIndex={-1}
        >
          <div className="ord-done-inner">
            <span className="ord-done-seal" aria-hidden="true">
              <svg viewBox="0 0 52 52">
                <path d="M15 27.5l7.5 7.5L38 18.5" />
              </svg>
            </span>
            {receipt.id != null && <p className="ord-done-number">Bestellnummer {receipt.id}</p>}
            <h2 id="ord-done-title">Bestellung ist raus.</h2>
            <p className="ord-done-text">Der Laden hat deine Bestellung erhalten.</p>

            <div className="ord-receipt">
              <ul className="ord-receipt-lines">
                {receipt.lines.map((line) => (
                  <li key={line.id}>
                    <span>
                      {line.qty}× {line.name}
                    </span>
                    <span>{euro(line.itemTotal)}</span>
                  </li>
                ))}
              </ul>
              <div className="ord-total">
                <span>Gesamt</span>
                <strong>{euro(receipt.total)}</strong>
              </div>
              <dl className="ord-receipt-meta">
                <div>
                  <dt>Name</dt>
                  <dd>{receipt.name}</dd>
                </div>
                {receipt.place && (
                  <div>
                    <dt>Hinweis</dt>
                    <dd>{receipt.place}</dd>
                  </div>
                )}
                <div>
                  <dt>Zahlung</dt>
                  <dd>Jules Pay</dd>
                </div>
              </dl>
            </div>

            <button type="button" className="ord-submit" onClick={closeReceipt}>
              Noch etwas bestellen
            </button>
          </div>
        </div>
      )}

      {payOpen && (
        <div
          className="ord-pay"
          role="dialog"
          aria-modal="true"
          aria-labelledby="ord-pay-title"
          ref={payRef}
          tabIndex={-1}
        >
          <div className="ord-pay-inner">
            <div className="ord-pay-card" aria-hidden="true">
              <div className="ord-pay-card-top">
                <span className="ord-pay-card-brand">
                  <LodenMark size={18} /> Jules Loden
                </span>
                <span className="ord-pay-card-chip" />
              </div>
              <span className="ord-pay-card-label">Zu zahlen</span>
              <strong className="ord-pay-card-amount">{euro(checkoutTotal)}</strong>
              <div className="ord-pay-card-foot">
                <span>Jules Pay</span>
                <span>{checkoutName}</span>
              </div>
              <span className="ord-pay-card-sheen" />
            </div>

            <div className="ord-pay-status" aria-live="polite">
              <h2 id="ord-pay-title">
                {checkoutStep >= CHECKOUT_STEPS.length - 1
                  ? CHECKOUT_STEPS[CHECKOUT_STEPS.length - 1].title
                  : `${CHECKOUT_STEPS[checkoutStep].title}…`}
              </h2>
              <p>{CHECKOUT_STEPS[checkoutStep].text}</p>
            </div>

            <div className="ord-pay-bar" aria-hidden="true">
              <span
                style={{
                  width: `${((checkoutStep + 1) / CHECKOUT_STEPS.length) * 100}%`,
                }}
              />
            </div>

            <ol className="ord-pay-steps">
              {CHECKOUT_STEPS.map((step, index) => (
                <li
                  key={step.title}
                  className={
                    index < checkoutStep ? 'is-done' : index === checkoutStep ? 'is-active' : ''
                  }
                >
                  <span className="ord-pay-dot" aria-hidden="true">
                    {index < checkoutStep ? (
                      '✓'
                    ) : index === checkoutStep ? (
                      <span className="ord-pay-spinner" />
                    ) : (
                      index + 1
                    )}
                  </span>
                  <span>{step.title}</span>
                </li>
              ))}
            </ol>

            <p className="ord-pay-secure">
              <LockIcon size={16} /> Sichere Zahlung mit Jules Pay
            </p>
          </div>
        </div>
      )}
    </div>
  );
}

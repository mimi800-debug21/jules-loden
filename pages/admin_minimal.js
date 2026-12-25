import Head from 'next/head';
import { useState, useEffect } from 'react';
import Link from 'next/link';
import { LodenMark } from '../components/Icons';

export default function AdminPage() {
  const [loading, setLoading] = useState(true);

  // Simplified version to test build
  const loadProductsOrdersAndCategories = async () => {
    setLoading(false);
  };

  useEffect(() => {
    loadProductsOrdersAndCategories();
  }, []);

  return (
    <div className="staff adm">
      <Head>
        <title>Verwaltung | Jules Loden</title>
        <meta name="description" content="Verwaltung für Jules Loden: Bestellungen, Produkte und Kategorien." />
      </Head>

      <header className="appbar">
        <div className="appbar-inner">
          <Link href="/" className="appbar-brand">
            <span className="appbar-mark"><LodenMark size={18} /></span>
            <span className="appbar-name">Jules Loden</span>
            <span className="appbar-role">Verwaltung</span>
          </Link>
          <nav className="appbar-nav" aria-label="Bereiche">
            <Link href="/admin" className="appbar-link is-active">Verwaltung</Link>
            <Link href="/client" className="appbar-link">Sortiment</Link>
          </nav>
        </div>
      </header>

      <div className="staff-main adm-main">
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
          <div className="grid grid-2">
            <div className="panel">
              <h2>Eingehende Bestellungen</h2>
              <div className="order-list">
                <div className="empty">Keine Bestellungen vorhanden</div>
              </div>
            </div>

            <div className="panel">
              <h2>Produkte verwalten</h2>
              <div className="product-list">
                <h3>Vorhandene Produkte</h3>
                <div className="empty">Keine Produkte vorhanden</div>
              </div>
            </div>

            <div className="panel">
              <h2>Kategorien verwalten</h2>
              <div className="category-list">
                <h3>Vorhandene Kategorien</h3>
                <div className="empty">Keine Kategorien vorhanden</div>
              </div>
            </div>
          </div>
        )}

        <footer className="staff-footer">© 2026 Jules Loden · Verwaltung</footer>
      </div>
    </div>
  );
}

import Head from 'next/head';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { LodenMark } from '../components/Icons';

const SHELF_FALLBACK = [
  { name: 'Bestsellers', items: 'Tic Tac, HARIBO Goldbären, Mentos Fruit' },
  { name: 'Kaffee & Tee', items: 'Ovomaltine Klassiker, Kaba Kakaogetränk, Nestlé Nesquik' },
  { name: 'Frühstück & Vorrat', items: 'Kerrygold Original, Nutella, Kölln Müsli' },
  { name: 'Getränke', items: 'Apfelsaft naturtrüb, Milbona Haltbare, Landliebe Milch' },
  { name: 'Süßes & Snacks', items: 'Lindt Edelbitter, Toffifee, Leibniz Butterkeks' },
  { name: 'Haushalt', items: 'Ariel Actilift, Persil Waschmittel, Maga Waschmittel' },
  { name: 'Pflege', items: 'Nivea Creme' },
];

export default function Home() {
  const [shelf, setShelf] = useState(SHELF_FALLBACK);

  useEffect(() => {
    let alive = true;
    fetch('/api/menu')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!alive || !data || !Array.isArray(data.categories)) return;
        const products = Array.isArray(data.products) ? data.products : [];
        const rows = data.categories.map((category) => {
          const seenBrands = new Set();
          const labels = [];
          for (const product of products) {
            if (product.categoryId !== category.id) continue;
            const label = product.name.split(' ').slice(0, 2).join(' ');
            const brandKey = label.split(' ')[0].toLowerCase();
            if (seenBrands.has(brandKey)) continue;
            seenBrands.add(brandKey);
            labels.push(label);
            if (labels.length === 3) break;
          }
          return { name: category.name, items: labels.join(', ') };
        });
        if (rows.length > 0) setShelf(rows);
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);

  return (
    <div className="land-page">
      <Head>
        <title>Jules Loden | Der kleine Laden mit den großen Marken</title>
        <meta
          name="description"
          content="Jules Loden in Windisch: Marken für Küche, Haushalt und Alltag. Sortiment ansehen und direkt zur Abholung bestellen."
        />
        <meta name="theme-color" content="#0b3437" />
      </Head>

      <div className="land-wrap">
        <header className="land-top">
          <span className="land-brand">
            <LodenMark size={20} />
            Jules Loden
          </span>
          <span className="land-loc">In Windisch</span>
        </header>

        <main className="land-main">
          <section className="land-hero">
            <h1 className="land-title">Der kleine Laden mit den großen Marken.</h1>
            <p className="land-lead">
              Marken für Küche, Haushalt und Alltag. Stöbere im Sortiment und bestelle
              direkt zur Abholung.
            </p>
            <div className="land-actions">
              <Link href="/client" className="land-cta">
                Zum Sortiment
              </Link>
              <Link href="/waiter" className="land-cta-quiet">
                Bestellung aufnehmen
              </Link>
            </div>
          </section>

          <section className="land-shelf" aria-label="Im Sortiment">
            <h2>Im Sortiment</h2>
            <ul className="land-cats">
              {shelf.map((row) => (
                <li key={row.name}>
                  {row.name}
                  <span>{row.items}</span>
                </li>
              ))}
            </ul>
          </section>
        </main>

        <footer className="land-foot">
          <span>© 2026 Jules Loden · In Windisch</span>
          <nav aria-label="Zugänge">
            <Link href="/client">Sortiment</Link>
            <Link href="/waiter">Laden</Link>
            <Link href="/admin">Verwaltung</Link>
          </nav>
        </footer>
      </div>
    </div>
  );
}

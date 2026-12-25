import { useState } from 'react';
import Head from 'next/head';
import Link from 'next/link';
import { LodenMark } from '../../components/Icons';

export default function SignIn() {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();

    // Simple validation - in a real app you'd have proper authentication
    if (username === 'admin' && password === 'admin123') {
      window.location.href = '/admin';
    } else {
      setError('Ungültige Anmeldedaten.');
    }
  };

  return (
    <div className="staff">
      <Head>
        <title>Anmeldung | Jules Loden</title>
        <meta name="description" content="Anmeldung zur Verwaltung von Jules Loden." />
        <meta name="theme-color" content="#0b3437" />
      </Head>

      <main className="signin-main">
        <div className="signin-card">
          <Link href="/" className="signin-brand">
            <span className="appbar-mark"><LodenMark size={18} /></span>
            <span>Jules Loden</span>
            <span className="appbar-role">Verwaltung</span>
          </Link>

          <h1>Anmelden</h1>
          <p>Melde dich an, um Bestellungen und Sortiment zu verwalten.</p>

          {error && (
            <div className="signin-error" role="alert">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="signin-form">
            <div className="form-group">
              <label htmlFor="username">Benutzername</label>
              <input
                type="text"
                id="username"
                className="field-input"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                autoComplete="username"
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="password">Passwort</label>
              <input
                type="password"
                id="password"
                className="field-input"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="current-password"
                required
              />
            </div>

            <div className="signin-actions">
              <button type="submit" className="ord-submit">Anmelden</button>
              <Link href="/" className="ord-submit ord-submit-quiet">Zurück</Link>
            </div>
          </form>
        </div>
      </main>
    </div>
  );
}

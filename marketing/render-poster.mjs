// Print marketing/poster.html to public/marketing/jules-loden-qr-a4.pdf with headless Chrome.
// Run:  node marketing/render-poster.mjs
// Needs: Google Chrome installed (or set CHROME_PATH).
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const CHROME = process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const PORT = 9335;
const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..');
const htmlPath = path.join(here, 'poster.html');
const outPdf = path.join(root, 'public', 'marketing', 'jules-loden-qr-a4.pdf');
fs.mkdirSync(path.dirname(outPdf), { recursive: true });

const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'jl-pdf-'));
const chrome = spawn(
  CHROME,
  [
    '--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check',
    `--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`, 'about:blank',
  ],
  { stdio: 'ignore' }
);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function getWs() {
  for (let i = 0; i < 80; i++) {
    try {
      const list = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json();
      const t = list.find((x) => x.type === 'page');
      if (t) return t.webSocketDebuggerUrl;
    } catch {}
    await sleep(200);
  }
  throw new Error('Chrome did not start');
}

const ws = new WebSocket(await getWs());
await new Promise((res, rej) => {
  ws.addEventListener('open', res, { once: true });
  ws.addEventListener('error', rej, { once: true });
});
let seq = 0;
const pending = new Map();
ws.addEventListener('message', (ev) => {
  const m = JSON.parse(ev.data);
  if (m.id) {
    const p = pending.get(m.id);
    pending.delete(m.id);
    if (!p) return;
    if (m.error) p.reject(new Error(JSON.stringify(m.error)));
    else p.resolve(m.result);
  }
});
const send = (method, params = {}) =>
  new Promise((resolve, reject) => {
    const i = ++seq;
    pending.set(i, { resolve, reject });
    ws.send(JSON.stringify({ id: i, method, params }));
  });
await send('Page.enable');
await send('Runtime.enable');

async function evalJs(expression) {
  const r = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
  if (r.exceptionDetails) throw new Error('eval failed: ' + (r.exceptionDetails.exception?.description || r.exceptionDetails.text));
  return r.result.value;
}

try {
  await send('Emulation.setDeviceMetricsOverride', { width: 900, height: 1200, deviceScaleFactor: 1, mobile: false });
  await send('Page.navigate', { url: pathToFileURL(htmlPath).href });
  for (let i = 0; i < 100; i++) {
    const ready = await evalJs(`document.readyState === 'complete' && document.images.length > 0 && [...document.images].every((img) => img.complete && img.naturalWidth > 0)`).catch(() => false);
    if (ready) break;
    await sleep(150);
  }
  const fonts = await evalJs(`document.fonts.ready.then(() => ({ manrope: document.fonts.check('800 24px Manrope'), newsreader: document.fonts.check('400 44px Newsreader') }))`);
  if (!fonts.manrope || !fonts.newsreader) {
    throw new Error('Web fonts did not load. Check the internet connection and run again.');
  }
  const pdf = await send('Page.printToPDF', {
    printBackground: true,
    preferCSSPageSize: true,
    paperWidth: 8.2677,
    paperHeight: 11.6929,
    marginTop: 0,
    marginBottom: 0,
    marginLeft: 0,
    marginRight: 0,
    displayHeaderFooter: false,
    scale: 1,
  });
  fs.writeFileSync(outPdf, Buffer.from(pdf.data, 'base64'));
  console.log('Wrote', outPdf, fs.statSync(outPdf).size, 'bytes');
} catch (e) {
  console.error('Failed:', e.message || e);
  process.exitCode = 1;
} finally {
  try { ws.close(); } catch {}
  try { chrome.kill(); } catch {}
  await sleep(400);
  try { fs.rmSync(profile, { recursive: true, force: true }); } catch {}
}

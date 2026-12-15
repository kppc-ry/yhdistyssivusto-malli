// Ajetaan rakennuksen jälkeen (npm run build -> postbuild).
// Laskee sivujen omille inline-skripteille tiivisteet ja lisää
// Content-Security-Policy-otsakkeen tiedostoon dist/_headers.
// Jos sivustolle lisätään ulkoinen palvelu (esim. Behold-syöte), sen osoite pitää lisätä tänne.
import { readFileSync, writeFileSync, readdirSync, statSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join } from 'node:path';

const DIST = 'dist';
const html = [];
(function kay(d) {
  for (const n of readdirSync(d)) {
    const p = join(d, n);
    if (statSync(p).isDirectory()) kay(p);
    else if (n.endsWith('.html')) html.push(p);
  }
})(DIST);

const tiivisteet = new Set();
for (const f of html) {
  for (const m of readFileSync(f, 'utf8').matchAll(/<script(?![^>]*\ssrc=)[^>]*>([\s\S]*?)<\/script>/g)) {
    if (m[1].trim()) tiivisteet.add(`'sha256-${createHash('sha256').update(m[1]).digest('base64')}'`);
  }
}

const csp = [
  "default-src 'self'",
  `script-src 'self' ${[...tiivisteet].sort().join(' ')} https://static.cloudflareinsights.com`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data:",
  "font-src 'self'",
  "connect-src 'self' https://cloudflareinsights.com",
  "frame-ancestors 'self'",
  "base-uri 'self'",
  "form-action 'self'",
  "object-src 'none'",
  'upgrade-insecure-requests',
].join('; ');

const polku = join(DIST, '_headers');
const vanha = readFileSync(polku, 'utf8');
const merkki = '  X-Frame-Options: SAMEORIGIN';
if (!vanha.includes(merkki)) throw new Error('dist/_headers: X-Frame-Options-riviä ei löytynyt');
writeFileSync(polku, vanha.replace(merkki, `${merkki}\n  Content-Security-Policy: ${csp}`));
console.log(`CSP lisätty: ${tiivisteet.size} skriptitiivistettä, ${html.length} sivua`);

// Yhteydenottolomakkeen vastaanotto ja tapahtumien haku (tapahtumat.ts). Muut osoitteet palvellaan suoraan kansiosta dist/.
// Viesti välitetään yhdistyksen Google-skriptille (google-skripti/lomake.gs), joka lähettää sen sähköpostilla.
// Henkilötietoja ei tallenneta eikä kirjoiteta lokiin.
import { aiheet } from '../src/lib/forms.ts';
import { JASENLOMAKE_AUKI } from '../src/lib/jasenyys.ts';
import { jasenhakemus } from './jasenhakemus.ts';
import { tapahtumat, type KalenteriEnv } from './tapahtumat.ts';

interface Env extends KalenteriEnv {
  ASSETS: { fetch(req: Request): Promise<Response> };
  LOMAKE_RAJA?: { limit(o: { key: string }): Promise<{ success: boolean }> };
  LOMAKE_URL?: string;
  LOMAKE_AVAIN?: string;
}

const MAX_BYTES = 32_000;
const json = (data: unknown, status = 200, extra: Record<string, string> = {}) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', ...extra },
  });
const virhe = (status: number, message: string, extra?: Record<string, string>) => json({ success: false, message }, status, extra);

const rivi = (v: unknown, max: number) => (typeof v === 'string' ? v.replace(/[\u0000-\u001f\u007f]+/g, ' ').trim().slice(0, max) : '');
const teksti = (v: unknown, max: number) =>
  typeof v === 'string' ? v.replace(/\r\n?/g, '\n').replace(/[\u0000-\u0009\u000b-\u001f\u007f]+/g, ' ').trim().slice(0, max) : '';

const EMAIL = /^[^\s@<>",;]+@[^\s@<>",;]+\.[^\s@<>",;]+$/;

function yhteydenottoTiedot(d: Record<string, unknown>) {
  const nimi = rivi(d.nimi, 100);
  const email = rivi(d.email, 200);
  const puhelin = rivi(d.puhelin, 40);
  const viesti = teksti(d.viesti, 5000);
  const aihe = aiheet.find((a) => a.label === d.aihe)?.label;
  if (!nimi || !viesti || !aihe || !EMAIL.test(email)) return null;
  // Alle 18-vuotiaan viesti merkitään otsikkoon, jotta se tunnistetaan ja poistetaan heti, kun asia on hoidettu.
  if (d.alle18 === true) {
    return { nimi, email, puhelin, aihe: `${aihe} (alle 18 v.)`, viesti: `HUOM: lähettäjä on alle 18-vuotias. Poista tämä viesti ja vastauksesi, kun asia on hoidettu.\n\n${viesti}` };
  }
  return { nimi, email, puhelin, aihe, viesti };
}

async function vastaanota(req: Request, env: Env, tarkista: (d: Record<string, unknown>) => Record<string, string> | null): Promise<Response> {
  if (req.method !== 'POST') return virhe(405, 'Vain POST.', { Allow: 'POST' });
  if (req.headers.get('Origin') !== new URL(req.url).origin) return virhe(403, 'Lähetä viesti sivuston lomakkeella.');
  if (!req.headers.get('Content-Type')?.toLowerCase().startsWith('application/json')) return virhe(415, 'Väärä sisältötyyppi.');

  if (env.LOMAKE_RAJA) {
    const { success } = await env.LOMAKE_RAJA.limit({ key: req.headers.get('CF-Connecting-IP') ?? 'tuntematon' });
    if (!success) return virhe(429, 'Liian monta viestiä. Odota hetki.');
  }

  if (Number(req.headers.get('Content-Length') ?? 0) > MAX_BYTES) return virhe(413, 'Viesti on liian pitkä.');
  const raaka = await req.text();
  if (raaka.length > MAX_BYTES) return virhe(413, 'Viesti on liian pitkä.');
  let d: Record<string, unknown>;
  try {
    d = JSON.parse(raaka);
    if (!d || typeof d !== 'object' || Array.isArray(d)) throw new Error();
  } catch {
    return virhe(400, 'Virheellinen viesti.');
  }
  // Roskapostiansa: ihmiset eivät täytä tätä. Botille vastataan kuin kaikki olisi kunnossa.
  if (d.ansa) return json({ success: true });

  const tiedot = tarkista(d);
  if (!tiedot) return virhe(400, 'Tarkista lomakkeen tiedot.');

  if (!env.LOMAKE_URL || !env.LOMAKE_AVAIN) {
    console.error('Lomake: LOMAKE_URL tai LOMAKE_AVAIN puuttuu');
    return virhe(503, 'Lomake ei ole vielä käytössä.');
  }
  try {
    const res = await fetch(env.LOMAKE_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...tiedot, avain: env.LOMAKE_AVAIN }),
      signal: AbortSignal.timeout(20_000),
    });
    const vastaus = (await res.json().catch(() => null)) as { ok?: boolean; syy?: string } | null;
    if (!res.ok || vastaus?.ok !== true) throw new Error(`HTTP ${res.status} ${vastaus?.syy ?? 'ei JSON-vastausta'}`);
    return json({ success: true });
  } catch (e) {
    console.error('Lomake: välitys epäonnistui:', e instanceof Error ? e.message : 'tuntematon virhe');
    return virhe(502, 'Viestin välitys epäonnistui.');
  }
}

export default {
  async fetch(req: Request, env: Env): Promise<Response> {
    const { pathname } = new URL(req.url);
    if (pathname === '/api/yhteydenotto') return vastaanota(req, env, yhteydenottoTiedot);
    if (pathname === '/api/jasenhakemus') {
      if (!JASENLOMAKE_AUKI) return virhe(503, 'Jäsenlomake ei ole vielä käytössä.');
      return vastaanota(req, env, (d) => jasenhakemus(d, rivi, EMAIL));
    }
    if (pathname === '/api/tapahtumat') return tapahtumat(req, env);
    if (pathname.startsWith('/api/')) return virhe(404, 'Ei löydy.');
    return env.ASSETS.fetch(req);
  },
};

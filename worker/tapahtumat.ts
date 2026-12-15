// Tapahtumien haku julkisesta kalenterista palvelimella. Kävijän selain ei ota yhteyttä Googleen,
// eikä kävijästä välitetä Googlelle mitään tietoja (ei IP-osoitetta, selainta eikä evästeitä).
// KALENTERI_ICAL (wrangler.jsonc) on kalenterin julkinen iCal-osoite. Se ei ole salainen.
import { tulevat, type Tapahtuma } from './ical.ts';
export interface KalenteriEnv { KALENTERI_ICAL?: string }

const VALIMUISTI_MS = 5 * 60_000;
const VARALLA_MS = 60 * 60_000; // jos Google ei vastaa, näytetään enintään tunnin vanhat tiedot
let muisti: { aika: number; tapahtumat: Tapahtuma[] } | null = null;

const json = (data: unknown, status = 200, cache = 'no-store') =>
  new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': cache, 'X-Content-Type-Options': 'nosniff' },
  });

// Yksittäinen haku epäonnistuu joskus. Siksi Cloudflaren välimuisti (vain onnistuneet vastaukset) ja uusi yritys.
async function hae(ical: string): Promise<string> {
  let syy = 'tuntematon virhe';
  for (let yritys = 0; yritys < 3; yritys++) {
    if (yritys) await new Promise((ok) => setTimeout(ok, 400 * yritys));
    try {
      const asetukset = {
        signal: AbortSignal.timeout(2_500),
        cf: { cacheEverything: true, cacheTtlByStatus: { '200-299': 300, '300-599': -1 } },
      };
      const res = await fetch(ical, asetukset as RequestInit);
      if (res.ok) return await res.text();
      syy = `HTTP ${res.status}`;
    } catch (e) {
      syy = e instanceof Error ? e.message : syy;
    }
  }
  throw new Error(syy);
}

export async function tapahtumat(req: Request, env: KalenteriEnv): Promise<Response> {
  if (req.method !== 'GET') return json({ virhe: 'Vain GET.' }, 405);
  const ical = env.KALENTERI_ICAL;
  if (!ical) return json({ kytketty: false, tapahtumat: [] });

  if (!muisti || Date.now() - muisti.aika > VALIMUISTI_MS) {
    try {
      muisti = { aika: Date.now(), tapahtumat: tulevat(await hae(ical)) };
    } catch (e) {
      console.error('Kalenteri: haku epäonnistui:', e instanceof Error ? e.message : 'tuntematon virhe');
      if (!muisti || Date.now() - muisti.aika > VARALLA_MS) return json({ virhe: 'Tapahtumia ei saatu haettua.' }, 502);
      muisti.tapahtumat = muisti.tapahtumat.filter((t) => Date.parse(t.end.dateTime ?? t.end.date ?? '') > Date.now());
    }
  }
  return json({ kytketty: true, ical, tapahtumat: muisti.tapahtumat }, 200, 'public, max-age=60');
}

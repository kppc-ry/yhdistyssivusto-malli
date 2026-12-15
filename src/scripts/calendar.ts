// Tapahtumat sivuston omasta rajapinnasta (worker/tapahtumat.ts). Selain ei ota yhteyttä Googleen. Ei evästeitä.
type GEvent = {
  summary?: string; description?: string; location?: string;
  start: { date?: string; dateTime?: string }; end: { date?: string; dateTime?: string };
  demo?: boolean;
};

const TZ = 'Europe/Helsinki';
const TEXT = {
  empty: 'Ei tulevia tapahtumia – seuraa Instagramia, niin kuulet ensimmäisenä!',
  error: 'Tapahtumia ei juuri nyt saatu haettua. Kokeile hetken päästä uudelleen tai katso Instagram.',
  notConfigured: 'Tapahtumakalenteria ei ole vielä kytketty. Seuraa Instagramia!',
};

const fmt = (opts: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat('fi-FI', { timeZone: TZ, ...opts });
const fDay = fmt({ day: 'numeric' });
const fMonth = fmt({ month: 'short' });
const fWeekday = fmt({ weekday: 'short', day: 'numeric', month: 'numeric' });
const fTime = fmt({ hour: '2-digit', minute: '2-digit' });

function demoEvents(): GEvent[] {
  const d = (days: number, h: number) => { const x = new Date(); x.setDate(x.getDate() + days); x.setHours(h, 0, 0, 0); return x.toISOString(); };
  return [
    { summary: 'Talkoot: tila kuntoon', location: 'Esimerkkilä', description: 'Esimerkkitapahtuma – oikeat tapahtumat tulevat Google-kalenterista.', start: { dateTime: d(5, 17) }, end: { dateTime: d(5, 20) }, demo: true },
    { summary: 'Nuorten vaikuttajaryhmän ideailta', location: 'Esimerkkilä', description: 'Esimerkkitapahtuma.', start: { dateTime: d(12, 18) }, end: { dateTime: d(12, 20) }, demo: true },
    { summary: 'Biljardi- ja peliturnaus', location: 'Esimerkkilä', description: 'Esimerkkitapahtuma.', start: { dateTime: d(19, 16) }, end: { dateTime: d(19, 21) }, demo: true },
  ];
}

function stripHtml(s = '') {
  const doc = new DOMParser().parseFromString(s, 'text/html');
  const t = (doc.body.textContent ?? '').replace(/\s+/g, ' ').trim();
  return t.length > 180 ? t.slice(0, 177) + '…' : t;
}

function whenText(e: GEvent) {
  if (e.start.date) {
    // Koko päivän tapahtuma (end.date on eksklusiivinen)
    const s = new Date(e.start.date + 'T12:00:00');
    const end = new Date((e.end.date ?? e.start.date) + 'T12:00:00'); end.setDate(end.getDate() - 1);
    return s.toDateString() === end.toDateString() ? `${fWeekday.format(s)} · koko päivä` : `${fWeekday.format(s)}–${fWeekday.format(end)}`;
  }
  const s = new Date(e.start.dateTime!); const en = new Date(e.end.dateTime ?? e.start.dateTime!);
  return `${fWeekday.format(s)} · klo ${fTime.format(s)}–${fTime.format(en)}`;
}

type Vastaus = { kytketty: boolean; ical?: string; tapahtumat: GEvent[] };
async function fetchEvents(): Promise<Vastaus> {
  const res = await fetch('/api/tapahtumat', { headers: { Accept: 'application/json' }, signal: AbortSignal.timeout(10_000) });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

export async function initEvents(root: HTMLElement) {
  const status = root.querySelector<HTMLElement>('[data-status]')!;
  const list = root.querySelector<HTMLOListElement>('[data-list]')!;
  const tpl = root.querySelector<HTMLTemplateElement>('[data-tpl]')!;
  const fb = root.querySelector<HTMLElement>('[data-fallback]')!;
  const fbText = root.querySelector<HTMLElement>('[data-fallback-text]')!;
  const { demo } = root.dataset;
  const limit = Number(root.dataset.limit) || 3;

  const fallback = (msg: string) => { status.textContent = ''; fbText.textContent = msg; fb.hidden = false; };

  let events: GEvent[];
  try {
    const v = await fetchEvents();
    if (!v.kytketty) {
      if (!demo) return fallback(TEXT.notConfigured);
      events = demoEvents().slice(0, limit);
    } else {
      events = v.tapahtumat.slice(0, limit);
      const tilaa = root.querySelector<HTMLAnchorElement>('[data-ical]');
      if (tilaa && v.ical) { tilaa.href = v.ical; tilaa.hidden = false; }
    }
  } catch (err) {
    console.warn('Kalenterihaku epäonnistui', err);
    if (!demo) return fallback(TEXT.error);
    events = demoEvents().slice(0, limit);
  }
  if (!events.length) return fallback(TEXT.empty);

  for (const e of events) {
    const node = tpl.content.cloneNode(true) as DocumentFragment;
    const start = new Date(e.start.dateTime ?? e.start.date + 'T12:00:00');
    node.querySelector('.event__day')!.textContent = fDay.format(start);
    node.querySelector('.event__month')!.textContent = fMonth.format(start).replace('.', '');
    node.querySelector('.event__when')!.textContent = whenText(e);
    const h = node.querySelector('.event__title')!;
    const title = e.summary || 'Tapahtuma';
    h.textContent = title;
    if (e.demo) { const b = document.createElement('span'); b.className = 'event__demo'; b.textContent = 'ESIMERKKI'; h.append(b); }
    node.querySelector('.event__where')!.textContent = e.location ? `📍 ${e.location}` : '';
    node.querySelector('.event__desc')!.textContent = stripHtml(e.description);
    list.append(node);
  }
  status.textContent = '';
}

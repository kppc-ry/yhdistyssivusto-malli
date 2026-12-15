// Julkisen iCal-kalenterin tulkinta: tulevat tapahtumat, myös toistuvat, poikkeuksineen ja peruutuksineen.
// Vain alla olevat kentät päätyvät sivustolle. Osallistujia ja järjestäjiä ei välitetä.
import ICAL from 'ical.js';

type Hetki = { date?: string; dateTime?: string };
export type Tapahtuma = { summary: string; description: string; location: string; start: Hetki; end: Hetki };

const MAX_TAPAHTUMIA = 50;
const MAX_TOISTOJA = 3000;
const hetki = (t: ICAL.Time): Hetki => (t.isDate ? { date: t.toString() } : { dateTime: t.toJSDate().toISOString() });
const ms = (t: ICAL.Time) => t.toJSDate().getTime();

export function tulevat(ics: string, nyt = Date.now()): Tapahtuma[] {
  const kalenteri = new ICAL.Component(ICAL.parse(ics));
  for (const tz of kalenteri.getAllSubcomponents('vtimezone')) {
    const tzid = String(tz.getFirstPropertyValue('tzid'));
    if (!ICAL.TimezoneService.has(tzid)) ICAL.TimezoneService.register(tz);
  }
  const loppu = nyt + 366 * 86_400_000;
  const tulos: { aika: number; t: Tapahtuma }[] = [];
  const lisaa = (e: ICAL.Event, start: ICAL.Time, end: ICAL.Time) => {
    if (String(e.component.getFirstPropertyValue('status') ?? '').toUpperCase() === 'CANCELLED') return;
    if (String(e.component.getFirstPropertyValue('class') ?? '').toUpperCase() === 'PRIVATE') return;
    // Koko päivän tapahtuma näkyy päivän loppuun asti (palvelin on UTC-ajassa)
    if (ms(end) <= nyt || ms(start) > loppu) return;
    tulos.push({ aika: ms(start), t: { summary: e.summary ?? '', description: e.description ?? '', location: e.location ?? '', start: hetki(start), end: hetki(end) } });
  };

  const kaikki = kalenteri.getAllSubcomponents('vevent').map((c) => new ICAL.Event(c));
  const paat = new Map(kaikki.filter((e) => !e.isRecurrenceException()).map((e) => [e.uid, e]));
  for (const e of kaikki) {
    if (!e.isRecurrenceException()) continue;
    const paa = paat.get(e.uid);
    if (paa) paa.relateException(e);
    else lisaa(e, e.startDate, e.endDate);
  }
  for (const e of paat.values()) {
    if (!e.isRecurring()) { lisaa(e, e.startDate, e.endDate); continue; }
    const it = e.iterator();
    for (let i = 0, t = it.next(); t && i < MAX_TOISTOJA && ms(t) <= loppu; i++, t = it.next()) {
      const o = e.getOccurrenceDetails(t);
      lisaa(o.item, o.startDate, o.endDate);
    }
  }
  return tulos.sort((a, b) => a.aika - b.aika).slice(0, MAX_TAPAHTUMIA).map((x) => x.t);
}

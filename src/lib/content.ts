import { getEntry, render } from 'astro:content';
import type { ImageMetadata } from 'astro';

type DataName = 'yleiset' | 'aukioloajat' | 'etusivu' | 'toiminta' | 'hallitus' | 'jasenyydet' | 'kokouskutsut' | 'kumppanit';

export async function getData<N extends DataName>(name: N) {
  const entry = await getEntry(name, name);
  if (!entry) throw new Error(`Sisältötiedosto puuttuu: src/content/data/${name}.yml`);
  return entry.data;
}

/** Hakee tekstiosion (src/content/tekstit/<kieli>/<id>.md) ja palauttaa otsikon + renderöitävän sisällön. */
export async function getText(id: string, lang = 'fi') {
  const entry = await getEntry('tekstit', `${lang}/${id}`);
  if (!entry) throw new Error(`Teksti puuttuu: src/content/tekstit/${lang}/${id}.md`);
  const { Content } = await render(entry);
  return { ...entry.data, Content };
}

// CMS tallentaa kuvat kansioon src/assets/uploads. Kuva haetaan tiedostonimellä,
// joten polun muoto (alku "/", "src/..." tms.) ei haittaa. Astro optimoi kuvat buildissa.
const uploads = import.meta.glob<{ default: ImageMetadata }>(
  '/src/assets/uploads/**/*.{jpg,jpeg,png,webp,avif,gif,svg,JPG,JPEG,PNG,WEBP}',
  { eager: true },
);
export function resolveImage(path?: string | null): ImageMetadata | undefined {
  if (!path) return undefined;
  const name = path.split('/').pop()?.toLowerCase();
  const hit = Object.entries(uploads).find(([p]) => p.split('/').pop()?.toLowerCase() === name);
  return hit?.[1].default;
}

/** "Nuorten *oma* paikka" → tähtien väliset sanat keltaisella tussifontilla. */
export function highlight(s: string): string {
  const esc = s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
  return esc.replace(/\*(.+?)\*/g, '<span class="hl">$1</span>');
}

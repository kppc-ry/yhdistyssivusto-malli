// Sisältökokoelmat. Kaikki sisältö on tiedostoissa src/content/ ja sitä muokataan Pages CMS:llä.
import { defineCollection } from 'astro:content';
import { z } from 'astro/zod';
import { glob } from 'astro/loaders';

const one = (file: string) => glob({ pattern: file, base: './src/content/data' });
const str = z.string().nullish().transform((v) => v ?? '');

const yleiset = defineCollection({
  loader: one('yleiset.yml'),
  schema: z.object({
    nimi: z.string(),
    lyhenne: z.string(),
    kuvaus: z.string(),
    sahkoposti: str,
    puhelin: str,
    osoite: z.object({ katu: str, postinumero: str, kaupunki: str }),
    ytunnus: str,
    instagram: str,
    tiktok: str,
  }),
});

const aukioloajat = defineCollection({
  loader: one('aukioloajat.yml'),
  schema: z.object({
    tiedote: str,
    ajat: z.array(z.object({ paivat: z.string(), kellonaika: z.string(), lisatieto: str })).default([]),
    poikkeukset: str,
  }),
});

const etusivu = defineCollection({
  loader: one('etusivu.yml'),
  schema: z.object({
    hero_label: str,
    hero_otsikko: z.string(),
    hero_teksti: str,
    hero_kuva: str,
    hero_kuva_alt: str,
    tagit: z.array(z.string()).default([]),
    tilastot: z.array(z.object({ luku: z.string(), teksti: z.string() })).default([]),
  }),
});

const ikoni = z.string().default('kruunu');
const toiminta = defineCollection({
  loader: one('toiminta.yml'),
  schema: z.object({
    arvot: z.array(z.object({ otsikko: z.string(), teksti: str, ikoni })).default([]),
    tilassa: z.array(z.object({ otsikko: z.string(), teksti: str, ikoni })).default([]),
    periaatteet: z.array(z.object({ otsikko: z.string(), teksti: str, ikoni })).default([]),
  }),
});

const jasenyydet = defineCollection({
  loader: one('jasenyydet.yml'),
  schema: z.object({
    jasenyydet: z.array(z.object({ id: z.string(), nimi: z.string(), hinta: str, kuvaus: str })).min(1),
  }),
});

const kokouskutsut = defineCollection({
  loader: one('kokouskutsut.yml'),
  schema: z.object({
    kutsut: z.array(z.object({ otsikko: z.string(), aika: z.string(), paikka: str, julkaistu: str, asiat: str })).nullish().transform((v) => v ?? []),
  }),
});

const hallitus = defineCollection({
  loader: one('hallitus.yml'),
  schema: z.object({
    jasenet: z.array(z.object({ nimi: z.string(), rooli: z.string(), kuva: str, kuvaus: str })).default([]),
    toimijat: z.array(z.object({ nimi: z.string(), rooli: z.string(), kuvaus: str })).default([]),
  }),
});

const kumppanit = defineCollection({
  loader: one('kumppanit.yml'),
  schema: z.object({
    kumppanit: z
      .array(z.object({ nimi: z.string(), logo: str, linkki: str, kuvaus: str }))
      .default([]),
  }),
});

const tekstit = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/tekstit' }),
  schema: z.object({ otsikko: z.string(), label: str, ingressi: str }),
});

export const collections = { yleiset, aukioloajat, etusivu, toiminta, jasenyydet, kokouskutsut, hallitus, kumppanit, tekstit };

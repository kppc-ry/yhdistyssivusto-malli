# Yhdistyksen verkkosivuston malli

Avoin mallipohja pienelle yhdistykselle: Astro-sivusto, sisällönhallinta selaimessa (Pages CMS), tapahtumat julkisesta Google-kalenterista sekä yhteydenotto- ja jäsenlomake. Ei seurantaa eikä analytiikkaa.

Alun perin KortePohjan nuorten Puolesta Community ry:n (KPPC) sivuston pohja. Kaikki sisällöt ovat esimerkkejä.

## Aloitus

Tarvitset Node.js 22.23.4:n tai uudemman.

```bash
npm ci
npm run dev      # http://localhost:4321
npm run build    # valmis sivusto: dist/
```

Windows Smart App Control voi estää kuvakirjaston. Silloin: `NO_SHARP=1 npm run build` (Git Bash).

## Ota käyttöön omalle yhdistykselle

1. Tee mallista **oma, yksityinen repo**. Sisällöissä on usein henkilötietoja.
2. Vaihda yhdistyksen tiedot: `src/content/`, `astro.config.mjs` (osoite), `public/robots.txt`, `src/components/Logo.astro` (logo), `src/styles/global.css` (värit) ja sivujen otsikot ja kuvaukset kansiossa `src/pages/`.
3. Etsi puuttuvat tiedot: `grep -rn "TÄYDENNÄ" src` ja esimerkit: `grep -rniE "esimerk|example" src public google-skripti astro.config.mjs`.
4. Julkaise Cloudflare Workersissa: *Workers & Pages → Import a repository*, build `npm run build`, deploy `npx wrangler deploy`. Nimi on tiedostossa `wrangler.jsonc`.
5. Kytke [Pages CMS](https://app.pagescms.org) repoon. Kentät ovat tiedostossa `.pages.yml`.

## Tapahtumakalenteri

Lisää kalenterin **julkinen** iCal-osoite kohtaan `KALENTERI_ICAL` tiedostossa `wrangler.jsonc`. Älä käytä salaista iCal-osoitetta. Aseta kalenterin kutsujen näyttäminen pois, jotta ulkopuolisen kutsu ei tule sivulle.

## Yhteydenottolomake

Lomake on oletuksena pois. Kulku: selain → Worker → Google Apps Script → sähköposti.

1. Vaihda `VASTAANOTTAJA` tiedostossa `google-skripti/lomake.gs` ja lisää koodi Apps Script -projektiin yhdistyksen omalla tilillä.
2. Aja `asenna`, hyväksy oikeudet ja kopioi avain lokista.
3. Ota käyttöön verkkosovelluksena: suorita *minä*, käyttöoikeus *kaikki*. Kopioi `/exec`-osoite.
4. Lisää Workeriin **Secret**-tyyppisinä `LOMAKE_URL` ja `LOMAKE_AVAIN`.
5. Täydennä tietosuojaseloste. Lisää build-muuttuja `PUBLIC_CONTACT_FORM=true`, julkaise ja testaa.
6. Aja `asennaPoisto` kerran. Se poistaa joka yö vanhat lomakeviestit: muut saapumista seuraavan vuoden lopussa ja alle 18-vuotiaiden (lomakkeen valintaruutu) viimeistään 60 päivän kuluttua. Muuta ajat yhdistyksenne päätösten mukaisiksi (`NUORET_PAIVAA`, `poistaVanhat`).

## Jäsenlomake

Pois käytöstä, kunnes `JASENLOMAKE_AUKI` (`src/lib/jasenyys.ts`) on `true`. Päättäkää ensin jäsenmaksuista, alaikäisistä, jäsenrekisteristä ja säilytysajoista.

## Tietoturva ja tietosuoja

- Älä tallenna salaisuuksia repoon. `PUBLIC_`-muuttujat näkyvät kaikille.
- Pyydä lupa nimiin ja kuviin. Älä julkaise lasten tietoja ilman asianmukaista lupaa.
- Tietosuojaseloste on vain runko. Tarkista se ja käsittelysopimukset ennen julkaisua.
- Rakennuksen jälkeen `scripts/csp.mjs` lisää sivuille Content-Security-Policy-otsakkeen. Jos lisäät ulkoisen palvelun (esim. somesyöte), lisää sen osoitteet sinne.
- `public/_headers` estää hakukoneet `workers.dev`-osoitteessa, ei omassa osoitteessa.
- Päivitykset: `npm audit` ja testattu rakennus ennen julkaisua.

Haavoittuvuudet: katso [SECURITY.md](SECURITY.md).

## Lisenssi

Koodi ja esimerkkisisällöt: [MIT](LICENSE). KPPC:n nimi, logo ja varsinaisen sivuston tekstit ja kuvat eivät kuulu lisenssiin. Riippuvuuksilla ja fonteilla on omat lisenssinsä (`node_modules/*/LICENSE`).

## In English

Finnish website template for small associations: Astro, Cloudflare Workers, Pages CMS, public iCal events and privacy-conscious forms. All content is placeholder. MIT licensed. Forms are disabled by default.

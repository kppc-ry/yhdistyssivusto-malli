// Käyttöliittymän kiinteät tekstit. Englanninkielinen versio: kopioi tiedostoksi en.ts ja käännä.
export const ui = {
  skip: 'Siirry sisältöön',
  menu: 'Valikko',
  close: 'Sulje valikko',
  nav: [
    { href: '/nuorisotila/', label: 'Nuorisotila' },
    { href: '/tapahtumat/', label: 'Tapahtumat' },
    { href: '/yhdistys/', label: 'Yhdistys' },
    { href: '/yhteistyo/', label: 'Yhteistyö' },
    { href: '/yhteystiedot/', label: 'Yhteystiedot' },
  ],
  cta: { href: '/tue-toimintaa/', label: 'Tue toimintaa' },
  events: {
    loading: 'Haetaan tapahtumia…',
    empty: 'Ei tulevia tapahtumia – seuraa Instagramia, niin kuulet ensimmäisenä!',
    error: 'Tapahtumia ei juuri nyt saatu haettua. Kokeile hetken päästä uudelleen tai katso Instagram.',
    notConfigured: 'Tapahtumakalenteria ei ole vielä kytketty.',
    all: 'Kaikki tapahtumat',
    demo: 'ESIMERKKI',
  },
};
export type UI = typeof ui;

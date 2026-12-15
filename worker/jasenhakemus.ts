// Jäsenhakemuksen tarkistus. Hakemus kulkee samaa reittiä kuin yhteydenotto. Tietoja ei tallenneta Workeriin.
// Kerätään vain tarpeellinen: nimi ja kotipaikka (yhdistyslaki 11 §) sekä sähköposti. Ei henkilötunnusta, osoitetta tai syntymäaikaa.
type Siisti = (v: unknown, max: number) => string;

export function jasenhakemus(d: Record<string, unknown>, rivi: Siisti, emailOk: RegExp) {
  const jasenyys = rivi(d.jasenyys, 60);
  const nimi = rivi(d.nimi, 100);
  const kotipaikka = rivi(d.kotipaikka, 80);
  const email = rivi(d.email, 200);
  const yritys = rivi(d.yritys, 120);
  const ytunnus = rivi(d.ytunnus, 9);
  if (!jasenyys || !nimi || !kotipaikka || !emailOk.test(email) || d.sitoumus !== true) return null;
  if (yritys ? !/^\d{7}-\d$/.test(ytunnus) : !!ytunnus) return null;
  const viesti = [
    'JÄSENHAKEMUS',
    `Jäsenyys: ${jasenyys}`,
    ...(yritys ? [`Yritys tai yhteisö: ${yritys}`, `Y-tunnus: ${ytunnus}`, `Yhteyshenkilö: ${nimi}`] : [`Täydellinen nimi: ${nimi}`]),
    `Kotipaikka: ${kotipaikka}`,
    `Sähköposti: ${email}`,
    '',
    'Hakija on ilmoittanut sitoutuvansa yhdistyksen sääntöihin.',
    'Vie tiedot jäsenluetteloon vasta, kun jäsen on hyväksytty, ja poista sitten tämä viesti.',
  ].join('\n');
  return { nimi, email, puhelin: '', aihe: 'Jäsenhakemus', viesti };
}

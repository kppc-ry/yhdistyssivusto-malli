/**
 * Yhteydenottolomakkeen viestit sähköpostiin.
 * Ohje: README.md → Yhteydenottolomake. Tämä ajetaan yhdistyksen omalla Google-tilillä.
 *
 * Säilytysaika (esimerkki, päättäkää omanne): lomakeviestit poistetaan viimeistään saapumista
 * seuraavan kalenterivuoden lopussa. Alle 18-vuotiaiden viestit poistetaan käsin heti, kun asia
 * on hoidettu; poistaVanhat() poistaa ne varmuuden vuoksi myös automaattisesti NUORET_PAIVAA päivän jälkeen.
 */
var VASTAANOTTAJA = 'info@example.org' /* VAIHDA */;
var TUNNISTE = 'Uusi viesti nettisivujen lomakkeelta'; // jokaisen lomakeviestin ensimmäinen rivi
var NUORET_PAIVAA = 60;

/** Aja tämä kerran: luo salaisen avaimen ja näyttää sen lokissa. Uusi ajo näyttää saman avaimen. */
function asenna() {
  var p = PropertiesService.getScriptProperties();
  var avain = p.getProperty('AVAIN');
  if (!avain) {
    avain = (Utilities.getUuid() + Utilities.getUuid()).replace(/-/g, '');
    p.setProperty('AVAIN', avain);
  }
  MailApp.getRemainingDailyQuota(); // pyytää samalla luvan sähköpostin lähettämiseen
  Logger.log('Kopioi tämä avain Cloudflareen: ' + avain);
}

function doPost(e) {
  try {
    var d = JSON.parse(e.postData.contents);
    var avain = PropertiesService.getScriptProperties().getProperty('AVAIN');
    if (!avain || d.avain !== avain) return vastaa({ ok: false, syy: 'avain' });

    MailApp.sendEmail({
      to: VASTAANOTTAJA,
      replyTo: d.email,
      name: 'Nettisivut',
      subject: 'Nettisivut: ' + d.aihe + ' – ' + d.nimi,
      body:
        'Uusi viesti nettisivujen lomakkeelta. Vastaa tähän viestiin, niin vastaus menee lähettäjälle.\n\n' +
        'Aihe: ' + d.aihe + '\nNimi: ' + d.nimi + '\nSähköposti: ' + d.email +
        '\nPuhelin: ' + (d.puhelin || '–') + '\n\nViesti:\n' + d.viesti + '\n',
    });
    return vastaa({ ok: true });
  } catch (err) {
    return vastaa({ ok: false, syy: 'virhe' });
  }
}

function vastaa(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}

/**
 * Poistaa vanhat lomakeviestit vastauksineen (koko keskustelu) roskakoriin. Gmail tyhjentää roskakorin 30 päivässä.
 * Joulukuussa poistetaan edellisen vuoden viestit, jotta ne ovat kokonaan poissa vuoden loppuun mennessä.
 */
function poistaVanhat() {
  var nyt = new Date();
  var vuosi = nyt.getFullYear() - (nyt.getMonth() === 11 ? 0 : 1);
  var raja = new Date(vuosi, 0, 1);
  var nuoretRaja = new Date(nyt.getTime() - NUORET_PAIVAA * 24 * 3600 * 1000);
  var poistettu = poista_('"' + TUNNISTE + '" -in:trash', function (t) { return t.getLastMessageDate() < raja; })
    + poista_('"' + TUNNISTE + '" subject:"alle 18 v." -in:trash', function (t) { return t.getLastMessageDate() < nuoretRaja; });
  Logger.log('Poistettu ' + poistettu + ' keskustelua.');
}

function poista_(haku, vanha) {
  var maara = 0;
  for (var alku = 0; ; alku += 100) {
    var ketjut = GmailApp.search(haku, alku, 100);
    if (!ketjut.length) break;
    var pois = ketjut.filter(vanha);
    if (pois.length) { GmailApp.moveThreadsToTrash(pois); maara += pois.length; alku -= pois.length; }
    if (ketjut.length < 100) break;
  }
  return maara;
}

/** Aja tämä kerran: poisto käynnistyy joka yö noin klo 3. */
function asennaPoisto() {
  ScriptApp.getProjectTriggers().forEach(function (t) {
    if (t.getHandlerFunction() === 'poistaVanhat') ScriptApp.deleteTrigger(t);
  });
  ScriptApp.newTrigger('poistaVanhat').timeBased().everyDays(1).atHour(3).create();
  poistaVanhat();
}

// Yhteydenottolomakkeen aiheet. Avain (id) näkyy linkeissä: /yhteystiedot/?aihe=vapaaehtoinen#lomake
export const aiheet = [
  { id: 'yleinen', label: 'Yleinen kysymys' },
  { id: 'vapaaehtoinen', label: 'Haluan vapaaehtoiseksi' },
  { id: 'nuori', label: 'Olen nuori ja haluan mukaan (esim. vaikuttajaryhmä)' },
  { id: 'yhteistyo', label: 'Yhteistyö tai yritysyhteistyö' },
  { id: 'lahjoitus', label: 'Tavaralahjoitus' },
  { id: 'palaute', label: 'Palaute' },
] as const;
export type AiheId = (typeof aiheet)[number]['id'];
export const formLink = (aihe: AiheId) => `/yhteystiedot/?aihe=${aihe}#lomake`;

// Lokale voortgang (OPS-01), schema 2 (1.0-data wordt niet overgezet): vrijgespeelde levels, sterren per level en de gekozen bal. Geen pogingen, geen geluidskeuze.
// `opslag` = localStorage (of iets met getItem/setItem). Welke ballen vrij zijn volgt uit het totaal aantal sterren.
import { LEVELS, BALLEN } from './levels.js';

export const SLEUTEL = 'stuitertuin.voortgang';
export const SCHEMA = 2;

export const leegProfiel = () => ({ schema: SCHEMA, ontgrendeld: 1, sterren: {}, bal: BALLEN[0].id });

export const totaalSterren = p => Object.values(p.sterren).reduce((a, b) => a + b, 0);
export const vrijeBallen = p => BALLEN.filter(b => totaalSterren(p) >= b.sterren);

// Ongeldige of ontbrekende velden vallen terug op de standaard; onleesbaar of onbekend schema = alles standaard.
export function leesProfiel(opslag) {
  const p = leegProfiel();
  let ruw;
  try { ruw = JSON.parse(opslag.getItem(SLEUTEL)); } catch { return p; }
  if (ruw?.schema !== SCHEMA) return p;
  if (Number.isInteger(ruw.ontgrendeld)) p.ontgrendeld = Math.min(Math.max(ruw.ontgrendeld, 1), LEVELS.length);
  for (const lv of LEVELS) {
    const n = ruw.sterren?.[lv.nr];
    if ([1, 2, 3].includes(n)) p.sterren[lv.nr] = n;
  }
  if (vrijeBallen(p).some(b => b.id === ruw.bal)) p.bal = ruw.bal;
  return p;
}

// false = bewaren lukt niet; de aanroeper houdt het profiel in het geheugen en kan opnieuw proberen.
export function schrijfProfiel(opslag, p) {
  try { opslag.setItem(SLEUTEL, JSON.stringify(p)); return true; } catch { return false; }
}

export function verwerkGewonnen(p, nr, aantalSterren) {
  const profiel = {
    ...p,
    sterren: { ...p.sterren, [nr]: Math.max(p.sterren[nr] ?? 0, aantalSterren) },
    ontgrendeld: Math.min(Math.max(p.ontgrendeld, nr + 1), LEVELS.length),
  };
  const had = new Set(vrijeBallen(p).map(b => b.id));
  return { profiel, nieuweBallen: vrijeBallen(profiel).filter(b => !had.has(b.id)) };
}

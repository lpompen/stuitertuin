// Stuitertuin 1.1: doorlopend parcours. Vaste stap 1/30 s, geen DOM, geen toeval.
//
// INTERFACE (T2 bouwt hierop)
//   s = nieuweRonde(lv)            lv uit levels.js: {nr, wereld, naam, finish, ringen, tegels, kuilen}
//                                  ringen [a, b, hoogte]; tegels en kuilen [a, b]; a/b = ticks, inclusief
//   stap(s, tik)                   één tick; tik = er is net op het veld of op Stuiter gedrukt
//   vooruit(klok, s, dt, pakTik)   per frame (dt in s), klok = nieuweKlok(). pakTik() geeft één keer true per
//                                  aanraking. Geeft het aantal ticks, of 'onderbroken' bij een gat > 250 ms
//                                  (toon dan pauze). Pauze = vooruit niet aanroepen en de wachtende tik wissen.
//   zone([a, b], marge)            wereld-x [van, tot] om te tekenen; ringen met marge MAAT.R, rest zonder
//   herhaal(lv, tikTicks), kloon(s)   voor bot en tests
//
// RONDE: fase 'klaar' | 'spelen' | 'gewonnen' | 'opnieuw'. In 'klaar' start de eerste tik de beweging (geen duw).
//   Daarna zet een tik v = +20 (aangedreven val); meer tikken doen niets tot het eerstvolgende vloercontact.
//   Het contact geeft v = -23 na een tik, anders -16. Kuil bij contact = 'opnieuw'; t >= finish = 'gewonnen'.
//
// VELDEN van s
//   t, x (= 3t), y (omlaag positief, 0 = bal op de vloer), v, vorige {x, y} (om te interpoleren)
//   Scherm: balcentrum y = MAAT.VLOER_Y + y, x = MAAT.BAL_X + (wereld-x - s.x). Ringopening op VLOER_Y - hoogte.
//   aangedreven, score, reeks, ringen[i] = null (open) | true (raak) | false (gemist)
//   tegels[i] = al geraakt (elke tegel telt eenmaal), tikken (aangenomen ticks)
//   gebeurtenissen: T2 leest en leegt de lijst. {soort}:
//     'sprong'     aangedreven stuit (vloercontact na een tik)
//     'treffer'    {ring, punten, reeks}
//     'belaccent'  tegelijk met de treffer die de reeks op 3 brengt
//     'tegel'      {tegel}, +1, alleen de eerste keer per ronde
//     'gemist'     {ring}, reeks terug op 0 (alleen beeld)
//     'val'        contact in een kuil, fase wordt 'opnieuw'
//     'gewonnen'   finish (lichtlint) gehaald
export const MAAT = {
  DT: 1 / 30, VX: 3, R: 18, RING_H: 115,
  V_START: -16, V_TIK: 20, V_STERK: -23, G: 0.5,
  BREED: 1080, HOOG: 810, VLOER_Y: 620, BAL_X: 340,
  MAX_INHAAL: 8, MAX_GAT: 0.25,
};

export const zone = ([a, b], marge = 0) => [a * MAAT.VX - marge, b * MAAT.VX + marge];
const binnen = (t, [a, b]) => t >= a && t <= b;

export function nieuweRonde(lv) {
  return {
    lv, fase: 'klaar', t: 0, x: 0, y: 0, v: MAAT.V_START, vorige: { x: 0, y: 0 }, aangedreven: false,
    score: 0, reeks: 0, ringen: lv.ringen.map(() => null), tegels: lv.tegels.map(() => false), tikken: [], gebeurtenissen: [],
  };
}

// SCO-01, volgorde: invoer, positie, ring, vloer/kuil, gemiste ring, finish.
export function stap(s, tik) {
  if (s.fase === 'klaar') { if (tik) s.fase = 'spelen'; return; }
  if (s.fase !== 'spelen') return;
  const { lv } = s, meld = (soort, extra) => s.gebeurtenissen.push({ soort, ...extra });
  s.t++;
  s.vorige = { x: s.x, y: s.y };
  if (tik && !s.aangedreven) { s.v = MAAT.V_TIK; s.aangedreven = true; s.tikken.push(s.t); }

  const y0 = s.y;
  s.v += MAAT.G;
  s.y += s.v;
  s.x = s.t * MAAT.VX;

  lv.ringen.forEach((r, i) => {
    if (s.ringen[i] !== null || !binnen(s.t, r) || !(y0 < -r[2] && s.y >= -r[2])) return;
    s.ringen[i] = true;
    const punten = Math.min(++s.reeks, 3);
    s.score += punten;
    meld('treffer', { ring: i, punten, reeks: s.reeks });
    if (s.reeks === 3) meld('belaccent');
  });

  if (s.y >= 0) {
    s.y = 0;
    if (lv.kuilen.some(k => binnen(s.t, k))) { s.fase = 'opnieuw'; meld('val'); return; }
    if (s.aangedreven) {
      meld('sprong');
      const tegel = lv.tegels.findIndex(p => binnen(s.t, p));
      // Eenmaal per tegel: anders levert snel natikken op de vloer elke tick een punt op.
      if (tegel >= 0 && !s.tegels[tegel]) { s.tegels[tegel] = true; s.score++; meld('tegel', { tegel }); }
    }
    s.v = s.aangedreven ? MAAT.V_STERK : MAAT.V_START;
    s.aangedreven = false;
  }

  lv.ringen.forEach(([, b], i) => {
    if (s.ringen[i] === null && s.t >= b) { s.ringen[i] = false; s.reeks = 0; meld('gemist', { ring: i }); }
  });

  if (s.t >= lv.finish) { s.fase = 'gewonnen'; meld('gewonnen'); }
}

export function nieuweKlok() { return { acc: 0 }; }
export function vooruit(klok, s, dt, pakTik) {
  if (dt > MAAT.MAX_GAT) { klok.acc = 0; return 'onderbroken'; }
  klok.acc += dt;
  let n = 0;
  // De resterende tijd blijft staan voor het volgende frame (SIM-01).
  while (klok.acc >= MAAT.DT - 1e-9 && n < MAAT.MAX_INHAAL) { stap(s, pakTik()); klok.acc -= MAAT.DT; n++; }
  return n;
}

export function herhaal(lv, tikTicks) {
  const s = nieuweRonde(lv), set = new Set(tikTicks);
  stap(s, true); // starttik
  while (s.fase === 'spelen') stap(s, set.has(s.t + 1));
  return s;
}

export const kloon = s => ({ ...s, ringen: [...s.ringen], tegels: [...s.tegels], tikken: [...s.tikken], gebeurtenissen: [] });

// Invoer, spellus, schermen. De simulatie bepaalt de uitkomst; hier wordt alleen gelezen en getoond.
import { MAAT, nieuweRonde, stap, nieuweKlok, vooruit } from './sim.js';
import { LEVELS, WERELDEN, BALLEN, sterren } from './levels.js';
import { leesProfiel, schrijfProfiel, verwerkGewonnen, vrijeBallen, totaalSterren } from './opslag.js';
import { maakTekenaar } from './teken.js';
import { maakGeluid } from './geluid.js';
import { VERSIE } from './versie.js';

const $ = id => document.getElementById(id);
const alle = s => document.querySelectorAll(s);
const GELUID_SLEUTEL = 'stuitertuin.geluid';
// Geblokkeerde opslag (privémodus) mag het spel niet stoppen.
const opslag = (() => {
  try { return window.localStorage; } catch { return { getItem: () => null, setItem: () => { throw new Error('geen opslag'); } }; }
})();

let profiel = leesProfiel(opslag);
let geluidAan = true;
try { geluidAan = opslag.getItem(GELUID_SLEUTEL) !== 'uit'; } catch { /* standaard aan */ }
const geluid = maakGeluid({ aan: geluidAan });
const tekenaar = maakTekenaar($('veld'));
const rustig = matchMedia('(prefers-reduced-motion: reduce)').matches;

// Toestanden: start, kies, klaar, spelen, pauze, gewonnen, opnieuw. Alleen 'spelen' laat de simulatie lopen.
let toestand = 'start', ronde = nieuweRonde(LEVELS[0]), klok = nieuweKlok(), tikKlaar = false;
let voorPauze = 'klaar', wachtEinde = 0, laatsteTijd = performance.now(), belTimer = 0;

const meld = tekst => { $('meld').textContent = tekst; };
const isEinde = () => toestand === 'gewonnen' || toestand === 'opnieuw';

function stil() {
  clearTimeout(belTimer);
  geluid.stopAlles();
}
// iOS start audio alleen vanuit een aanraking: speel start resume(), stopAlles houdt het onhoorbaar.
function ontgrendel() {
  geluid.speel('sprong');
  stil();
}

function toon(naam) {
  for (const p of ['start', 'kies', 'pauze', 'einde']) $('p-' + p).hidden = p !== naam;
  $('hud').hidden = !['klaar', 'spelen', 'pauze', 'gewonnen', 'opnieuw'].includes(toestand);
  $('b-stuiter').hidden = $('b-pauze').hidden = !['klaar', 'spelen'].includes(toestand);
}

function zetToestand(t) {
  toestand = t;
  tikKlaar = false; // een tik van vóór een overlay mag later geen stuit worden
  if (!['spelen', 'gewonnen', 'opnieuw'].includes(t)) stil(); // het laatste effect van de ronde klinkt uit
  if (t === 'start') { toon('start'); $('b-speel').focus(); }
  else if (t === 'kies') { bouwKeuze(); toon('kies'); }
  else if (t === 'klaar' || t === 'spelen') toon(null);
  else if (t === 'pauze') { toon('pauze'); $('b-doorgaan').focus(); }
  else eindscherm();
}

// ---------- bewaren (OPS-01) ----------
function bewaar() {
  let gelukt = schrijfProfiel(opslag, profiel);
  try { opslag.setItem(GELUID_SLEUTEL, geluidAan ? 'aan' : 'uit'); } catch { gelukt = false; }
  $('bewaar').hidden = gelukt;
}

// ---------- ronde ----------
function kies(nr) {
  const lv = LEVELS[nr - 1];
  if (!lv) return;
  stil();
  ronde = nieuweRonde(lv);
  klok = nieuweKlok();
  tekenaar.reset();
  $('hint').hidden = false;
  zetToestand('klaar');
  werkHudBij();
  meld(`Ronde ${nr}, ${lv.naam}. Tik om te stuiteren.`);
}

function werkHudBij() {
  $('score').textContent = ronde.score;
  $('reeks').textContent = ronde.reeks;
  $('voortgang').value = ronde.t / ronde.lv.finish;
}

function eindscherm() {
  const gewonnen = toestand === 'gewonnen', nr = ronde.lv.nr, aantal = sterren(ronde);
  let nieuw = [];
  if (gewonnen) {
    ({ profiel, nieuweBallen: nieuw } = verwerkGewonnen(profiel, nr, aantal));
    bewaar();
  }
  $('e-titel').textContent = gewonnen ? 'Gewonnen' : 'Opnieuw';
  $('e-sterren').textContent = gewonnen ? '★'.repeat(aantal) + '☆'.repeat(3 - aantal) : '';
  $('e-sterren').setAttribute('aria-label', `${aantal} van 3 sterren`);
  $('e-score').textContent = `Score ${ronde.score}`;
  $('e-bal').textContent = nieuw.length ? `Nieuwe bal: ${nieuw.map(b => b.naam).join(', ')}!` : '';
  $('b-verder').hidden = !gewonnen || nr === LEVELS.length;
  $('b-opnieuw').textContent = gewonnen ? 'Speel nog eens' : 'Opnieuw';
  $('b-opnieuw').className = gewonnen ? 'uitslag' : 'uitslag hoofd';
  for (const b of alle('.uitslag')) b.disabled = true;
  wachtEinde = 0.3; // ST-02: knoppen actief na 300 ms zichtbare tijd
  toon(null);
  const dit = ronde;
  setTimeout(() => ronde === dit && isEinde() && toon('einde'), 600); // eerst het resultaat in beeld
  meld(`${$('e-titel').textContent}. ${$('e-score').textContent}.${gewonnen ? ` ${aantal} van 3 sterren.` : ''}`);
}

// ---------- keuzescherm ----------
function knop(inhoud, doen) {
  const b = document.createElement('button');
  b.innerHTML = inhoud;
  b.onclick = doen;
  return b;
}

function bouwKeuze() {
  $('werelden').replaceChildren(...WERELDEN.flatMap((naam, w) => {
    const kop = document.createElement('h3'), rij = document.createElement('div');
    kop.textContent = naam;
    rij.className = 'rij';
    rij.append(...LEVELS.filter(lv => lv.wereld === w).map(lv => {
      const open = lv.nr <= profiel.ontgrendeld, n = profiel.sterren[lv.nr] ?? 0;
      const b = knop(`${lv.nr}<small>${open ? '★'.repeat(n) + '☆'.repeat(3 - n) : '🔒'}</small>`, () => { ontgrendel(); kies(lv.nr); });
      b.disabled = !open;
      b.setAttribute('aria-label', `Ronde ${lv.nr}, ${lv.naam}, ${open ? n + ' sterren' : 'op slot'}`);
      return b;
    }));
    return [kop, rij];
  }));
  const vrij = new Set(vrijeBallen(profiel).map(b => b.id));
  $('ballen-kop').textContent = `Ballen · ${totaalSterren(profiel)} ★`;
  $('ballen').replaceChildren(...BALLEN.map(bal => {
    const open = vrij.has(bal.id);
    const b = knop(`<i style="background:${bal.kleur}"></i>${open ? bal.naam : `🔒 ${bal.sterren} ★`}`, () => {
      profiel.bal = bal.id;
      bewaar();
      for (const k of $('ballen').children) k.setAttribute('aria-pressed', k === b);
    });
    b.disabled = !open;
    b.setAttribute('aria-pressed', profiel.bal === bal.id);
    b.setAttribute('aria-label', open ? bal.naam : `${bal.naam}, op slot tot ${bal.sterren} sterren`);
    return b;
  }));
}

// ---------- invoer ----------
function tik() {
  if (toestand === 'klaar') { ontgrendel(); stap(ronde, true); zetToestand('spelen'); laatsteTijd = performance.now(); } // starttik stuit niet
  else if (toestand === 'spelen') tikKlaar = true;
}
// Hele speelveld én de knop. Elke vinger telt: een rustende hand mag het tikken niet blokkeren.
for (const el of [$('veld'), $('b-stuiter')]) el.addEventListener('pointerdown', e => {
  e.preventDefault();
  if (e.button === 0) tik();
});
// iOS telt pas het loslaten betrouwbaar als gebruikersgebaar.
for (const el of [$('veld'), $('b-stuiter')]) el.addEventListener('pointerup', () => { if (ronde.tikken.length === 0) ontgrendel(); });
// Toetsenbord en schermlezer geven een klik zonder aanwijzer (detail 0).
$('b-stuiter').addEventListener('click', e => { if (e.detail === 0) tik(); });
window.addEventListener('keydown', e => {
  if (e.code === 'Escape') return pauzeer();
  if (e.code !== 'Space' || e.target.closest?.('button')) return; // op een knop doet de browser zelf de klik
  e.preventDefault();
  if (!e.repeat) tik();
});

function pauzeer() {
  if (toestand !== 'klaar' && toestand !== 'spelen') return;
  voorPauze = toestand;
  zetToestand('pauze');
}
document.addEventListener('visibilitychange', () => { if (document.hidden) { pauzeer(); stil(); } });

function toonGeluid() {
  for (const b of alle('.geluid')) {
    b.textContent = geluidAan ? '🔊 Geluid aan' : '🔇 Geluid uit';
    b.setAttribute('aria-pressed', geluidAan);
  }
}
for (const b of alle('.geluid')) b.onclick = () => {
  geluidAan = !geluidAan;
  geluid.zet(geluidAan);
  ontgrendel();
  toonGeluid();
  bewaar();
};

$('b-speel').onclick = () => { ontgrendel(); kies(profiel.ontgrendeld); };
$('b-kies').onclick = () => zetToestand('kies');
$('b-terug').onclick = () => zetToestand('start');
$('b-pauze').onclick = pauzeer;
$('b-doorgaan').onclick = () => { ontgrendel(); laatsteTijd = performance.now(); zetToestand(voorPauze); };
$('b-verder').onclick = () => kies(ronde.lv.nr + 1);
$('b-opnieuw').onclick = () => kies(ronde.lv.nr);
for (const b of alle('.naar-start')) b.onclick = () => zetToestand('start');
$('b-bewaar').onclick = bewaar;

// ---------- spellus ----------
function verwerkGebeurtenissen() {
  const lijst = ronde.gebeurtenissen.splice(0);
  const winst = lijst.some(g => g.soort === 'gewonnen');
  for (const { soort, ring } of lijst) {
    if (soort === 'treffer') tekenaar.feest(ronde, ring);
    if (soort === 'gemist' || (winst && soort !== 'gewonnen')) continue;
    if (soort === 'belaccent') belTimer = setTimeout(() => geluid.speel('belaccent'), 150); // na de treffer
    else geluid.speel(soort);
  }
}

function lus(nu) {
  const dt = Math.max(0, (nu - laatsteTijd) / 1000);
  laatsteTijd = nu;
  if (toestand === 'spelen') {
    const res = vooruit(klok, ronde, dt, () => { const t = tikKlaar; tikKlaar = false; return t; });
    if (res === 'onderbroken') pauzeer();
    verwerkGebeurtenissen();
    if (ronde.tikken.length) $('hint').hidden = true; // ST-01: uitleg weg na de eerste aangenomen stuit
    werkHudBij();
    if (ronde.fase === 'gewonnen' || ronde.fase === 'opnieuw') zetToestand(ronde.fase);
  }
  if (wachtEinde > 0 && !$('p-einde').hidden) {
    wachtEinde -= Math.min(dt, 0.05);
    if (wachtEinde <= 0) for (const b of alle('.uitslag')) b.disabled = false;
  }
  const a = toestand === 'spelen' || (toestand === 'pauze' && voorPauze === 'spelen') ? Math.min(1, klok.acc / MAAT.DT) : 1;
  tekenaar.teken(ronde, a, profiel.bal, toestand === 'pauze' ? 0 : Math.min(dt, 0.05), rustig);
  requestAnimationFrame(lus);
}

new ResizeObserver(() => tekenaar.maat()).observe($('veld'));
tekenaar.maat();
$('versie').textContent = 'versie ' + VERSIE;
toonGeluid();
zetToestand('start');
requestAnimationFrame(lus);
if (new URLSearchParams(location.search).has('dev')) {
  window.__stuitertuin = { kies, get staat() { return { toestand, ronde, profiel, geluidAan }; } };
}
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('./sw.js');

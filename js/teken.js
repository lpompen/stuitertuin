// Presentatie: meelopende camera, tuin per wereld, ringen, muziektegels, kuilen, lichtlint en bal. Leest de simulatie alleen.
import { MAAT, zone } from './sim.js';
import { BALLEN } from './levels.js';

const { BREED, HOOG, VLOER_Y, BAL_X, R, VX } = MAAT;
const BODEM = VLOER_Y + R; // y = 0 in de simulatie is het balcentrum op de vloer

// Per wereld: Zaadje, Kas, Regen, Zon.
const TUINEN = [
  { lucht: ['#8fd3f4', '#dff4fd'], heuvel: '#a9dc8e', gras: '#6dbb5a', aarde: '#a8764a', bloem: '#e8447f' },
  { lucht: ['#bfeadb', '#eefaf3'], heuvel: '#9ed3b4', gras: '#58a978', aarde: '#8f6246', bloem: '#9a45d0' },
  { lucht: ['#8ca5bd', '#cdd9e3'], heuvel: '#86ab95', gras: '#4f8a66', aarde: '#6f5646', bloem: '#2f6fd0' },
  { lucht: ['#ffc371', '#ffeabf'], heuvel: '#d9cf6a', gras: '#b3b23f', aarde: '#b27a3c', bloem: '#e04a1c' },
];

export function maakTekenaar(canvas) {
  const ctx = canvas.getContext('2d');
  let schaal = 1, dx = 0, dy = 0, tijd = 0, zak = 0, blaadjes = [];

  function maat() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(canvas.clientWidth * dpr);
    canvas.height = Math.round(canvas.clientHeight * dpr);
    // Uniform schalen: de veilige ruimte 1080x810 is altijd zichtbaar (UI-01).
    schaal = Math.min(canvas.width / BREED, canvas.height / HOOG);
    dx = (canvas.width - BREED * schaal) / 2;
    dy = (canvas.height - HOOG * schaal) / 2;
  }

  const reset = () => { blaadjes = []; zak = 0; };

  // Deeltjes staan in wereldcoördinaten, zodat ze met de baan meeschuiven.
  function feest(s, i) {
    const r = s.lv.ringen[i], [van, tot] = zone(r);
    for (let n = 0; n < 12; n++) {
      const a = (n / 12) * Math.PI * 2;
      blaadjes.push({ x: (van + tot) / 2, y: VLOER_Y - r[2], vx: Math.cos(a) * 190, vy: Math.sin(a) * 190 - 90, t: 0, kleur: n % 2 ? '#ffd23f' : TUINEN[s.lv.wereld].bloem });
    }
  }

  function bol(x, y, r, kleur) {
    ctx.fillStyle = kleur;
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  }
  function ovaal(x, y, rx, ry, draai, kleur) {
    ctx.fillStyle = kleur;
    ctx.beginPath(); ctx.ellipse(x, y, rx, ry, draai, 0, Math.PI * 2); ctx.fill();
  }
  function tekst(s, x, y, grootte, kleur) {
    ctx.fillStyle = kleur; ctx.textAlign = 'center';
    ctx.font = `800 ${grootte}px system-ui, -apple-system, "Segoe UI", sans-serif`;
    ctx.fillText(s, x, y);
  }

  // Herhaalt iets elke `stap` eenheden over de volle breedte, verschoven met de camera.
  function herhaal(stap, schuif, l, r, doe) {
    const eerste = Math.floor((l + schuif) / stap) - 1;
    for (let i = eerste; i * stap - schuif < r + stap; i++) doe(i * stap - schuif, i);
  }

  function achtergrond(wereld, camera, l, r, top, onder, rustig) {
    const t = TUINEN[wereld];
    const g = ctx.createLinearGradient(0, top, 0, BODEM);
    g.addColorStop(0, t.lucht[0]); g.addColorStop(1, t.lucht[1]);
    ctx.fillStyle = g; ctx.fillRect(l, top, r - l, onder - top);
    if (wereld === 3) { bol(900, 170, 74, '#ffe27a'); bol(900, 170, 54, '#ffd23f'); }
    else herhaal(430, camera * 0.1, l, r, (x, i) => {
      const k = wereld === 2 ? '#e6edf3' : '#ffffff', y = i % 2 ? 130 : 200;
      bol(x - 38, y + 8, 28, k); bol(x, y - 6, 42, k); bol(x + 42, y + 10, 26, k);
    });
    herhaal(460, camera * 0.35, l - 300, r + 300, (x, i) => ovaal(x, BODEM, 320, i % 2 ? 120 : 165, 0, t.heuvel));
    if (wereld === 1) { // glazen kas
      ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.lineWidth = 6; ctx.beginPath();
      herhaal(180, camera * 0.5, l, r, x => { ctx.moveTo(x, BODEM); ctx.lineTo(x, 260); ctx.lineTo(x + 90, 180); ctx.lineTo(x + 180, 260); ctx.lineTo(x, 260); });
      ctx.stroke();
    }
    if (wereld === 2) {
      ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = 3; ctx.beginPath();
      for (let i = 0; i < 40; i++) {
        const x = (i * 137) % BREED, y = (i * 91 + (rustig ? 0 : tijd * 380)) % (BODEM - 20);
        ctx.moveTo(x, y); ctx.lineTo(x - 5, y + 20);
      }
      ctx.stroke();
    }
    ctx.fillStyle = t.gras; ctx.fillRect(l, BODEM, r - l, 26);
    ctx.fillStyle = t.aarde; ctx.fillRect(l, BODEM + 26, r - l, onder - BODEM - 26);
    herhaal(70, camera, l, r, (x, i) => {
      ovaal(x, BODEM + 18, 8, 3, 0, 'rgba(255,255,255,0.35)');
      ovaal(x + 30, BODEM + 62 + (i & 1) * 40, 10, 6, 0, 'rgba(0,0,0,0.12)');
    });
  }

  // Kuil: donker gat met rood-witte randpaaltjes (vorm én kleur, UI-02).
  function kuil(van, tot, onder) {
    ctx.fillStyle = '#2a1a12'; ctx.fillRect(van, BODEM, tot - van, onder - BODEM);
    for (const x of [van - 7, tot + 7]) {
      ctx.fillStyle = '#d7261e'; ctx.fillRect(x - 6, BODEM - 14, 12, 18);
      ctx.fillStyle = '#ffffff'; ctx.fillRect(x - 6, BODEM - 8, 12, 6);
    }
  }

  function tegel(van, tot, geraakt) {
    const x = (van + tot) / 2, breed = tot - van;
    ctx.fillStyle = geraakt ? '#ffd23f' : '#ffffff';
    ctx.strokeStyle = '#5b3fa8'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.roundRect(van, BODEM - 4, breed, 20, 6); ctx.fill(); ctx.stroke();
    tekst('♪', x, BODEM + 52, 38, '#ffffff');
  }

  // Lichtlint: de finish. Gloed door brede doorzichtige lijnen, zonder filters.
  function lint(x, rustig) {
    const golf = rustig ? 0 : tijd * 4;
    ctx.fillStyle = '#7a5230'; ctx.fillRect(x - 5, 150, 10, BODEM - 150);
    ctx.lineCap = 'round';
    for (const [dik, kleur] of [[34, 'rgba(255,230,120,0.3)'], [18, 'rgba(255,215,60,0.65)'], [6, '#ffffff']]) {
      ctx.strokeStyle = kleur; ctx.lineWidth = dik; ctx.beginPath();
      for (let y = 160; y <= BODEM; y += 20) ctx.lineTo(x + Math.sin(y / 45 + golf) * 12, y);
      ctx.stroke();
    }
    tekst('★', x, 140, 54, '#e0a100');
  }

  // Ring in twee helften, zodat de bal er zichtbaar doorheen valt.
  function ring(van, tot, y, staat, kleur, voor) {
    const x = (van + tot) / 2, half = (tot - van) / 2;
    const k = staat === false ? '#9aa3ab' : kleur;
    ctx.strokeStyle = k; ctx.lineWidth = 9;
    ctx.beginPath(); ctx.ellipse(x, y, half, 15, 0, voor ? 0 : Math.PI, voor ? Math.PI : Math.PI * 2); ctx.stroke();
    for (let n = 0; n < 5; n++) {
      const a = (voor ? 0 : Math.PI) + ((n + 0.5) / 5) * Math.PI;
      const px = x + Math.cos(a) * (half + 4), py = y + Math.sin(a) * 17;
      bol(px, py, staat === true ? 11 : 7, k);
      if (staat === true) bol(px, py, 4, '#ffd23f');
    }
  }

  function steel(x, y) {
    ctx.strokeStyle = '#3f8f46'; ctx.lineWidth = 9; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + 28, y + 50, x + 6, BODEM + 6); ctx.stroke();
    ovaal(x + 25, y + 62, 20, 8, -0.6, '#57c25a');
  }

  function vinkje(x, y) {
    bol(x, y, 24, '#ffffff');
    ctx.strokeStyle = '#1e7d32'; ctx.lineWidth = 8; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.beginPath(); ctx.moveTo(x - 11, y); ctx.lineTo(x - 3, y + 9); ctx.lineTo(x + 12, y - 9); ctx.stroke();
  }

  function bal(x, y, id, draai) {
    const kleur = (BALLEN.find(b => b.id === id) ?? BALLEN[0]).kleur;
    ctx.save(); ctx.translate(x, y); ctx.rotate(draai);
    if (id === 'zonnebloem') for (let n = 0; n < 10; n++) ovaal(Math.cos(n * Math.PI / 5) * R * 0.85, Math.sin(n * Math.PI / 5) * R * 0.85, R * 0.4, R * 0.2, n * Math.PI / 5, kleur);
    bol(0, 0, R, id === 'zonnebloem' ? '#7a4a1e' : kleur);
    ctx.strokeStyle = '#5b2a0c'; ctx.lineWidth = 2;
    if (id === 'oranje') {
      ctx.beginPath(); ctx.moveTo(-R, 0); ctx.lineTo(R, 0); ctx.moveTo(0, -R); ctx.lineTo(0, R); ctx.stroke();
      for (const k of [-1, 1]) { ctx.beginPath(); ctx.arc(k * R * 1.25, 0, R * 0.95, k < 0 ? -0.8 : Math.PI - 0.8, k < 0 ? 0.8 : Math.PI + 0.8); ctx.stroke(); }
    } else if (id === 'appel') {
      ctx.beginPath(); ctx.moveTo(0, -R * 0.7); ctx.lineTo(2, -R * 1.3); ctx.stroke();
      ovaal(8, -R * 1.1, 8, 4, -0.4, '#57c25a');
    } else if (id === 'blauwebes') {
      for (let n = 0; n < 5; n++) bol(Math.cos(n * 1.257) * 5, Math.sin(n * 1.257) * 5 - 6, 3, '#1d2f66');
    } else if (id === 'maan') {
      for (const [a, b, r] of [[-6, -4, 5], [7, 3, 4], [-1, 9, 3]]) bol(a, b, r, '#b6b2cc');
    }
    ctx.restore();
    bol(x - R * 0.35, y - R * 0.4, R * 0.18, 'rgba(255,255,255,0.7)'); // glansje, draait niet mee
  }

  // a = deel van de volgende simulatiestap (0..1), voor vloeiend beeld.
  function teken(s, a, balId, dt, rustig) {
    tijd += dt;
    ctx.setTransform(schaal, 0, 0, schaal, dx, dy);
    const l = -dx / schaal, r = l + canvas.width / schaal, top = -dy / schaal, onder = top + canvas.height / schaal;
    const lv = s.lv, kleur = TUINEN[lv.wereld].bloem;
    const bx = s.vorige.x + (s.x - s.vorige.x) * a, by = s.vorige.y + (s.y - s.vorige.y) * a;
    const naarScherm = x => BAL_X + x - bx;
    const inBeeld = (van, tot) => tot > l - 60 && van < r + 60;
    const stukken = lijst => lijst.map((v, i) => [...zone(v).map(naarScherm), i]).filter(([van, tot]) => inBeeld(van, tot));

    achtergrond(lv.wereld, bx, l, r, top, onder, rustig);
    for (const [van, tot] of stukken(lv.kuilen)) kuil(van, tot, onder);
    for (const [van, tot, i] of stukken(lv.tegels)) tegel(van, tot, s.tegels[i]);
    const finish = naarScherm(lv.finish * VX);
    if (inBeeld(finish, finish)) lint(finish, rustig);

    const ringen = lv.ringen
      .map((v, i) => [...zone(v, R).map(naarScherm), VLOER_Y - v[2], s.ringen[i]])
      .filter(([van, tot]) => inBeeld(van, tot));
    for (const [van, tot, y, staat] of ringen) { steel(tot, y); ring(van, tot, y, staat, kleur, false); }

    zak = s.fase === 'opnieuw' ? zak + dt : 0; // de bal zakt in de kuil
    const y = VLOER_Y + by + Math.min(zak * 320, 90);
    if (s.fase !== 'opnieuw') ovaal(BAL_X, BODEM + 4, R * Math.max(0.4, 1 + by / 400), 5, 0, 'rgba(0,0,0,0.18)');
    bal(BAL_X, y, balId, bx / R);

    for (const [van, tot, ry, staat] of ringen) {
      ring(van, tot, ry, staat, kleur, true);
      if (staat === true) vinkje((van + tot) / 2, ry - 58);
    }

    blaadjes = rustig ? [] : blaadjes.filter(p => (p.t += dt) < 0.8);
    for (const p of blaadjes) {
      p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 420 * dt;
      ctx.globalAlpha = 1 - p.t / 0.8;
      ovaal(naarScherm(p.x), p.y, 10, 6, p.t * 6, p.kleur);
    }
    ctx.globalAlpha = 1;
  }

  return { maat, reset, teken, feest };
}

// Levels als gegevens, alles in simulatieticks en inclusief. ringen: a..b of [a..b, hoogte] (standaard 115),
// tegels en kuilen: [a, b]. Instellen? Draai daarna tests/bot.js en tests/kind.js.
import { MAAT } from './sim.js';

export const WERELDEN = ['Zaadje', 'Kas', 'Regen', 'Zon'];

const level = (naam, finish, ringen, tegels = [], kuilen = []) =>
  ({ naam, finish, ringen: ringen.map(([a, b, h = MAAT.RING_H]) => [a, b, h]), tegels, kuilen });

export const LEVELS = [
  // Zaadje. Level 1-4 zijn de proeflevels uit LVL-01 van het bouwdocument: niet aanpassen.
  level('Kijkbaan', 180, [[53, 58], [116, 121]]),
  level('Klankbaan', 160, [[124, 129]], [[38, 43]]),
  level('Brug', 180, [[113, 117]], [[29, 37]], [[59, 67]]),
  level('Windbaan', 230, [[92, 100], [194, 207]], [[29, 37], [123, 134]], [[59, 67], [180, 188]]),
  level('Bloemenlaan', 278, [[51, 59], [176, 184], [236, 244]], [[89, 99]], [[122, 130]]),
  // Kas: hogere ringen en vaker twee dingen na elkaar
  level('Potjespad', 343, [[116, 124], [176, 184], [304, 312]], [[30, 38], [218, 226]], [[247, 255]]),
  level('Glasgang', 350, [[51, 59], [176, 184], [309, 317, 150]], [[90, 98], [225, 233]], [[122, 130]]),
  level('Tomatenrij', 348, [[111, 119], [246, 254], [303, 311, 150]], [[25, 33], [160, 168]], [[59, 67], [179, 187]]),
  level('Warme bak', 416, [[48, 56, 150], [114, 122], [240, 248, 150], [377, 385]], [[156, 164], [291, 299]], [[185, 193], [310, 318]]),
  level('Kaskroon', 468, [[111, 119, 150], [173, 181], [301, 309, 150], [363, 371], [426, 434]], [[27, 35], [217, 225]], [[59, 67], [244, 252]]),
  // Regen: meer en bredere kuilen, ringen tot 190 hoog
  level('Plassen', 416, [[52, 58], [178, 184, 150], [315, 321], [375, 381]], [[93, 101]], [[121, 131], [246, 256]]),
  level('Druppelbrug', 393, [[165, 171, 150], [227, 233], [353, 359, 150]], [[27, 35], [80, 88], [268, 276]], [[58, 68], [117, 127], [296, 306]]),
  level('Paraplupad', 481, [[44, 50, 190], [180, 186, 150], [317, 323], [369, 375, 190], [440, 446]], [[95, 103], [230, 238]], [[121, 131], [248, 258]]),
  level('Modderloop', 473, [[112, 118], [298, 304, 150], [431, 437, 190]], [[160, 168], [348, 356]], [[57, 69], [177, 189], [249, 261], [365, 377]]),
  level('Regenboog', 543, [[49, 55, 150], [176, 182, 190], [237, 243, 150], [366, 372, 190], [505, 511]], [[93, 101], [283, 291], [418, 426]], [[120, 132], [308, 320], [435, 447]]),
  // Zon: alles samen, lange banen en smallere vensters
  level('Zonnepad', 519, [[110, 116, 190], [171, 177, 150], [351, 357, 190], [407, 413, 190], [478, 484]], [[28, 34], [216, 222], [269, 275]], [[57, 69], [242, 254], [304, 316]]),
  level('Hoge halmen', 610, [[44, 50, 190], [107, 113, 190], [241, 247, 190], [378, 384, 150], [505, 511, 190], [561, 567, 190]], [[159, 165], [294, 300]], [[183, 195], [310, 322], [445, 457]]),
  level('Dorstige grond', 581, [[163, 169, 190], [353, 359, 150], [407, 413, 190], [539, 545, 190]], [[81, 87], [216, 222], [457, 463]], [[56, 70], [115, 129], [231, 245], [303, 317], [482, 496]]),
  level('Middaghitte', 659, [[50, 54, 150], [177, 181, 190], [365, 369, 190], [426, 430, 150], [555, 559, 190], [619, 623]], [[94, 100], [229, 235], [282, 288], [472, 478]], [[119, 133], [244, 258], [316, 330], [495, 509]]),
  level('Zonnefeest', 781, [[111, 115, 190], [172, 176, 150], [352, 356, 190], [489, 493, 150], [543, 547, 190], [677, 681, 190], [733, 737, 190]], [[28, 34], [216, 222], [269, 275], [404, 410], [594, 600]], [[56, 70], [241, 255], [303, 317], [419, 433], [617, 631]]),
].map((lv, i) => ({ nr: i + 1, wereld: Math.floor(i / 5), ...lv }));

// Maximum: alle ringen in één reeks (+1, +2, daarna +3) plus alle tegels.
export const maxScore = lv => lv.ringen.reduce((som, _, i) => som + Math.min(i + 1, 3), lv.tegels.length);

// 1 ster = lint gehaald, 2 = minstens 50% van het maximum, 3 = minstens 80%.
export function sterren(s) {
  if (s.fase !== 'gewonnen') return 0;
  const deel = s.score / maxScore(s.lv);
  return deel >= 0.8 ? 3 : deel >= 0.5 ? 2 : 1;
}

// Ballen vrijspelen met het totaal aantal sterren (maximaal 60).
export const BALLEN = [
  { id: 'oranje', naam: 'Oranje bal', sterren: 0, kleur: '#f08a24' },
  { id: 'appel', naam: 'Appel', sterren: 8, kleur: '#d7352f' },
  { id: 'blauwebes', naam: 'Blauwe bes', sterren: 18, kleur: '#3f63c8' },
  { id: 'zonnebloem', naam: 'Zonnebloem', sterren: 30, kleur: '#f4c20d' },
  { id: 'maan', naam: 'Maan', sterren: 45, kleur: '#d9d6ea' },
];

// Keurt fouten in de gegevens af; geeft een lijst met meldingen (leeg = goed).
export function valideer(lv) {
  const fout = [];
  if (!(Number.isInteger(lv.finish) && lv.finish > 0)) fout.push('finish ongeldig');
  if (!lv.ringen?.length) fout.push('geen ringen');
  for (const soort of ['ringen', 'tegels', 'kuilen']) {
    let vorige = 0;
    for (const [a, b] of lv[soort] ?? []) {
      if (!(Number.isInteger(a) && Number.isInteger(b) && a <= b && b <= lv.finish)) fout.push(`${soort}: venster ${a}-${b} ongeldig`);
      if (!(a > vorige)) fout.push(`${soort}: venster ${a}-${b} overlapt of staat niet op volgorde`);
      vorige = b;
    }
  }
  for (const [, , h] of lv.ringen ?? []) if (!(h >= MAAT.RING_H && h <= 240)) fout.push(`ringhoogte ${h} ongeldig`);
  for (const [a, b] of lv.tegels ?? []) {
    if (lv.kuilen?.some(([c, d]) => a <= d && c <= b)) fout.push(`tegel ${a}-${b} ligt op een kuil`);
  }
  return fout;
}

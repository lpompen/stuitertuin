// AUD-01: pieken -10 dBFS, master 60%, maximaal twee stemmen (-8.78 dBFS samen).
export const EFFECTEN = Object.freeze([
  'sprong', 'treffer', 'belaccent', 'tegel', 'val', 'gewonnen',
]);

/** De aanroeper bewaart de instelling en roept speel() pas na een tik aan.
 * stopAlles() bij pauze/herstart/achtergrond; geen achterstallige effecten.
 * Het belaccent wordt afzonderlijk door de aanroeper getimed.
 */
export function maakGeluid({ aan = true } = {}) {
  const Context = globalThis.AudioContext || globalThis.webkitAudioContext;
  const ctx = Context ? new Context() : null;
  const buffers = new Map();
  const spelend = new Set();
  let geluidAan = Boolean(aan);
  let generatie = 0;
  let laatsteAanroep = 0;

  // Laden maakt geen geluid en ontgrendelt de context niet.
  if (ctx) {
    for (const naam of EFFECTEN) {
      void (async () => {
        try {
          const antwoord = await fetch(new URL(`../audio/${naam}.wav`, import.meta.url));
          if (!antwoord.ok) return;
          buffers.set(naam, await ctx.decodeAudioData(await antwoord.arrayBuffer()));
        } catch { /* Ontbrekend geluid blokkeert het spel niet. */ }
      })();
    }
  }

  function stop(stem) {
    spelend.delete(stem);
    stem.bron.onended = null;
    try { stem.bron.stop(); } catch { /* reeds afgelopen */ }
    stem.bron.disconnect();
    stem.gain.disconnect();
  }

  function stopAlles() {
    generatie += 1;
    for (const stem of spelend) stop(stem);
  }

  async function speel(naam) {
    if (!geluidAan || !ctx || !EFFECTEN.includes(naam)) return false;
    const gestartIn = generatie;
    const aanroep = ++laatsteAanroep;
    try {
      // resume() wordt direct vanuit de speel-aanroep na de tik gestart.
      if (ctx.state === 'suspended') await ctx.resume();
      if (!geluidAan || gestartIn !== generatie || aanroep !== laatsteAanroep
          || ctx.state !== 'running' || !buffers.has(naam)) return false;
      if (naam === 'gewonnen') stopAlles();
      while (spelend.size >= 2) stop(spelend.values().next().value);
      const bron = ctx.createBufferSource();
      const gain = ctx.createGain();
      const stem = { bron, gain };
      bron.buffer = buffers.get(naam);
      gain.gain.value = 0.6;
      bron.connect(gain).connect(ctx.destination);
      bron.onended = () => {
        spelend.delete(stem);
        bron.disconnect();
        gain.disconnect();
      };
      spelend.add(stem);
      bron.start();
      return true;
    } catch { return false; }
  }

  function zet(waarde) {
    geluidAan = Boolean(waarde);
    if (!geluidAan) stopAlles();
  }

  return { speel, stopAlles, zet };
}

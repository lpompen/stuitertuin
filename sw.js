// Alle spelbestanden in één cache, zodat het spel offline werkt. CACHE_VERSIE ophogen samen met js/versie.js.
const CACHE_VERSIE = '1.1.0';
const CACHE = 'stuitertuin-v' + CACHE_VERSIE;
const FILES = ['./', './index.html', './style.css', './manifest.webmanifest', './icon.svg', './icon-180.png', './icon-512.png',
  './js/main.js', './js/sim.js', './js/levels.js', './js/opslag.js', './js/teken.js', './js/versie.js', './js/geluid.js',
  './audio/sprong.wav', './audio/treffer.wav', './audio/belaccent.wav', './audio/tegel.wav', './audio/val.wav', './audio/gewonnen.wav'];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE)
  .then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys()
  .then(keys => Promise.all(keys.filter(k => k.startsWith('stuitertuin-') && k !== CACHE).map(k => caches.delete(k))))
  .then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== self.location.origin) return;
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then(hit => hit || fetch(e.request)));
});

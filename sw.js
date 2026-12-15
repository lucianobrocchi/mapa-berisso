/* Service worker — permite abrir la app sin señal (los datos ya son locales).
   - La página: siempre intenta bajar la última versión; sin internet usa la copia guardada.
   - Librerías y tipografía (CDN): se guardan una vez y se reusan.
   - Todo lo demás (búsquedas, rutas, estadísticas, satélite): directo a internet.
   - El mapa de calles (OpenFreeMap) lo guarda la propia app en su cajón 'mapa-calles-v1' para verlo sin señal. */
const CACHE = 'cedulas-v8';
const CORE = [
  './', './index.html', './manifest.json', './icono.svg',
  'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css',
  'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js',
  'https://cdn.jsdelivr.net/npm/qrcode-generator@1.4.4/qrcode.js',
  'https://cdn.jsdelivr.net/npm/sortablejs@1.15.6/Sortable.min.js',
  // el mapa de calles que funciona sin señal (las piezas del mapa las guarda la app en su propio cajón: mapa-calles-v1)
  'https://unpkg.com/maplibre-gl@5.24.2/dist/maplibre-gl.js',
  'https://unpkg.com/maplibre-gl@5.24.2/dist/maplibre-gl.css',
  'https://unpkg.com/@maplibre/maplibre-gl-leaflet@0.1.4/leaflet-maplibre-gl.js'
];
const ESTATICOS = ['unpkg.com', 'cdn.jsdelivr.net', 'fonts.googleapis.com', 'fonts.gstatic.com'];

self.addEventListener('install', e=>{
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then(c=> Promise.all(CORE.map(u=> c.add(u).catch(()=>{})))));
});
self.addEventListener('activate', e=>{
  e.waitUntil(caches.keys().then(ks=> Promise.all(ks.filter(k=> k !== CACHE && !k.startsWith('mapa-calles')).map(k=> caches.delete(k)))).then(()=> self.clients.claim()));
});
self.addEventListener('fetch', e=>{
  const req = e.request;
  if(req.method !== 'GET') return;
  let url; try{ url = new URL(req.url); }catch(_){ return; }

  // Pedidos al servidor de la app (ej: abrir links de Google Maps): directo, nunca se guardan
  if(url.origin === self.location.origin && url.pathname.startsWith('/api/')) return;
  // La página (misma dirección): primero internet, si no hay, la copia guardada
  if(url.origin === self.location.origin){
    e.respondWith(
      fetch(req.url, {cache:'no-store', credentials:'same-origin'}).then(r=>{
        if(r.ok){ const copia = r.clone(); caches.open(CACHE).then(c=> c.put(req, copia)).catch(()=>{}); }
        return r;
      }).catch(()=> caches.match(req).then(m=> m || caches.match('./index.html')))
    );
    return;
  }
  // Librerías y tipografía: guardadas
  if(ESTATICOS.some(h=> url.hostname === h)){
    e.respondWith(caches.match(req).then(m=> m || fetch(req).then(r=>{
      if(r.ok || r.type === 'opaque'){ const copia = r.clone(); caches.open(CACHE).then(c=> c.put(req, copia)).catch(()=>{}); }
      return r;
    })));
  }
  // Todo lo demás: sin intervenir
});

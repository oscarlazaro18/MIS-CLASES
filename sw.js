// Uso sin conexión: primero la red (para tener siempre lo último) y, si falla o tarda, lo guardado.
// Al añadir un archivo a la web hay que ponerlo en ARCHIVOS (lo comprueba tests/sw.test.mjs).
const CACHE = 'clasesPadel-v4';
const ESPERA = 4000;
const ARCHIVOS = [
  './', 'index.html', 'manifest.webmanifest',
  'css/tema.css', 'css/base.css', 'fonts/barlow-400.woff2', 'fonts/barlow-500.woff2', 'fonts/barlow-600.woff2',
  'fonts/barlow-condensed-600.woff2', 'fonts/barlow-condensed-700.woff2', 'img/icono-192.png', 'img/icono-512.png',
  'js/app.js', 'js/ui.js', 'js/tema.js', 'js/fechas.js', 'js/agenda.js', 'js/buscador.js', 'js/preparar.js', 'js/tiempos.js', 'js/alumnos.js', 'js/plantillas.js', 'js/objetivos.js', 'js/generador.js', 'js/texto-clase.js',
  'js/datos/repositorio.js', 'js/datos/almacen.js', 'js/datos/copia.js', 'js/datos/csv.js', 'js/datos/ejercicios.js',
  'js/datos/sincronia.js', 'js/datos/nube.js', 'js/datos/nube-config.js',
  'js/vendor/firebase-app.js', 'js/vendor/firebase-auth.js', 'js/vendor/firebase-firestore.js',
  'js/vistas/inicio.js', 'js/vistas/grupos.js', 'js/vistas/grupo.js', 'js/vistas/editar-grupo.js', 'js/vistas/objetivo.js', 'js/vistas/generar.js',
  'js/vistas/historial.js', 'js/vistas/sesion.js', 'js/vistas/editar-sesion.js', 'js/vistas/base.js', 'js/vistas/ajustes.js', 'js/vistas/mas.js', 'js/vistas/pista.js',
  'js/vistas/semana.js', 'js/vistas/repetir.js', 'js/vistas/lista-ejercicios.js',
  'data/indice.json',
];

self.addEventListener('install', (e) => {
  self.skipWaiting();
  e.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await cache.addAll(ARCHIVOS.map((a) => new Request(a, { cache: 'no-cache' })));
    // Los CSV salen del índice; si falta alguno, no pasa nada.
    const { pestanas } = await (await cache.match('data/indice.json')).json();
    await Promise.all(pestanas.map((p) => cache.add(`data/${p.archivo}`).catch(() => {})));
  })());
});

self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    // El dominio es compartido con otras webs: solo se borran las cachés de esta.
    const viejas = (await caches.keys()).filter((c) => c.startsWith('clasesPadel-') && c !== CACHE);
    await Promise.all(viejas.map((c) => caches.delete(c)));
    await clients.claim();
  })());
});

self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  const deRed = (async () => {
    const r = await fetch(e.request, { cache: 'no-cache' });
    if (r.ok) await (await caches.open(CACHE)).put(e.request, r.clone());
    return r;
  })();
  e.waitUntil(deRed.catch(() => {}));
  e.respondWith((async () => {
    const guardado = await caches.match(e.request, { ignoreSearch: true, cacheName: CACHE });
    if (!guardado) return deRed.catch(() => new Response('Sin conexión', { status: 404 }));
    const tarde = new Promise((listo) => { setTimeout(listo, ESPERA, guardado); });
    return Promise.race([deRed, tarde]).catch(() => guardado);
  })());
});

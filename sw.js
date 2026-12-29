// SpacialEarth : version la plus récente quand il y a du réseau, copie gardée pour jouer hors ligne
const CACHE='spacialearth-8';
const BASE=["./", "index.html", "three.min.js", "archives.js", "donnees.js", "jeu.js", "raccourci.js", "manifest.webmanifest", "icons/icon-192.png", "terre-jour.jpg", "terre-nuit.jpg", "terre-masque.jpg"];
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(BASE.map(u=>new Request(u,{cache:'no-cache'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>n.startsWith('spacialearth-')&&n!==CACHE).map(n=>caches.delete(n)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
  const r=e.request,u=new URL(r.url);if(r.method!=='GET'||u.pathname.endsWith('/version.json'))return;
  const garde=x=>{if(x.ok||x.type==='opaque'){const k=x.clone();e.waitUntil(caches.open(CACHE).then(c=>c.put(r,k)).catch(()=>{}))}return x};
  if(/fonts\.(gstatic|googleapis)\.com$/.test(u.hostname))e.respondWith(caches.match(r).then(m=>m||fetch(r).then(garde)));
  else if(u.origin===location.origin)e.respondWith(fetch(r.mode==='navigate'?r:new Request(r,{cache:'no-cache'})).then(garde).catch(()=>caches.open(CACHE).then(c=>c.match(r,{ignoreSearch:true})).then(m=>m||(r.mode==='navigate'?caches.match('index.html'):Response.error()))));
});

const CACHE='paisa-v5',FILES=['./','index.html','styles.css','calc.js','app.js','plan.js','calcs.js','more.js','manifest.json','icon-192.png','icon-512.png'];
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>n.startsWith('paisa-')&&n!==CACHE).map(n=>caches.delete(n)))).then(()=>self.clients.claim())));
// Network first, so updates arrive; cache when offline.
self.addEventListener('fetch',e=>{if(e.request.method==='GET')e.respondWith(fetch(e.request).then(r=>{if(r.ok){const c=r.clone();caches.open(CACHE).then(x=>x.put(e.request,c))}return r}).catch(()=>caches.match(e.request,{ignoreSearch:true})))});

// Guarda só os arquivos do site. Os dados vêm do Firebase e nunca passam por aqui.
const C='diag-v2',F=['./','index.html','estilo.css','app.js','relatorio.js','firebase-config.js','manifest.webmanifest','icone-192.png','ilustracao.svg'];
self.addEventListener('install',v=>v.waitUntil(caches.open(C).then(c=>c.addAll(F)).then(()=>self.skipWaiting())));
self.addEventListener('activate',v=>v.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('diag-')&&x!==C).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',v=>{const u=new URL(v.request.url);if(v.request.method!=='GET'||u.origin!==location.origin||!u.pathname.startsWith(new URL(self.registration.scope).pathname))return;
  // rede primeiro, para a versão nova aparecer logo; a cópia só vale sem internet
  v.respondWith(fetch(v.request).then(r=>{if(r.ok&&!u.search){const c=r.clone();v.waitUntil(caches.open(C).then(x=>x.put(v.request,c)))}return r}).catch(()=>caches.match(v.request,{ignoreSearch:true}).then(r=>r||(v.request.mode==='navigate'?caches.match('index.html'):Response.error()))))});

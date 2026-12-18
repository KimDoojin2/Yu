// 영원의 제국 오프라인 캐시: 네트워크 우선, 실패 시 캐시
const CACHE='dominion-v20';
const FILES=['./','./index.html','./manifest.webmanifest','./icon-192.png','./icon-512.png','./js/v16.js','./js/v17.js','./js/v18.js','./js/v19.js','./js/v20.js','./js/cloud.js'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES)));self.skipWaiting()});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==CACHE).map(x=>caches.delete(x)))));self.clients.claim()});
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET')return;
  e.respondWith(fetch(e.request).then(r=>{if(r.ok&&new URL(e.request.url).origin===location.origin){const c=r.clone();caches.open(CACHE).then(x=>x.put(e.request,c))}return r}).catch(()=>caches.match(e.request,{ignoreSearch:true}).then(r=>r||caches.match('./index.html'))));
});

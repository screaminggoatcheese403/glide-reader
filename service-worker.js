const CACHE = 'glide-reader-v184';
const CORE = ['./','./index.html','./rescue.html','./manifest.webmanifest','./icon-192.png','./icon-512.png','./icon-180.png'];
self.addEventListener('install',event=>event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(CORE)).then(()=>self.skipWaiting())));
self.addEventListener('activate',event=>event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(key=>key.startsWith('glide-reader-')&&key!==CACHE).map(key=>caches.delete(key)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',event=>{
 if(event.request.method!=='GET'||new URL(event.request.url).origin!==self.location.origin)return;
 if(event.request.mode==='navigate'){
  const fallback=new URL(event.request.url).pathname.endsWith('/rescue.html')?'./rescue.html':'./index.html';
  event.respondWith(fetch(event.request).then(response=>{
   if(response.ok){const clone=response.clone();void caches.open(CACHE).then(cache=>cache.put(fallback,clone));}
   return response;
  }).catch(()=>caches.match(fallback)));
  return;
 }
 event.respondWith(caches.match(event.request).then(cached=>cached||fetch(event.request)));
});

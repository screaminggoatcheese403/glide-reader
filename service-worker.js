/* Glide Reader 1.8.6 -- resilient service-worker updates.
   No IndexedDB, localStorage, or book progress is read or deleted here. */
const CACHE='glide-reader-v186';
const SHELL='index.html';
const OPTIONAL=['rescue.html','manifest.webmanifest','icon-192.png','icon-512.png','icon-180.png'];
const scoped=(name)=>new URL(name,self.registration.scope).href;
self.addEventListener('install',event=>event.waitUntil((async()=>{
  const store=await caches.open(CACHE);
  // Mandatory app shell. If not available, preserve the previous worker.
  const page=await fetch(scoped(SHELL),{cache:'reload'});
  if(!page.ok)throw new Error('Glide Reader update: index.html unavailable');
  await store.put(scoped(SHELL),page.clone());
  // Each optional file is best-effort so a missing rescue page can never
  // strand Home Screen users on the old application version again.
  await Promise.allSettled(OPTIONAL.map(async filename=>{
    const response=await fetch(scoped(filename),{cache:'reload'});
    if(response.ok)await store.put(scoped(filename),response.clone());
  }));
  await self.skipWaiting();
})()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
  await self.clients.claim();
  const keys=await caches.keys();
  await Promise.all(keys.filter(k=>k.startsWith('glide-reader-')&&k!==CACHE).map(k=>caches.delete(k)));
})()));
self.addEventListener('fetch',event=>{
  const request=event.request;
  if(request.method!=='GET')return;
  const url=new URL(request.url);
  if(url.origin!==self.location.origin||!url.href.startsWith(self.registration.scope))return;
  if(request.mode==='navigate'){
    event.respondWith((async()=>{
      try{
        const response=await fetch(request);
        if(response.ok){
          const cache=await caches.open(CACHE);
          const name=url.pathname.endsWith('/rescue.html')?'rescue.html':'index.html';
          void cache.put(scoped(name),response.clone()).catch(()=>{});
          return response;
        }
        // A genuine 404 should be visible (not cached as book content).
        return response;
      }catch(_){
        const cache=await caches.open(CACHE);
        const name=url.pathname.endsWith('/rescue.html')?'rescue.html':'index.html';
        return await cache.match(scoped(name))||Response.error();
      }
    })());
    return;
  }
  event.respondWith((async()=>{
    const store=await caches.open(CACHE);
    const cached=await store.match(request,{ignoreSearch:true});
    if(cached)return cached;
    return fetch(request);
  })());
});

const CACHE_NAME='dino-run-shell-v23';
const DINO_ANIMATIONS={Dead:8,Idle:10,Jump:12,Run:8,Walk:10};
const SHELL_FILES=[
  './',
  './index.html',
  './style.css',
  './script.js',
  './firebase-config.js',
  './firebase-leaderboard.js',
  './manifest.json',
  './image/app-icon.svg',
  './image/coin/coin.png',
  ...Object.entries(DINO_ANIMATIONS).flatMap(([name,count])=>
    Array.from({length:count},(_,index)=>`./image/dino/${name}${index+1}.png`)
  ),
  ...Array.from({length:8},(_,index)=>`./image/obstacle/crow/${String(index).padStart(2,'0')}.png`),
  './image/obstacle/exploding_barrel.png',
  './music/arcade.ogg',
  './music/footstep.wav',
  './music/explode.wav',
  './music/gameover.wav',
  './music/menu.wav',
  './image/background/bg-desert.jpg',
  './image/background/bg-graveyard.jpg',
  './image/background/bg-mountain.jpg',
  './image/background/bg-snow.jpg'
];

self.addEventListener('install',event=>{
  event.waitUntil(caches.open(CACHE_NAME).then(cache=>cache.addAll(SHELL_FILES)).then(()=>self.skipWaiting()));
});

self.addEventListener('activate',event=>{
  event.waitUntil(
    caches.keys()
      .then(keys=>Promise.all(keys.filter(key=>key.startsWith('dino-run-')&&key!==CACHE_NAME).map(key=>caches.delete(key))))
      .then(()=>self.clients.claim())
  );
});

self.addEventListener('fetch',event=>{
  const request=event.request;
  if(request.method!=='GET'||new URL(request.url).origin!==self.location.origin)return;
  if(request.mode==='navigate'){
    event.respondWith(fetch(request).catch(async()=>{
      const cached=await caches.match(new URL('./index.html',self.registration.scope).href);
      return cached||Response.error();
    }));
    return;
  }
  event.respondWith(
    caches.match(request).then(cached=>cached||fetch(request).then(response=>{
      if(response.ok&&response.type==='basic'){
        const copy=response.clone();
        caches.open(CACHE_NAME).then(cache=>cache.put(request,copy));
      }
      return response;
    }))
  );
});

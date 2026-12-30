---
layout: null
---
// Pages stamps every build. An incomplete install never replaces the last working map.
const prefix='meridian-science-'
const revision='{{ site.github.build_revision }}'
const cacheName=prefix+revision
const root=self.registration.scope
const shell=[
 'index.html','manifest.webmanifest','Science/calibrate.js','Science/privacy.js','assets/map-ui.css','assets/interactions.css','Science/layout.css','assets/fonts/fonts.css',
 ...['regular','medium','bold','display','mono'].map(name=>'assets/fonts/'+name+'.ttf'),
 ...['meridian-192.png','meridian-512.png','maskable-512.png','apple-touch-icon.png','favicon.svg','favicon-16.png','favicon-32.png'].map(name=>'brand/icons/'+name),
 ["assets/map-gestures","assets/tooltips","assets/search-preview","assets/routing","Science/ui","Science/places","Science/ground","Science/live","Science/science","Science/position","Science/reader","Science/scan","assets/sheet","Science/offline"].map(name=>name+'.js')
].flat()
const urls=new Set(shell.map(path=>new URL(path,root).href))
self.addEventListener('install',event=>event.waitUntil((async()=>{
 const cache=await caches.open(cacheName)
 await cache.addAll([...urls].map(url=>new Request(url,{cache:'reload'})))
 // Let open navigation and survey sessions finish before activating.
})()))
self.addEventListener('activate',event=>event.waitUntil((async()=>{
 await self.clients.claim()
 const names=await caches.keys()
 await Promise.all(names.filter(n=>n.startsWith(prefix)&&n!==cacheName).map(n=>caches.delete(n)))
})()))
self.addEventListener('fetch',event=>{
 const request=event.request
 if(request.method!=='GET')return
 const url=new URL(request.url)
 url.search=''
 if(url.href===root)url.pathname+='index.html'
 if(!urls.has(url.href))return
 event.respondWith((async()=>{
  try{
   const cached=await caches.match(url.href,{cacheName})
   if(cached)return cached
  }catch{ /* Storage unavailable. Keep the network path usable. */ }
  return fetch(request)
 })())
})

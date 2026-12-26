// College Town offline support. Network first, so a hosted copy is always the newest when online;
// the last copy of each file is kept so the town still opens with no connection, or while the
// server is answering with an error of its own (500 and up). Saves live in
// IndexedDB and are never touched here.
const CACHE='college-town-v0.21.2';
// An icon that fails to download doesn't leave the others out (GREV Vibe).
// The game's own script and style have a new name in every build, so their names are read out of the page. Without them
// a first visit could not be opened again offline: they had been fetched before this worker was there to keep them.
const PAGE=['./','./index.html'],EXTRA=['./favicon.svg','./manifest.webmanifest','./icon-192.png','./icon-512.png'];
// GitHub Pages lets a browser reuse a file for ten minutes, so these ask past that: otherwise an update could store the old
// page and script under the new name (found by the PC seat).
const parts=()=>fetch('./index.html',{cache:'no-cache'}).then(r=>{if(!r.ok)throw Error('no page');return r.text();}).then(t=>{const p=[...new Set(t.match(/\.\/assets\/[\w.-]+/g)||[])];if(!p.length)throw Error('not the page');return p;});
const keep=(c,u)=>c.add(new Request(u,{cache:'no-cache'}));
// The page, its script and its style must ALL be stored before this version takes over. If one won't come (a weak
// connection), the install fails, the version before keeps its whole offline copy, and the browser tries again later.
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>parts().then(p=>Promise.all([...[...PAGE,...p].map(u=>keep(c,u)),...EXTRA.map(u=>keep(c,u).catch(()=>{}))]))).then(()=>self.skipWaiting()));});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith('college-town-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));});
const saved=r=>caches.match(r).then(m=>m||(r.mode==='navigate'?caches.match('./index.html'):undefined));
self.addEventListener('fetch',e=>{const r=e.request;if(r.method!=='GET'||new URL(r.url).origin!==location.origin)return;
 e.respondWith(fetch(r).then(res=>{if(res.ok){const copy=res.clone();caches.open(CACHE).then(c=>c.put(r,copy));}return res.status>=500?saved(r).then(m=>m||res):res;},()=>saved(r).then(m=>m||Response.error())));});

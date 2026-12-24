'use strict';
const V='smartscan-v1.0.1';
const CORE=['./','index.html','manifest.webmanifest','vendor/jspdf.umd.min.js','fonts/inter-latin-wght-normal.woff2','icons/icon-192.png','icons/icon-512.png','icons/maskable-512.png','icons/apple-touch-icon.png'];
const SLOW_MBPS=1,WAIT_UNKNOWN=3000,WAIT_FAST=8000;
let reported=null;
self.addEventListener('install',e=>e.waitUntil(caches.open(V).then(c=>c.addAll(CORE)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('smartscan-')&&x!==V).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener('message',e=>{const d=e.data;if(d&&d.type==='speed'&&typeof d.mbps==='number')reported=d.mbps});
// Perkiraan kecepatan (Mbps). null = tidak diketahui (Safari/Firefox).
function mbps(){const c=self.navigator.connection;if(c){if(c.saveData)return 0;if(typeof c.downlink==='number'&&c.downlink>0)return c.downlink;if(c.effectiveType==='slow-2g'||c.effectiveType==='2g')return .1}return reported}
self.addEventListener('fetch',e=>{const r=e.request;if(r.method!=='GET'||new URL(r.url).origin!==location.origin)return;e.respondWith(serve(r))});
async function serve(r){
  const c=await caches.open(V);
  let hit=await c.match(r,{ignoreSearch:true});
  if(!hit&&r.mode==='navigate')hit=await c.match('index.html');
  const m=mbps();
  // Di bawah 1 Mbps: ambil dari cache, tanpa memakai jaringan.
  if(hit&&m!==null&&m<SLOW_MBPS)return hit;
  // 1 Mbps ke atas: ambil dari GitHub Pages, simpan salinan baru, cache jadi cadangan.
  try{
    const res=hit?await Promise.race([fetch(r),new Promise((_,j)=>setTimeout(j,m===null?WAIT_UNKNOWN:WAIT_FAST))]):await fetch(r);
    if(res&&res.ok&&res.type==='basic')c.put(r,res.clone()).catch(()=>{});
    return res;
  }catch(err){
    return hit||new Response('Offline',{status:503,statusText:'Offline',headers:{'Content-Type':'text/plain'}});
  }
}

// One worker scope per installation. Never handle external requests or another project.
const root=new URL(self.registration.scope),release='018fc4a3db14476c97',files={"index.html":"08ff92dcec35aae743125928a22a101fc3265b7d995446fe8aa5d31cf7c56ea7","gallery.html":"d745745a0e176201c0f8499e950c217bdce14b88ef77081e7b5d42327b0312f7","img/cover-1c59384b350bab04.jpg":"1c59384b350bab045678716b0faa5400e9bc5f1d2349333b97c22b6d356127ad"};
const prefix='winter-shell-'+root.pathname+'-',current=prefix+release;
const address=x=>new URL(x,root).href;
async function integrity(response,digest){
 if(!response.ok)return false;
 const sig=new Uint8Array(await crypto.subtle.digest('SHA-256',await response.clone().arrayBuffer()));
 return Array.from(sig,x=>x.toString(16).padStart(2,'0')).join('')===digest
}
self.addEventListener('install',e=>e.waitUntil((async()=>{
 const c=await caches.open(current);
 await Promise.all(Object.entries(files).map(async([name,digest])=>{
  const res=await fetch(address(name),{cache:'no-cache'});
  if(!await integrity(res,digest))throw Error('部署中的版本尚未一致');
  await c.put(address(name),res)
 }));
 await self.skipWaiting()
})()));
self.addEventListener('activate',e=>e.waitUntil((async()=>{
 for(const key of await caches.keys())if(key.startsWith(prefix)&&key!==current)await caches.delete(key);
 await self.clients.claim()
})()));
self.addEventListener('fetch',e=>{
 const url=new URL(e.request.url);
 if(e.request.method!=='GET'||url.origin!==root.origin||!url.pathname.startsWith(root.pathname))return;
 const name=url.pathname.slice(root.pathname.length)||'index.html';
 if(e.request.mode==='navigate'&&(name==='index.html'||name==='gallery.html')){
  e.respondWith((async()=>{
   const local=await caches.match(address(name),{cacheName:current});
   const fresh=fetch(e.request,{cache:'no-cache'}).then(r=>r.ok?r:local||r).catch(()=>local);
   if(!local)return (await fresh)||Response.error();
   return Promise.race([fresh,new Promise(ok=>setTimeout(()=>ok(local),2600))])
  })())
 }else if(/^img\/[a-z]+-[a-f0-9]{16}\.jpg$/.test(name)){
  e.respondWith((async()=>{
    const c=await caches.open(current),hit=await c.match(e.request);if(hit)return hit;
    const resp=await fetch(e.request);if(resp.ok)try{await c.put(e.request,resp.clone())}catch{}
    return resp
  })())
 }
});

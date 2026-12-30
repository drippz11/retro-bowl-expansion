/* Texture loading protection: preload sprite sheets with retries and validation.
   Adapted from Jaxson Bunch texture-guard.js (MIT licensed). */
(function(root){
 'use strict';
 if(root.RBUTextureGuard)return;
 if(root.location&&root.location.protocol==='file:')return;
 const TRIES=5;const ready={};
 function load(n,attempt){
  const url='html5game/RetroBowl_texture_'+n+'.png'+(attempt?'?retry='+attempt:'');
  const abort=new AbortController();
  const timer=setTimeout(function(){abort.abort();},45000);
  return fetch(url,{signal:abort.signal}).then(function(response){
   if(!response.ok)throw new Error(response.status);
   return response.blob();
  }).then(function(blob){
   return blob.slice(0,4).arrayBuffer().then(function(head){
    if(new Uint8Array(head)[1]!==80)throw new Error('not an image');
    ready[n]=root.URL.createObjectURL(blob);
   });
  }).finally(function(){clearTimeout(timer);}).catch(function(error){
   if(attempt+1>=TRIES)throw error;
   return new Promise(function(done){setTimeout(done,1000*(attempt+1));}).then(function(){return load(n,attempt);});
  });
 }
 const src=Object.getOwnPropertyDescriptor(root.HTMLImageElement.prototype,'src');
 if(src){
  Object.defineProperty(root.HTMLImageElement.prototype,'src',{
   configurable:true,enumerable:true,get:src.get,
   set:function(value){
    const page=/RetroBowl_texture_(\d)\.png/.exec(String(value));
    src.set.call(this,page&&ready[page[1]]?ready[page[1]]:value);
   }
  });
 }
 root.RBUTextures=Promise.all([0,1,2,3].map(function(n){return load(n,0);})).catch(function(error){
  const box=root.document.createElement('div');
  box.setAttribute('role','alert');
  box.style.cssText='position:fixed;inset:0;z-index:2147483647;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:5vmin;background:#3b2850;color:#fff;font:4vmin monospace;text-align:center;padding:5vmin';
  box.innerHTML='<div>THE GAME DID NOT FINISH DOWNLOADING<br>CHECK YOUR CONNECTION</div><button style="font:inherit;color:#fff;background:none;border:.8vmin solid #fff;padding:2vmin 6vmin;cursor:pointer">TRY AGAIN</button>';
  box.querySelector('button').onclick=function(){root.location.reload();};
  (root.document.body||root.document.documentElement).appendChild(box);
  throw error;
 });
 root.RBUTextureGuard={ready:ready};
})(window);
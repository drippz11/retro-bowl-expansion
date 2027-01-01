/* WebGL performance optimization: cache depth and color write masks.
   Adapted from Vitrilx perf.js (MIT licensed). */
(function(root){
 'use strict';
 if(root.RBUPerf)return;
 const DEPTH=0x0B72,COLOR=0x0C23;
 [root.WebGLRenderingContext,root.WebGL2RenderingContext].forEach(function(Type){
  if(!Type)return;
  const proto=Type.prototype,states=new WeakMap();
  const get=proto.getParameter,depth=proto.depthMask,color=proto.colorMask;
  function state(gl){let s=states.get(gl);if(!s){states.set(gl,s={});if(gl.canvas&&gl.canvas.addEventListener)gl.canvas.addEventListener('webglcontextlost',function(){states.delete(gl);});}return s;}
  proto.depthMask=function(flag){state(this).d=!!flag;return depth.apply(this,arguments);};
  proto.colorMask=function(r,g,b,a){state(this).c=[!!r,!!g,!!b,!!a];return color.apply(this,arguments);};
  proto.getParameter=function(name){
   if(name!==DEPTH&&name!==COLOR)return get.apply(this,arguments);
   const s=state(this);
   if(name===DEPTH){if(s.d===undefined)s.d=get.call(this,DEPTH);return s.d;}
   if(!s.c)s.c=Array.prototype.slice.call(get.call(this,COLOR)||[true,true,true,true]);
   return s.c.slice();
  };
 });
 const memory={
  cleanups:[],
  lowMemory(){
   try{
    if(root.RBC27PerfMode?.on?.())return true;
    const dm=Number(root.navigator?.deviceMemory);
    if(Number.isFinite(dm)&&dm>0&&dm<=2)return true;
    const hc=Number(root.navigator?.hardwareConcurrency);
    if(Number.isFinite(hc)&&hc>0&&hc<=2)return true;
   }catch(_){}
   return false;
  },
  register(fn){
   if(typeof fn!=='function')return ()=>{};
   memory.cleanups.push(fn);
   return ()=>{const i=memory.cleanups.indexOf(fn);if(i>=0)memory.cleanups.splice(i,1);};
  },
  clearProbeKeys(){
   try{
    const ls=root.localStorage;
    if(!ls||typeof ls.length!=='number'||typeof ls.key!=='function')return 0;
    const keys=[];
    for(let i=0;i<ls.length;i++){const k=ls.key(i);if(k&&/^__rbe_.*_probe$/.test(k))keys.push(k);}
    let removed=0;
    for(const k of keys){try{ls.removeItem(k);removed++;}catch(_){}}
    return removed;
   }catch(_){return 0;}
  },
  cleanup(){
   let removedProbes=0;
   try{removedProbes=memory.clearProbeKeys();}catch(_){}
   try{root.RBC27StadiumBuilder?.clearCache?.();}catch(_){}
   try{root.RBC27Logos?.clearBadges?.();}catch(_){}
   for(const fn of memory.cleanups.slice()){try{fn();}catch(_){}}
   return {removedProbes};
  }
 };
 try{
  root.addEventListener?.('pagehide',()=>memory.cleanup());
  root.document?.addEventListener?.('visibilitychange',()=>{try{if(root.document.hidden)memory.cleanup();}catch(_){}});
 }catch(_){}
 root.RBUPerf={ok:true,memory};
})(window);
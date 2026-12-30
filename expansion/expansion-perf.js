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
 root.RBUPerf={ok:true};
})(window);
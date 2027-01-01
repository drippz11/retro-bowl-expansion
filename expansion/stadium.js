/* Legacy "MY STADIUM" adapter.
   The old script replaced the native exhibition stadium picker and polled for
   a home-screen button forever. The real builder now lives in
   expansion-stadium-creator.js (RBC27StadiumBuilder). Keep the old entry point
   as a compatibility alias without touching window.RBC27Stadium. */
(function(root){
 'use strict';
 if(!root)return;
 const KEY='rbc27-stadium';
 let legacy={on:true,color:'',left:'',right:'',logo:''};
 try{if(root.localStorage?.getItem)Object.assign(legacy,JSON.parse(root.localStorage.getItem(KEY)||'{}'));}catch(_){}
 function builder(){return root.RBC27StadiumBuilder||root.RBUStadiumCreator||null;}
 root.RBC27MyStadium={
  open(){return builder()?.open?.()||false;},
  close(){return builder()?.close?.();},
  toggle(){return builder()?.toggle?.()||false;},
  refresh(){return builder()?.refresh?.();},
  // Field art is now applied by the patched field switcher. Return the source
  // unchanged so an older caller cannot break native atlas uploads.
  paint(source){return source;},
  config:legacy
 };
})(window);

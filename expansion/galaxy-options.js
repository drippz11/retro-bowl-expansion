/* Add the expansion galaxy treatment to native Options rooms only. */
(function(root){
 'use strict';
 const body=root.document?.body;
 if(!body)return;
 function update(){
  let room='';
  try{room=root.room_get_name(root.g_pBuiltIn.get_current_room())||'';}catch(_){}
  body.classList.toggle('rbu-options-galaxy',/^rm_options(?:$|[0-9_])/.test(room));
 }
 update();
 const timer=root.setInterval(update,250);
 root.addEventListener('pagehide',()=>root.clearInterval(timer));
})(window);

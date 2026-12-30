/* Centralized engine hook architecture.
   Prevents conflicting wrappers, duplicated events and multiple modules
   independently modifying the same gameplay state.
   Adapted from Vitrilx mod architecture documentation. */
(function(root){
 'use strict';
 if(root.RBUEngineHooks)return;
 const KEY='rb_expansion_engine_hooks_v1';
 const hooks={};
 const layers={};
 const listeners={};
 function registerHook(name,owner){
  if(hooks[name]&&hooks[name]!==owner)return {ok:false,error:'hook-already-owned',owner:hooks[name]};
  hooks[name]=owner;
  return {ok:true,name:name,owner:owner};
 }
 function getHookOwner(name){return hooks[name]||null;}
 function releaseHook(name,owner){
  if(hooks[name]!==owner)return {ok:false,error:'not-owner'};
  delete hooks[name];
  return {ok:true};
 }
 function registerLayer(script,id,inner){
  if(!layers[script])layers[script]={};
  if(layers[script][id])return {ok:false,error:'layer-already-registered'};
  layers[script][id]=inner;
  return {ok:true,script:script,id:id};
 }
 function getLayers(script){return Object.keys(layers[script]||{});}
 function addListener(event,id,callback){
  if(!listeners[event])listeners[event]=[];
  const existing=listeners[event].find(function(l){return l.id===id;});
  if(existing)return {ok:false,error:'listener-already-registered'};
  listeners[event].push({id:id,callback:callback});
  return {ok:true,event:event,id:id};
 }
 function removeListener(event,id){
  if(!listeners[event])return {ok:false,error:'no-listeners'};
  const idx=listeners[event].findIndex(function(l){return l.id===id;});
  if(idx<0)return {ok:false,error:'listener-not-found'};
  listeners[event].splice(idx,1);
  return {ok:true};
 }
 function emit(event,data){
  if(!listeners[event])return [];
  return listeners[event].map(function(l){
   try{return {id:l.id,result:l.callback(data)};}
   catch(e){return {id:l.id,error:String(e)};}
  });
 }
 function listHooks(){return Object.keys(hooks).map(function(k){return {name:k,owner:hooks[k]};});}
 function listListeners(){return Object.keys(listeners).map(function(k){return {event:k,count:listeners[k].length};});}
 root.RBUEngineHooks={registerHook,getHookOwner,releaseHook,registerLayer,getLayers,addListener,removeListener,emit,listHooks,listListeners};
})(window);
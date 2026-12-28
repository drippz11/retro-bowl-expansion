import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';

test('authorized asset packs validate, replace, activate and remove',()=>{
 const storage=new Map();
 const dispatched=[];
 const root={
  localStorage:{getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,v)},
  document:{createElement(){return {files:null,setAttribute(){},addEventListener(){},click(){}}}},
  CustomEvent:class{constructor(type,init){this.type=type;this.detail=init.detail}},
  dispatchEvent:e=>dispatched.push(e),
  addEventListener(){},
 };
 runInNewContext(readFileSync(new URL('./asset-packs.js',import.meta.url),'utf8'),{window:root});
 const api=root.RBUAssetPacks;
 const pack={version:1,id:'authorized-stadium',name:'Authorized Stadium Pack',category:'stadium',license:{authorized:true,name:'Original creator',url:'https://example.com/license'},assets:[{kind:'stadium',path:'assets/packs/authorized-stadium/stadium.json',name:'Stadium manifest'},{kind:'image',path:'assets/packs/authorized-stadium/seats.webp'}]};
 assert.equal(api.list().length,0);
 assert.equal(api.importJson(pack).id,'authorized-stadium');
 assert.equal(api.list().length,1);
 assert.equal(api.activate('authorized-stadium'),true);
 assert.equal(api.active('stadium').id,'authorized-stadium');
 assert.equal(dispatched[0].detail.category,'stadium');
 assert.equal(api.remove('authorized-stadium'),true);
 assert.equal(api.list().length,0);
 assert.throws(()=>api.validate({...pack,license:{authorized:false,name:'Unauthorized'}}),/authorization declaration/);
 assert.throws(()=>api.validate({...pack,id:'../../unsafe'}),/Invalid asset pack id/);
 assert.throws(()=>api.validate({...pack,assets:[{kind:'image',path:'https://evil.example/tracker.png'}]}),/Unsafe asset path/);
 assert.throws(()=>api.validate({...pack,assets:[{kind:'unknown',path:'assets/packs/test/file.png'}]}),/Invalid asset entry/);
});

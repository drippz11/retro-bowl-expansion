// Minimal DOM fixture for regression checks without the native game runtime.
export function menuDOM(){
 const listeners=new Map();
 class Element{
  constructor(tag){this.value='';this.tagName=tag;this.children=[];this.style={};this.attrs={};this.events={};this.className='';this.hidden=false;this.open=false;}
  appendChild(e){this.children.push(e);e.parent=this;return e;}
  append(...nodes){nodes.forEach(e=>this.appendChild(e));}
  replaceChildren(...nodes){for(const e of this.children)e.parent=null;this.children=[];this.append(...nodes);}
  remove(){if(this.parent)this.parent.children=this.parent.children.filter(e=>e!==this);this.parent=null;}
  setAttribute(k,v){this.attrs[k]=String(v);}
  addEventListener(k,f){(this.events[k]??=[]).push(f);}
  click(){this.onclick?.();for(const f of this.events.click??[])f({});}
  showModal(){this.open=true;}
  close(){this.open=false;for(const f of this.events.close??[])f({});}
  querySelector(selector){return this.find(e=>selector.startsWith('.')&&e.className.split(' ').includes(selector.slice(1)));}
  find(predicate){for(const e of this.children){if(predicate(e))return e;const sub=e.find?.(predicate);if(sub)return sub;}return null;}
  getBoundingClientRect(){return {width:960,height:540,left:0,top:0};}
  getContext(){return {setTransform(){}};}
 }
 const body=new Element('body'),head=new Element('head');
 const document={body,head,createElement:t=>new Element(t),createTextNode:t=>Object.assign(new Element('#text'),{textContent:t}),getElementById:id=>head.find(e=>e.id===id)||body.find(e=>e.id===id)};
 return {document,addEventListener:(k,f)=>listeners.set(k,f),removeEventListener:k=>listeners.delete(k),requestAnimationFrame:()=>1,cancelAnimationFrame(){},listeners};
}

/* Advanced Uniform Designer. Custom uniform creation with live preview.
   Data only; no engine mutation. */
(function(root){
 'use strict';
 if(root.RBUUniformDesigner)return;
 const KEY='rb_expansion_uniform_designer_v1';
 function storage(){try{const s=root.localStorage;if(s){const k='__rbe_ud_probe';s.setItem(k,'1');s.removeItem(k);return s;}}catch(_){}return null;}
 function load(){const s=storage();if(!s)return [];try{const v=JSON.parse(s.getItem(KEY)||'[]');return Array.isArray(v)?v:[];}catch(_){return [];}}
 function save(list){const s=storage();if(!s)return false;try{s.setItem(KEY,JSON.stringify(list));return true;}catch(_){return false;}}
 function clone(x){return JSON.parse(JSON.stringify(x));}
 const TYPES=['home','away','alternate','throwback','color-rush','championship'];
 function validate(u){if(!u||typeof u!=='object'||Array.isArray(u))return null;const id=String(u.id||'').trim();const name=String(u.name||'').trim();if(!id||!name)return null;const out={id,name,createdAt:Number(u.createdAt)||Date.now()};if(u.type!=null&&TYPES.includes(u.type))out.type=u.type;if(u.helmet!=null)out.helmet=String(u.helmet);if(u.jersey!=null)out.jersey=String(u.jersey);if(u.pants!=null)out.pants=String(u.pants);if(u.socks!=null)out.socks=String(u.socks);for(const k of ['facemask','numbers','stripe'])if(/^#[0-9a-f]{6}$/i.test(u[k]||''))out[k]=u[k];if(u.teamName!=null)out.teamName=String(u.teamName).slice(0,100);if(u.colors&&Array.isArray(u.colors))out.colors=u.colors.map(String);return out;}
 function list(type){const all=load().map(clone);return type?all.filter(x=>x.type===type):all;}
 function add(u){const v=validate(u);if(!v)return {ok:false,error:'invalid-uniform'};const all=load();if(all.some(x=>x.id===v.id))return {ok:false,error:'duplicate-id'};all.push(v);if(!save(all))return {ok:false,error:'storage-unavailable'};return {ok:true,uniform:clone(v)};}
 function remove(id){const all=load();const next=all.filter(x=>x.id!==String(id));if(next.length===all.length)return {ok:false,error:'not-found'};if(!save(next))return {ok:false,error:'storage-unavailable'};return {ok:true};}
 function clear(){save([]);return {ok:true};}
 const CSS='#rbud-overlay{position:fixed;inset:0;z-index:99987;display:none;align-items:center;justify-content:center;background:rgba(0,0,0,.85);font-family:"Press Start 2P",monospace;color:#fff}#rbud-overlay.rbud-open{display:flex}.rbud-panel{background:#2e1a1a;border:3px solid #ff6600;padding:16px;max-width:90vw;max-height:80vh;overflow:auto;border-radius:4px}.rbud-title{color:#ff6600;font-size:14px;margin-bottom:10px;text-align:center}.rbud-row{padding:6px 0;border-bottom:1px solid #333;font-size:10px}.rbud-btn{background:#ff6600;color:#fff;border:none;padding:6px 12px;margin:4px;cursor:pointer;font-family:inherit;font-size:9px;border-radius:2px}';
 function injectCSS(){if(root.document&&root.document.getElementById('rbud-css'))return;const st=root.document.createElement('style');st.id='rbud-css';st.textContent=CSS;root.document.head.appendChild(st);}
 function buildUI(){injectCSS();if(root.document.getElementById('rbud-overlay'))return root.document.getElementById('rbud-overlay');const o=root.document.createElement('div');o.id='rbud-overlay';o.innerHTML='<div class="rbud-panel"><div class="rbud-title">UNIFORM DESIGNER</div><div id="rbud-body"></div><button class="rbud-btn" id="rbud-close">CLOSE</button></div>';root.document.body.appendChild(o);o.querySelector('#rbud-close').addEventListener('click',close);return o;}
 function refresh(){
 const o=buildUI(),body=o.querySelector('#rbud-body'),d=root.document;body.replaceChildren();
 const form=d.createElement('div'),name=d.createElement('input'),team=d.createElement('input'),type=d.createElement('select');
 name.placeholder='Uniform name';team.placeholder='Team name';form.append(name,team,type);
 for(const t of TYPES){const opt=d.createElement('option');opt.value=t;opt.textContent=t;type.appendChild(opt);}
 const fields={},defaults={helmet:'#1e3a8a',facemask:'#94a3b8',jersey:'#1e3a8a',numbers:'#ffffff',pants:'#e2e8f0',socks:'#e2e8f0',stripe:'#eab308'};
 const preview=d.createElement('div');preview.style.cssText='display:flex;flex-direction:column;align-items:center;gap:2px;padding:12px';
 const parts={};for(const k of ['helmet','facemask','jersey','numbers','pants','stripe','socks']){const part=d.createElement('div');part.style.cssText='width:'+({helmet:38,facemask:30,jersey:60,numbers:24,pants:44,stripe:44,socks:32}[k])+'px;height:'+({helmet:28,facemask:5,jersey:36,numbers:12,pants:28,stripe:4,socks:12}[k])+'px;background:'+defaults[k];parts[k]=part;preview.appendChild(part);}
 for(const k of Object.keys(defaults)){const label=d.createElement('label'),input=d.createElement('input');input.type='color';input.value=defaults[k];input.oninput=()=>parts[k].style.background=input.value;fields[k]=input;label.append(k+' ',input);form.appendChild(label);}
 form.appendChild(preview);const button=d.createElement('button');button.className='rbud-btn';button.textContent='SAVE PRESET';button.onclick=()=>{const result=add({id:'uniform-'+Date.now(),name:name.value,teamName:team.value,type:type.value,...Object.fromEntries(Object.entries(fields).map(([k,v])=>[k,v.value]))});if(result.ok)refresh();else status.textContent=result.error;};form.appendChild(button);const status=d.createElement('div');status.textContent='Preview and saved presets only — not yet applied to game sprites.';form.appendChild(status);body.appendChild(form);
 for(const item of list()){const row=d.createElement('div');row.className='rbud-row';row.textContent=item.name+' | '+(item.teamName||'')+' | '+(item.type||'');const edit=d.createElement('button');edit.textContent='LOAD';edit.onclick=()=>{name.value=item.name;team.value=item.teamName||'';type.value=item.type||'home';for(const k of Object.keys(fields))if(/^#[0-9a-f]{6}$/i.test(item[k]||'')){fields[k].value=item[k];parts[k].style.background=item[k];}};row.appendChild(edit);body.appendChild(row);}
 }
 function show(){buildUI();refresh();root.document.getElementById('rbud-overlay').classList.add('rbud-open');}
 function close(){const o=root.document.getElementById('rbud-overlay');if(o)o.classList.remove('rbud-open');}
 function toggle(){const o=root.document.getElementById('rbud-overlay');if(o&&o.classList.contains('rbud-open'))close();else show();}
 root.RBUUniformDesigner={types:()=>TYPES.slice(),validate,add,remove,list,clear,show,close,toggle,refresh};
})(window);
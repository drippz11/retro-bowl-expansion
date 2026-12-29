/* Shared, keyboard-accessible table controls for the two Coach Mode views. */
(function(root){
  'use strict';
  const doc = root.document;
  function add(parent, tag, label, cls) {
    const node = doc.createElement(tag);
    if (label != null) node.textContent = label;
    if (cls) node.className = cls;
    parent.appendChild(node);
    return node;
  }
  function button(parent,label,fn,cls) {
    const b=add(parent,'button',label,cls);
    b.type='button';
    b.onclick=fn;
    return b;
  }
  function select(parent,label,pairs,fn) {
    const s=add(parent,'select');
    s.setAttribute('aria-label',label);
    for (const [key,title] of pairs) add(s,'option',title).value=key;
    s.onchange=()=>fn(s.value);
    return s;
  }
  function search(parent,label,fn) {
    const input=add(parent,'input');
    input.type='search';
    input.placeholder=label;
    input.setAttribute('aria-label',label);
    input.oninput=()=>fn(input.value);
    return input;
  }
  function open(title,context) {
    const dialog=add(doc.body,'dialog',null,'rbe-desk');
    dialog.setAttribute('aria-label',title);
    const shell=add(dialog,'div',null,'desk-shell');
    const head=add(shell,'header');
    const brand=add(head,'div');
    add(brand,'small',context,'desk-kicker');
    add(brand,'h1',title);
    const meta=add(head,'div',null,'desk-meta');
    const nav=add(shell,'nav');
    const layout=add(shell,'main');
    const primary=add(layout,'section');
    const filters=add(primary,'div',null,'desk-filters');
    const area=add(primary,'div',null,'desk-scroll');
    const side=add(layout,'aside');
    const footer=add(shell,'footer');
    const message=add(footer,'div',null,'desk-message');
    message.setAttribute('role','status');
    const actions=add(footer,'div',null,'desk-actions');
    function close(){ dialog.close(); dialog.remove(); }
    dialog.oncancel=e=>e.preventDefault();
    for (const key of ['pointerdown','pointerup','touchstart','touchend','mousedown','mouseup','click','keydown','keyup'])
      dialog.addEventListener(key,e=>e.stopPropagation());
    dialog.showModal();
    return {dialog,head,meta,nav,layout,filters,area,side,actions,message,close};
  }
  function tabs(parent,labels,change) {
    const buttons=labels.map((label,i)=>button(parent,label,()=>choose(i)));
    function choose(index) {
      buttons.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===index)));
      change(index);
    }
    return choose;
  }
  function sorter(initial) {
    let key=initial,dir=-1,clicked=false;
    function toggle(k) {
      dir=clicked && key===k ? -dir : -1;
      key=k; clicked=true;
    }
    function sort(rows) {
      return rows.sort((a,b)=>dir*(a[key]-b[key]) || a.name.localeCompare(b.name) || a.id-b.id);
    }
    function heading(row,k,label,render) {
      const th=add(row,'th');
      th.scope='col';
      th.setAttribute('aria-sort',k===key?(dir<0?'descending':'ascending'):'none');
      const b=button(th,label+(key===k?(dir<0?' ▼':' ▲'):' ↕'),()=>{
        const region=row.closest('.desk-scroll'),index=[...row.querySelectorAll('button')].indexOf(b);
        toggle(k);
        render();
        region.querySelectorAll('thead button')[index]?.focus({preventScroll:true});
      });
      b.setAttribute('aria-label','Sort by '+label);
    }
    return {sort,heading,toggle};
  }
  function table(area) {
    area.replaceChildren();
    area.scrollTop=0;
    const t=add(area,'table'),row=add(add(t,'thead'),'tr');
    return {row,body:add(t,'tbody')};
  }
  const clubName=i=>root.RBC27Franchise?.club?.(i)?.name || ('Club '+(i+1));
  root.RBEDesk={add,button,select,search,open,tabs,sorter,table,clubName};
})(window);

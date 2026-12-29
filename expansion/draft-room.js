(function(root){
  'use strict';
  const {add,button,select,search,open,tabs,sorter,table,clubName}=root.RBEDesk;
  function start(league,club,done) {
    const draft=root.RBEFantasy.create(league,club);
    const {order,origin,needs,available,log,rating}=draft;
    const year=league.rbHistoricalStartYear || 2026;
    const ui=open('FANTASY DRAFT',year+' NFL  /  '+clubName(club)+'  /  32 CLUBS');
    const sort=sorter('ovr');
    let tab=0,filter='',term='',confirmation='',selected=null;
    const positions=Object.keys(needs);
    const choose=tabs(ui.nav,['Draft board','My roster','Pick history'],index=>{
      tab=index; confirmation=''; selected=null; render();
    });
    const position=select(ui.filters,'Position',[['','All positions'],...positions.map(p=>[p,p])],v=>{
      filter=v; selected=null; rows();
    });
    const query=search(ui.filters,'Find a player',v=>{term=v.toLowerCase().trim(); selected=null; rows();});
    const total=add(ui.filters,'small');
    function team(id){return clubName(origin.get(id));}
    function act(id,finish=false) {
      if (!draft.pick(id,finish)) return;
      term=query.value=''; filter=position.value='';
      choose(available.size?0:1);
    }
    function rows() {
      const choosing=tab===0;
      const {row,body}=table(ui.area);
      add(row,'th','PLAYER');
      if (tab===2) add(row,'th','PICK');
      if (tab!==2) for (const [k,label] of [['ovr','OVR'],['age','AGE'],['pot','POT']])
        sort.heading(row,k,label,rows);
      else add(row,'th','CLUB');
      if (choosing) add(row,'th','');
      const list=choosing ? Array.from(available.values(),p=>({p})) :
        log.map(({p,team},i)=>({p,team,n:i+1})).filter(r=>tab===2||r.team===club);
      const visible=list.filter(({p})=>(!filter||filter===p.pos) &&
        (!term||p.name.toLowerCase().includes(term)) && (!choosing||needs[p.pos]))
        .map(({p,team,n})=>({...p,team,n,pot:rating.get(p.id)}));
      if (tab!==2) sort.sort(visible); else visible.reverse();
      total.textContent=visible.length+(choosing?' eligible':' players');
      for (const p of visible) {
        const tr=add(body,'tr',null,p.id===selected?'chosen':'');
        const name=add(tr,'td');
        add(name,'span',p.name);
        add(name,'small',p.pos+'  ·  '+team(p.id)+(tab===1?'  ·  #'+p.n:''));
        if (tab===2) {
          add(tr,'td','#'+p.n);
          add(tr,'td',clubName(p.team));
        } else {
          add(add(tr,'td'),'strong',p.ovr);
          add(tr,'td',p.age); add(tr,'td',p.pot);
          if (choosing) {
            const b=button(add(tr,'td'),selected===p.id?'Confirm':'Pick',()=>{
              if (selected===p.id) return act(p.id);
              selected=p.id;
              const previous=body.querySelector('.chosen');
              if(previous){previous.className='';previous.querySelector('button').textContent='Pick';}
              tr.className='chosen'; b.textContent='Confirm';
              ui.message.textContent='Confirm '+p.pos+' '+p.name+' at #'+(log.length+1)+'.';
            },selected===p.id?'primary':'');
            b.setAttribute('aria-label','Pick '+p.name);
          }
        }
      }
      if(!visible.length) add(ui.area,'p',!available.size&&choosing?'Draft complete. Review your roster before you start.':'No matches. Check the position or search again.','desk-empty');
    }
    function render() {
      ui.side.replaceChildren();
      ui.actions.replaceChildren();
      const complete=!available.size;
      const round=Math.floor(log.length/32)+1;
      const mine=log.filter(r=>r.team===club);
      const next=round*32+(round%2 ? 31-order.indexOf(club) : order.indexOf(club))+1;
      ui.meta.textContent=complete?'24 / 24  ·  READY FOR WEEK 1':
        clubName(club)+'  ·  R'+round+' / 24  ·  PICK #'+(log.length+1)+(round<24?'  ·  NEXT #'+next:'');
      add(ui.side,'h2',complete?'Roster complete':'Roster needs  /  '+mine.length+' of 24');
      if (!complete) {
        const grid=add(ui.side,'div',null,'desk-pairs');
        for(const pos of positions) {
          const b=button(grid,pos+'  '+(needs[pos]||'✓'),()=>{
            filter=position.value=filter===pos?'':pos;
            term=query.value=''; choose(0);
          });
          b.disabled=!needs[pos];
          b.setAttribute('aria-pressed',String(filter===pos));
        }
        const best=draft.recommendation();
        add(ui.side,'h2','GM recommendation');
        add(ui.side,'div',best.name);
        add(ui.side,'p',best.pos+'  ·  '+best.ovr+' OVR  ·  Age '+best.age);
      }
      add(ui.side,'h2',complete?'Your draft class':'Latest picks');
      for (let i=log.length-1;i>=0;i--) {
        const {team,p}=log[i];
        if(complete ? team!==club : i<log.length-5) continue;
        const item=add(ui.side,'div',null,'desk-item');
        add(item,'small','#'+(i+1)+'  ·  '+clubName(team)+'  ·  '+p.pos);
        add(item,team===club?'strong':'span',p.name);
      }
      if (!log.length) add(ui.side,'p','You have the first pick. The order reverses each round.');
      ui.message.textContent=complete?'Review your team. Start season locks in all 768 picks.':
        'Snake draft · '+available.size+' left'+(mine.length?' · Last pick '+mine.at(-1).p.name:' · Pick twice to confirm');
      function confirm(type) {confirmation=type;selected=null;render();}
      if (confirmation) {
        const leave=confirmation==='leave';
        ui.message.textContent=leave?'Discard all picks and start with the original '+year+' rosters?':'Let your GM fill the rest of the roster? You can undo this.';
        button(ui.actions,'Back',()=>confirm(''));
        button(ui.actions,leave?'Use original teams':'Finish draft',()=>{
          if (!leave) return act(null,true);
          ui.close();done();
        },'primary');
      } else {
        button(ui.actions,'Original teams',()=>confirm('leave'),'plain');
        button(ui.actions,'Undo',()=>{if(draft.undo()){term=query.value=filter=position.value='';choose(0);}}).disabled=!draft.canUndo();
        if (complete) button(ui.actions,'Start season',()=>{
          if(draft.commit()){ui.close();done();}
        },'primary');
        else {
          button(ui.actions,'Auto finish',()=>confirm('finish'));
          button(ui.actions,'Auto pick',()=>act(null),'primary');
        }
      }
      ui.layout.inert=!!confirmation;
      ui.nav.inert=!!confirmation;
      rows();
    }
    choose(0);
  }
  root.RBEFantasy.start=start;
})(window);

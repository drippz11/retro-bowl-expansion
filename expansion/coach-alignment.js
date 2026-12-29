/* Targeted FBS opening memberships. Keep the modern school universe,
   leagues and postseason. AAC holds schools from the former Big East.
   https://s3.amazonaws.com/fs.ncaa.org/Docs/stats/football_records/Standings.pdf
   https://www.secsports.com/history
   https://big12sports.com/standings.aspx?standings=14
   https://utahutes.com/news/2011/7/1/Utah_and_Colorado_Officially_Join_the_Pac_12_Conference */
(function(root) {
  'use strict';
  // Native IDs are never interchangeable with inactive conference copies.
  const AAC=3,B12=4,CUSA=6,IND=7,PAC=10,SUN=12,MW=13,ACC=14,MAC=15,B10=16,SEC=17;
  const moves = [
    [61,'Oklahoma',SEC,B12],[64,'Texas',SEC,B12],
    [146,'Missouri',SEC,B12,2012,SEC],[150,'Texas A&M',SEC,B12,2012,SEC],
    [74,'Nebraska',B10,B12,2011,B10],[70,'Maryland',B10,ACC,2014,B10],
    [79,'Rutgers',B10,AAC,2014,B10],[37,'Louisville',ACC,AAC,2014,ACC],
    [41,'Pitt',ACC,AAC,2013,ACC],[42,'Syracuse',ACC,AAC,2013,ACC],
    [51,'SMU',ACC,CUSA,2013,AAC],[46,'Cincinnati',B12,AAC,2023,B12],
    [48,'Houston',B12,CUSA,2013,AAC,2023,B12],[56,'UCF',B12,CUSA,2013,AAC,2023,B12],
    [63,'TCU',B12,MW,2012,B12],[66,'West Virginia',B12,AAC,2012,B12],
    [97,'BYU',B12,MW,2011,IND,2023,B12],
    [126,'Arizona',B12,PAC],[127,'Arizona State',B12,PAC],[128,'California',ACC,PAC],
    [129,'Colorado',B12,B12,2011,PAC],[135,'Utah',B12,MW,2011,PAC],
    [130,'Oregon',B10,PAC],[132,'Stanford',ACC,PAC],[133,'UCLA',B10,PAC],
    [134,'USC',B10,PAC],[136,'Washington',B10,PAC],
    [115,'Boise State',PAC,MW],[116,'Colorado State',PAC,MW],[117,'Fresno State',PAC,MW],
    [121,'San Diego State',PAC,MW],[124,'Utah State',PAC,MW],[160,'Texas State',PAC,SUN],
    [110,'Northern Illinois',MW,MAC],[92,'UTEP',MW,CUSA],
    [50,'Navy',AAC,IND,2015,AAC],[96,'Army',AAC,IND],
    [81,'Charlotte',AAC,CUSA,2023,AAC],[83,'Florida Atlantic',AAC,SUN,2013,CUSA,2023,AAC],
    [87,'North Texas',AAC,SUN,2013,CUSA,2023,AAC],[89,'Rice',AAC,CUSA,2023,AAC],
    [91,'UAB',AAC,CUSA,2023,AAC],[93,'UTSA',AAC,CUSA,2023,AAC],
    [82,'FIU',CUSA,SUN,2013,CUSA],[86,'Middle Tennessee',CUSA,SUN,2013,CUSA],
    [94,'Western Kentucky',CUSA,SUN,2014,CUSA],[95,'Liberty',CUSA,IND,2023,CUSA]
  ];
  function plan(teams,year) {
    if (!Number.isInteger(year) || year<2009 || year>2023) return [];
    const byId=new Map(teams.map(t=>[t.id,t]));
    const changes=[];
    for (const [id,name,from,first,...eras] of moves) {
      let to=first;
      for (let i=0;i<eras.length;i+=2) if (year>=eras[i]) to=eras[i+1];
      const t=byId.get(id);
      if (!t || t.name!==name || t.conference!==from || t.pending)
        throw Error('Conference setup mismatch for '+name);
      if (to!==from) changes.push({id,from,to});
    }
    return changes;
  }
  const key='rb_conference_move';
  const original=new WeakMap();
  function restore(m) {
    const old=original.get(m);
    if(!old) return;
    original.delete(m);
    for(const [map,conf,div,raw] of old) {
      root.ds_map_set(map,'conference',conf);
      root.ds_map_set(map,'division',div);
      if(raw==null)root.ds_map_delete(map,key);
      else root.ds_map_set(map,key,raw);
    }
  }
  function apply(m,p,building=false) {
    if(!m || !p || p.side!=='college' || !m.gmlco_mode || m.rbHS || Number(m.gmlqb_mode) ||
       root.global?.gmlexhibition || root.RBC27.online() || Number(m.gmlyear||1)!==1 ||
       Number(m.gmlweek)>1 || Number(m.gmlgamestarts)>0 || Number(m.gmlmatchcount)>0 ||
       m.rbSetupCommitted || !m.gmlteamlist || !m.gmlconferences || original.has(m)) return;
    const year=p.alignment==='modern'?2026:p.alignment==='season'?p.year:Number(p.alignment);
    if(!Number.isInteger(year)||year<2009||year>2023)return;
    const get=root.ds_map_find_value, set=root.ds_map_set;
    try {
      const maps=new Map(),teams=[];
      for(let i=0;i<root.ds_list_size(m.gmlteamlist);i++) {
        const t=root.ds_list_find_value(m.gmlteamlist,i);
        if(!root.ds_exists(t,1)||+get(t,'active')===0)continue;
        const id=+get(t,'uid');
        maps.set(id,t);
        teams.push({id,name:String(get(t,'name')),conference:+get(t,'conference'),pending:!!get(t,key)});
      }
      const changes=plan(teams,year);
      const active=new Set();
      for(let i=0;i<root.array_length(m.gmlconferences);i++){
        const c=root.yyInst(m,m,m.gmlconferences[i]);
        if(+c.gmlactive && +c.gmltier===1)active.add(+c.gmluid);
      }
      if(!changes.length || changes.some(c=>!active.has(c.to)))return;
      const before=[];
      original.set(m,before);
      for(const {id,from,to} of changes){
        const t=maps.get(id),division=+get(t,'division')||0;
        before.push([t,from,division,get(t,key)]);
        set(t,'conference',to);
        set(t,'division',0);
        // Use the same record the scheduler reads in subsequent seasons.
        set(t,key,JSON.stringify([{season:1,applied:true,opening:year,from,to,division,rivals:[]}]));
      }
      // An already open empty slot can have a pre-generated Week 0 slate.
      // Replace it only after the native generator has built a complete one.
      if(!building && root.ds_exists(m.gmlschedule,2) && root.ds_list_size(m.gmlschedule)>0) {
        const old=m.gmlschedule;
        const next=root.RBC27ScheduleInput.rebuildOpening(m,m);
        if(!root.ds_exists(next,2)||!root.ds_list_size(next))throw Error('Empty opening schedule');
        m.gmlschedule=next;
        // The original list belongs to the empty setup slot.
        root.ds_list_destroy(old);
      }
    } catch(e) {
      restore(m);
      console.warn('[Expansion] Could not apply opening alignment',e);
    }
  }
  root.RBEAlign={plan,apply,restore};
})(window);

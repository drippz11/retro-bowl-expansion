/* College Football Reference. Data and classifications from cfbfastR.
   Data only; no engine mutation. */
(function(root){
 'use strict';
 if(root.RBUCFBReference)return;
 const KEY='rb_expansion_cfb_reference_v1';
 function storage(){try{const s=root.localStorage;if(s){const k='__rbe_cfb_probe';s.setItem(k,'1');s.removeItem(k);return s;}}catch(_){}return null;}
 function clone(x){return JSON.parse(JSON.stringify(x));}

 // Conference data from cfbfastR documentation
 const CONFERENCES=[
  {id:1,name:'American Athletic Conference',shortName:'American',abbreviation:'AAC',classification:'fbs',fbsClass:'G5'},
  {id:2,name:'Atlantic Coast Conference',shortName:'ACC',abbreviation:'ACC',classification:'fbs',fbsClass:'P5'},
  {id:3,name:'Big 12 Conference',shortName:'Big 12',abbreviation:'B12',classification:'fbs',fbsClass:'P5'},
  {id:4,name:'Big Ten Conference',shortName:'Big Ten',abbreviation:'B1G',classification:'fbs',fbsClass:'P5'},
  {id:5,name:'Conference USA',shortName:'CUSA',abbreviation:'CUSA',classification:'fbs',fbsClass:'G5'},
  {id:6,name:'FBS Independents',shortName:'Independent',abbreviation:'Ind',classification:'fbs',fbsClass:'G5'},
  {id:7,name:'Mid-American Conference',shortName:'MAC',abbreviation:'MAC',classification:'fbs',fbsClass:'G5'},
  {id:8,name:'Mountain West Conference',shortName:'Mountain West',abbreviation:'MWC',classification:'fbs',fbsClass:'G5'},
  {id:9,name:'Pac-12 Conference',shortName:'Pac-12',abbreviation:'PAC',classification:'fbs',fbsClass:'P5'},
  {id:10,name:'Southeastern Conference',shortName:'SEC',abbreviation:'SEC',classification:'fbs',fbsClass:'P5'},
  {id:11,name:'Sun Belt Conference',shortName:'Sun Belt',abbreviation:'SBC',classification:'fbs',fbsClass:'G5'}
 ];
 const DIVISIONS=['fbs','fcs','ii','ii/iii','iii'];
 const FBS_CLASSES={pre2024:{power:'P5',group:'G5'},post2024:{power:'P4',group:'G6'}};
 function fbsClass(year){return (year||0)>=2024?FBS_CLASSES.post2024:FBS_CLASSES.pre2024;}
 const PLAY_TYPES=[
  {id:1,text:'Pass',abbreviation:'PASS'},
  {id:2,text:'Rush',abbreviation:'RUSH'},
  {id:3,text:'Punt',abbreviation:'PUNT'},
  {id:4,text:'Field Goal',abbreviation:'FG'},
  {id:5,text:'Kickoff',abbreviation:'KICK'},
  {id:6,text:'Extra Point',abbreviation:'XP'},
  {id:7,text:'Penalty',abbreviation:'PEN'},
  {id:8,text:'Sack',abbreviation:'SACK'},
  {id:9,text:'Interception',abbreviation:'INT'},
  {id:10,text:'Fumble',abbreviation:'FUM'},
  {id:11,text:'Touchdown',abbreviation:'TD'},
  {id:12,text:'Safety',abbreviation:'SAF'},
  {id:13,text:'Two Point Conversion',abbreviation:'2PT'},
  {id:14,text:'Blocked Kick',abbreviation:'BLK'},
  {id:15,text:'Blocked Punt',abbreviation:'BLKP'},
  {id:16,text:'Fake Punt',abbreviation:'FAKEP'},
  {id:17,text:'Fake Field Goal',abbreviation:'FAKEFG'},
  {id:18,text:'Onside Kick',abbreviation:'ONSIDE'},
  {id:19,text:'Squib Kick',abbreviation:'SQUIB'},
  {id:20,text:'Fair Catch',abbreviation:'FAIR'},
  {id:21,text:'Touchback',abbreviation:'TB'},
  {id:22,text:'Downed',abbreviation:'DOWN'},
  {id:23,text:'Out of Bounds',abbreviation:'OOB'},
  {id:24,text:'Incomplete',abbreviation:'INC'},
  {id:25,text:'Complete',abbreviation:'COMP'},
  {id:26,text:'First Down',abbreviation:'1ST'},
  {id:27,text:'Third Down',abbreviation:'3RD'},
  {id:28,text:'Fourth Down',abbreviation:'4TH'},
  {id:29,text:'Red Zone',abbreviation:'RZ'},
  {id:30,text:'Goal Line',abbreviation:'GL'},
  {id:31,text:'Two Minute Drill',abbreviation:'2MIN'},
  {id:32,text:'Hurry Up',abbreviation:'HURRY'},
  {id:33,text:'No Huddle',abbreviation:'NOH'},
  {id:34,text:'Audible',abbreviation:'AUD'},
  {id:35,text:'Hot Route',abbreviation:'HOT'},
  {id:36,text:'Motion',abbreviation:'MOT'},
  {id:37,text:'Shift',abbreviation:'SHIFT'},
  {id:38,text:'Play Action',abbreviation:'PA'},
  {id:39,text:'RPO',abbreviation:'RPO'},
  {id:40,text:'Screen',abbreviation:'SCR'},
  {id:41,text:'Draw',abbreviation:'DRAW'},
  {id:42,text:'Bootleg',abbreviation:'BOOT'},
  {id:43,text:'Option',abbreviation:'OPT'},
  {id:44,text:'Sneak',abbreviation:'SNEAK'},
  {id:45,text:'Kneel',abbreviation:'KNEEL'}
 ];

 function listConferences(classification){const all=clone(CONFERENCES);return classification?all.filter(c=>c.classification===classification):all;}
 function listPlayTypes(){return clone(PLAY_TYPES);}
 function findConference(abbr){return clone(CONFERENCES.find(c=>c.abbreviation===abbr)||null);}
 function listDivisions(){return DIVISIONS.slice();}
 const CSS='rbcfb-overlay{position:fixed;inset:0;z-index:99948;display:none;align-items:center;justify-content:center;background:rgba(0,0,0,.85);font-family:"Press Start 2P",monospace;color:#fff}rbcfb-overlay.rbcfb-open{display:flex}rbcfb-panel{background:#1a2e1a;border:3px solid #cc0000;padding:16px;max-width:90vw;max-height:80vh;overflow:auto;border-radius:4px}rbcfb-title{color:#cc0000;font-size:14px;margin-bottom:10px;text-align:center}rbcfb-row{padding:6px 0;border-bottom:1px solid #333;font-size:9px}rbcfb-btn{background:#cc0000;color:#fff;border:none;padding:6px 12px;margin:4px;cursor:pointer;font-family:inherit;font-size:9px;border-radius:2px}';
 function injectCSS(){if(root.document&&root.document.getElementById('rbcfb-css'))return;const st=root.document.createElement('style');st.id='rbcfb-css';st.textContent=CSS;root.document.head.appendChild(st);}
 function buildUI(){injectCSS();if(root.document.getElementById('rbcfb-overlay'))return root.document.getElementById('rbcfb-overlay');const o=root.document.createElement('div');o.id='rbcfb-overlay';o.innerHTML='<div class="rbcfb-panel"><div class="rbcfb-title">COLLEGE FOOTBALL REF</div><div id="rbcfb-body"></div><button class="rbcfb-btn" id="rbcfb-close">CLOSE</button></div>';root.document.body.appendChild(o);o.querySelector('#rbcfb-close').addEventListener('click',close);return o;}
 function refresh(){const o=buildUI();const body=o.querySelector('#rbcfb-body');body.innerHTML='<div class="rbcfb-row"><b>Conferences:</b> '+CONFERENCES.length+'</div>'+CONFERENCES.map(c=>'<div class="rbcfb-row">'+c.abbreviation+' - '+c.name+' ('+c.fbsClass+')</div>').join('');}
 function show(){buildUI();refresh();root.document.getElementById('rbcfb-overlay').classList.add('rbcfb-open');}
 function close(){const o=root.document.getElementById('rbcfb-overlay');if(o)o.classList.remove('rbcfb-open');}
 function toggle(){const o=root.document.getElementById('rbcfb-overlay');if(o&&o.classList.contains('rbcfb-open'))close();else show();}

 root.RBUCFBReference={conferences:()=>clone(CONFERENCES),listConferences,findConference,divisions:listDivisions,playTypes:listPlayTypes,fbsClass,show,close,toggle,refresh};
})(window);
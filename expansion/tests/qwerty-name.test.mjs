import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {
  NAME_ROWS,NATIVE_LAYOUT,
  patchNamePage,patchNativeKeyboard
} from '../patch-qwerty-name.mjs';

const NAME_PAGE_FIXTURE=`  H.page('name',function(x){
    var f=H.frame(),key=field,n=f.nameText??nameOf(x,key),ui=H.ui;
    function set(v){f.nameText=v.slice(0,14);}
    var out=ui.box(12,35,456,34)+ui.text(n+'_',22,36,349,32,11)+ui.text(n.length+'/14',380,36,76,32,8,ui.muted,'right');
    "ABCDEFGHIJKLMNOPQRSTUVWXYZ-' ".split('').forEach(function(c,i){
      out+=H.button(c===' '?'SPACE':c,12+46*(i%10),76+38*Math.floor(i/10),c===' '?88:42,34,
        function(){set(n+(n&&!/[ '-]$/.test(n)?c.toLowerCase():c));},'j-tab');
    });
    out+=H.button('CLEAR',12,192,137,34,function(){set('');},'j-flat')+H.button('ERASE',153,192,154,34,function(){set(n.slice(0,-1));})+
      H.button('DONE',311,192,157,34,n.trim()?function(){x.s[key]=n.trim();save(x);H.back();}:null,'j-primary');
    return {title:key==='fname'?'FIRST NAME':'LAST NAME',extra:out};
  });`;

const NATIVE_FIXTURE='    gmlkeys[__yy_gml_array_check_index_set(0)] = "0123456789\b\\nABCDEFGHIJKLM\\nNOPQRSTUVWXYZ\\n!/*⇧ ,.-\\r";\n    gmlkeys[__yy_gml_array_check_index_set(1)] = "01234567\b\\n89ABCDEF\\r";';

function nativeKeyboardRows(layout=NATIVE_LAYOUT){
  return layout.split('\\n').map(row=>{
    const keys=[];
    for(let i=0;i<row.length;i++){
      if(row[i]==='\\'&&row[i+1]==='r'){keys.push('\r');i++;continue;}
      keys.push(row[i]);
    }
    const width=keys.reduce((total,key)=>total+(key==='\b'||key===' '||key==='\r'?3:1),0);
    return {keys,width};
  });
}

function namePageHarness(){
  const buttons=[],frame={nameText:undefined};
  let pageFn=null,backs=0,saves=0;
  const H={
    frame:()=>frame,
    ui:{box:()=>'',text:()=>'',muted:''},
    button:(label,x,y,w,h,action,cls)=>{buttons.push({label,x,y,w,h,action,cls});return '';},
    back:()=>{backs++;},
    page:(name,fn)=>{pageFn=fn;}
  };
  vm.runInNewContext(patchNamePage(NAME_PAGE_FIXTURE),{H,field:'fname',nameOf:()=> 'Everson',save:()=>{saves++;},console});
  const x={s:{}};
  const render=()=>{buttons.length=0;return pageFn(x);};
  render();
  return {buttons,frame,render,x,state:()=>({backs,saves})};
}

test('name page rows cover every original letter and punctuation key in QWERTY order',()=>{
  assert.deepEqual(Array.from(NAME_ROWS),['QWERTYUIOP','ASDFGHJKL',"-ZXCVBNM'"]);
  const letters=NAME_ROWS.join('');
  assert.equal(letters.length,28);
  assert.equal(new Set(letters).size,28);
  assert.equal(letters.split('').sort().join(''),"ABCDEFGHIJKLMNOPQRSTUVWXYZ-'".split('').sort().join(''));
  assert.equal(NAME_ROWS[0],'QWERTYUIOP');
  assert.equal(NAME_ROWS[1],'ASDFGHJKL');
  assert.equal(NAME_ROWS[2][0],'-');
  assert.equal(NAME_ROWS[2].at(-1),"'");
});

test('name page renders QWERTY rows inside the panel and types, erases, clears and saves a name',()=>{
  const h=namePageHarness();
  const find=label=>h.buttons.find(b=>b.label===label);
  assert.equal(h.render().title,'FIRST NAME');
  for(const row of NAME_ROWS){
    row.split('').forEach((c,i)=>{
      const b=find(c);assert.ok(b,'missing key '+c);
      assert.equal(b.x,(row===NAME_ROWS[0]?12:35)+46*i,'x for '+c);
      assert.equal(b.y,row===NAME_ROWS[0]?76:row===NAME_ROWS[1]?114:152,'y for '+c);
      assert.equal(b.w,42);assert.equal(b.h,34);
      assert.ok(b.x>=12&&b.x+b.w<=468,'inside the panel: '+c);
    });
  }
  for(const [label,x,w] of [['CLEAR',12,134],['SPACE',150,134],['ERASE',288,88],['DONE',380,88]]){
    const b=find(label);assert.ok(b,label);
    assert.equal(b.x,x,label+' x');assert.equal(b.y,192,label+' y');assert.equal(b.w,w,label+' width');assert.equal(b.h,34,label+' height');
    assert.ok(b.x+b.w<=468,label+' stays inside the panel');
  }
  assert.equal(find('SPACE').x+find('SPACE').w+4,find('ERASE').x);
  assert.equal(find('ERASE').x+find('ERASE').w+4,find('DONE').x);
  const click=label=>{const b=find(label);assert.ok(b,'button '+label);assert.equal(typeof b.action,'function',label+' is enabled');b.action();h.render();};
  click('Q');assert.equal(h.frame.nameText,'Eversonq');
  click('SPACE');assert.equal(h.frame.nameText,'Eversonq ');
  assert.equal(find('SPACE').action,null,'SPACE is disabled after a space');
  click('Z');assert.equal(h.frame.nameText,'Eversonq Z');
  click('ERASE');assert.equal(h.frame.nameText,'Eversonq ');
  click('CLEAR');assert.equal(h.frame.nameText,'');
  assert.equal(find('SPACE').action,null,'SPACE is disabled on an empty name');
  assert.equal(find('DONE').action,null,'DONE is disabled on an empty name');
  for(const label of ['T','E','S','T','SPACE','N','A','M','E'])click(label);
  assert.equal(h.frame.nameText,'Test Name');
  assert.equal(typeof find('SPACE').action,'function');
  assert.equal(typeof find('DONE').action,'function');
  find('DONE').action();
  assert.equal(h.x.s.fname,'Test Name');
  assert.deepEqual(h.state(),{backs:1,saves:1});
});

test('native keyboard keeps every original key and fits 13 key slots on each of four rows',()=>{
  const rows=nativeKeyboardRows();
  assert.equal(rows.length,4);
  for(const row of rows)assert.equal(row.width,13,row.keys.join(''));
  const expected=Array.from('0123456789\b\nABCDEFGHIJKLM\nNOPQRSTUVWXYZ\n!/*⇧ ,.-\r').filter(c=>c!=='\n').sort();
  const actual=rows.flatMap(row=>row.keys).sort();
  assert.deepEqual(actual,expected);
  assert.equal(rows[0].keys.join(''),'0123456789\b');
  assert.equal(rows[1].keys.join(''),'QWERTYUIOP!/*');
  assert.equal(rows[2].keys.join(''),'⇧ASDFGHJKL,.-');
  assert.equal(rows[3].keys.join(''),'ZXCVBNM \r');
  assert.equal(NATIVE_LAYOUT.includes('QWERTYUIOP!/*\\n⇧ASDFGHJKL,.-\\nZXCVBNM \\r'),true);
});

test('native keyboard patch replaces only keyboard type 0',()=>{
  const out=patchNativeKeyboard(NATIVE_FIXTURE);
  assert.ok(out.includes('gmlkeys[__yy_gml_array_check_index_set(0)] = "'+NATIVE_LAYOUT+'";'));
  assert.ok(out.includes('gmlkeys[__yy_gml_array_check_index_set(1)] = "01234567\b\\n89ABCDEF\\r";'));
  assert.equal(out.includes('ABCDEFGHIJKLM\\nNOPQRSTUVWXYZ'),false);
});

test('QWERTY patch fails loudly when a native anchor changes',()=>{
  assert.throws(()=>patchNamePage(NAME_PAGE_FIXTURE.replace("ABCDEFGHIJKLMNOPQRSTUVWXYZ-' ","ABC")),/name page keys: anchor changed/);
  assert.throws(()=>patchNativeKeyboard('gmlkeys[0] = "ABC";'),/native keyboard: anchor changed/);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import {sync,summary,clean} from './sync.mjs';
const guild='123456789012345678',bug='123456789012345670',idea='123456789012345671';
const env={BUG_FORUM:bug,IDEA_FORUM:idea,DISCORD_TOKEN:'discord',GH_TOKEN:'github',GITHUB_REPOSITORY:'test/game',SYNC:'true',PREVIEW:'false'};
function mock(){
 const issues=[];
 const threads=[bug,bug,idea,guild].map((parent_id,i)=>({id:'12345678901234568'+i,parent_id,guild_id:guild,name:i===2?'Team logos':'Black screen'}));
 async function send(url,auth,body){
  const {hostname,pathname}=new URL(url);
  if(hostname==='api.github.com'){
   assert.equal(auth,'Bearer github');
   if(body)issues.push({...body,user:{login:'github-actions[bot]'},state:'open',number:issues.length+1});
   return issues.slice();
  }
  assert.equal(auth,'Bot discord');
  if(pathname.endsWith('/active'))return {threads};
  if(pathname.includes('/messages/')){
   assert(!pathname.endsWith(threads[3].id));
   return {content:'example @everyone https://example.com'};
  }
  return {type:15,guild_id:guild};
 }
 return {issues,send};
}
test('preview and disabled sync make no writes or public previews of new text',async()=>{
 const {issues,send}=mock();
 for(const config of [{PREVIEW:'true'},{SYNC:''}]){
  const result=await sync({...env,...config},send);
  assert.match(result,/Would create 2/);assert.doesNotMatch(result,/example|Black screen/);
 }
 assert.equal(issues.length,0);
});
test('only allowed forums, high priority and duplicate handling including closed issues',async()=>{
 const {issues,send}=mock();await sync(env,send);
 assert.match(issues[0].title,/Bug.*High/);assert.match(issues[1].title,/Suggestion/);
 assert.doesNotMatch(issues[0].body,/@everyone|example.com/);
 Object.assign(issues[0],{state:'closed',state_reason:'completed',closed_at:new Date().toISOString()});
 const result=await sync(env,send);
 assert.match(result,/Black screen/);assert.doesNotMatch(result,/Team logos/);assert.equal(issues.length,2);
});
test('reject wrong channel IDs before reading messages',async()=>{
 await assert.rejects(sync({...env,BUG_FORUM:idea},mock().send),/distinct/);
 await assert.rejects(sync(env,async()=>({guild_id:guild,type:0})),/two Discord forums/);
});
test('draft stays within Discord limits and ignores forged markers',()=>{
 const issues=Array.from({length:100},(_,number)=>({number,title:'x'.repeat(200),body:'<!-- rbe:v1 1 '+'a'.repeat(64)+' -->',user:{login:'github-actions[bot]'},state:'closed',state_reason:'completed',closed_at:new Date().toISOString()}));
 assert(summary(issues,7).draft.length<2000);
 assert.equal(summary([{...issues[0],user:{login:'guest'}}],7).tracked.length,0);
 assert(!clean('@everyone <@111> a@b.com').includes('@'));
});

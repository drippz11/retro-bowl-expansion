import {appendFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {pathToFileURL} from 'node:url';

const idPattern = /^\d{15,21}$/;
const marker = /^<!-- rbe:v1 (\d+) ([a-f0-9]{64}) -->/;
const digest = value => createHash('sha256').update(value).digest('hex');

export function clean(text) {
  return String(text || '').replace(/https?:\/\/\S+|discord\.gg\/\S+/gi,'[link removed]')
    .replace(/<[@#][^>]*>|\S+@\S+\.\S+/g,'[redacted]')
    .replace(/[@#<>`\[\]\\\u0000-\u001f\u202a-\u202e\u2066-\u2069]/g,' ')
    .replace(/\s+/g,' ').trim();
}

export function report(thread, message, kind) {
  const title = clean(thread.name).slice(0,130);
  const body = clean(message.content).slice(0,1600);
  if (!title || message.author?.bot || message.webhook_id) return null;
  if (!body && !message.attachments?.length) throw Error('Missing starter text. Check Message Content Intent.');
  const priority = kind === 'Suggestion' ? 'Idea' :
    /crash|black screen|save (lost|deleted|corrupt)|lost (my )?save|won.t load|softlock|freeze|stuck/i.test(title+' '+body) ? 'High' : 'Normal';
  const key = digest([kind,title,body, ...(message.attachments||[]).map(a=>a.id)].join('|').toLowerCase());
  return {key,title:'['+kind+']['+priority+'] '+title,
    body:'<!-- rbe:v1 '+thread.id+' '+key+' -->\nCommunity submission. Treat as unverified feedback.\n\n    '+(body||'Attachment only. Review in Discord.')+
      '\n\n[Original forum post](https://discord.com/channels/'+thread.guild_id+'/'+thread.id+')'};
}

export function summary(issues,days,now=Date.now()) {
  const tracked=issues.filter(i=>marker.test(i.body||'') && !i.pull_request && i.user?.login==='github-actions[bot]');
  const done=tracked.filter(i=>i.state==='closed' && i.state_reason==='completed' &&
    Date.parse(i.closed_at)>=now-days*86400000).sort((a,b)=>Date.parse(b.closed_at)-Date.parse(a.closed_at));
  const lines=['🏈 RBE • Completed issues (last '+days+' days)','Review deployment before posting.'];
  for(const i of done){
    const line='• '+clean(i.title).slice(0,155)+' (#'+i.number+')';
    if(lines.join('\n').length+line.length>1850){lines.push('More completed issues on GitHub.');break;}
    lines.push(line);
  }
  if(!done.length)lines.push('No completed issues in this period.');
  return {tracked,draft:lines.join('\n')};
}

async function request(url,auth,body) {
  for(let attempt=0;attempt<3;attempt++){
    const res=await fetch(url,{method:body?'POST':'GET',redirect:'error',signal:AbortSignal.timeout(20000),
      headers:{Authorization:auth,'Content-Type':'application/json','User-Agent':'RBE-Assistant/1.0'},
      body:body?JSON.stringify(body):undefined});
    if(res.ok)return res.json();
    if(res.status===429 && attempt<2){
      const seconds=Number(res.headers.get('retry-after'))||5;
      if(seconds<=60){await new Promise(r=>setTimeout(r,1000*seconds));continue;}
    }
    throw Error(new URL(url).hostname+' returned HTTP '+res.status+'. Check bot access, repository permissions and rate limits.');
  }
}

export async function sync(env,send=request){
  const {BUG_FORUM:bug,IDEA_FORUM:idea,DISCORD_TOKEN:token,GH_TOKEN:gh,GITHUB_REPOSITORY:repo}=env;
  if(!token||!gh||!idPattern.test(bug)||!idPattern.test(idea)||bug===idea)throw Error('Configure the bot token and two distinct forum IDs.');
  const discord=path=>send('https://discord.com/api/v10'+path,'Bot '+token);
  const github=(path,body)=>send('https://api.github.com/repos/'+repo+'/issues'+path,'Bearer '+gh,body);
  const forums=await Promise.all([bug,idea].map(id=>discord('/channels/'+id)));
  const guild=forums[0].guild_id;
  if(!idPattern.test(guild)||forums.some(f=>f.type!==15||f.guild_id!==guild))throw Error('Choose two Discord forums from one server.');
  const {threads}=await discord('/guilds/'+guild+'/threads/active');
  const issues=[];
  for(let page=1;;page++){
    const batch=await github('?state=all&per_page=100&page='+page);
    issues.push(...batch);
    if(batch.length<100)break;
  }
  const {tracked,draft}=summary(issues,7);
  const ids=new Set(),keys=new Set();
  for(const issue of tracked){
    const [,id,key]=marker.exec(issue.body);
    ids.add(id);keys.add(key);
  }
  const write=env.SYNC==='true' && env.PREVIEW==='false';
  let added=0,duplicate=0,high=0,skipped=0;
  const candidates=threads.filter(t=>t.guild_id===guild && [bug,idea].includes(t.parent_id) &&
    idPattern.test(t.id)&&!ids.has(t.id)).sort((a,b)=>Number(b.parent_id===bug)-Number(a.parent_id===bug));
  for(const t of candidates){
    if(added>=10)break;
    const message=await discord('/channels/'+t.id+'/messages/'+t.id);
    const item=report(t,message,t.parent_id===bug?'Bug':'Suggestion');
    if(!item){skipped++;continue;}
    if(keys.has(item.key)){duplicate++;continue;}
    if(item.title.startsWith('[Bug][High]'))high++;
    if(write)await github('',{title:item.title,body:item.body});
    keys.add(item.key);added++;
  }
  return ['## RBE Assistant • '+(write?'Sync':'Preview'),
    (write?'Created ':'Would create ')+added+' issues (limit 10 per run), '+high+' high priority, '+duplicate+' exact duplicates, '+skipped+' ignored.',
    tracked.filter(i=>i.state==='open').length+' open before this run.','### Discord draft','```text',draft,'```'].join('\n');
}

if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href){
  try{
    const result=await sync(process.env);
    appendFileSync(process.env.GITHUB_STEP_SUMMARY,result+'\n');
  }catch(error){console.error(error.message);process.exitCode=1;}
}

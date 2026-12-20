// Lens Studio editor side only. Never serialize a live ref into the design.
const read=(fn,fallback)=>{try{const result=fn();return result==null?fallback:result}catch(e){return fallback}};
const methods={behavior:['trigger'],sound:['play','stop'],object:['enable','disable','toggle'],function:[]};
const events=['down','up','hold','tap','change','Shot','Hit','Empty','Reload','Loaded','Damage','Dead'];
function identity(ref,path){
 const uuid=read(()=>String(ref.id).replace(/[{}-]/g,''),'');
 if(/^[0-9a-f]{32}$/i.test(uuid))return uuid.toLowerCase();
 // Legacy/mock scenes without UUIDs must never choose between identical paths.
 const raw=uuid&&uuid!=='undefined'&&uuid!=='null'&&uuid!=='[object Object]'?uuid:path;
 let hash=2166136261;
 for(let i=0;i<raw.length;i++)hash=Math.imul(hash^raw.charCodeAt(i),16777619);
 return (hash>>>0).toString(36);
}
function triggers(c){
 const names=[];
 for(const field of read(()=>c.inputNames,[])){
  if(!/trigger/i.test(field)||!/name|custom/i.test(field)||/send|response|type|mode/i.test(field))continue;
  const v=read(()=>c[field],null);
  for(const s of Array.isArray(v)?v:[v]){
   if(typeof s==='string'&&s.trim()===s&&s&&!names.includes(s))names.push(s);
  }
 }
 return names;
}
export function scan(project){
 const out=[],keys=new Map(),labels=new Map(),visited=new Set();
 function add(ref,label,kind){
  const key='uiRef_'+identity(ref,kind+'|'+label);
  const entry={key,label,ref,kind,methods:methods[kind].slice(),ambiguous:false,triggers:kind==='behavior'?triggers(ref):[]};
  if(keys.has(key))entry.ambiguous=keys.get(key).ambiguous=true;
  keys.set(key,entry);
  labels.set(label,(labels.get(label)||0)+1);
  out.push(entry);
 }
 function walk(o,parent){
  if(!o||visited.has(o))return;
  visited.add(o);
  const name=read(()=>o.name,'')||'Untitled';
  if(!parent&&name.startsWith('UI Studio - '))return;
  if(!parent&&/^UIStudio_\d+(_HUD)?$/.test(name))return;
  const path=parent?parent+' / '+name:name;
  add(o,path,'object');
  for(const c of read(()=>o.getComponents('AudioComponent'),null)||read(()=>o.components.filter(k=>k.type==='AudioComponent'),[])){
   add(c,path+' · Audio','sound');
  }
  for(const c of read(()=>o.getComponents('ScriptComponent'),null)||read(()=>o.components.filter(k=>k.type==='ScriptComponent'),[])){
   const script=read(()=>c.scriptAsset.name,'');
   if(!script||/^UIStudio_\d+/.test(script))continue;
   const behavior=/^(?:behavior(?:\s*script)?|behavior_helper)(?:\s*\(\d+\)|\s+\d+)?(?:\.[jt]s)?$/i.test(script);
   add(c,path+' · '+script,behavior?'behavior':'function');
  }
  const children=read(()=>o.children,null)||read(()=>o.getChildren(),[]);
  for(const child of children)walk(child,path);
 }
 for(const o of read(()=>project.scene.rootSceneObjects,[]))walk(o,'');
 for(const e of out){
  if(e.ambiguous)e.label+=' (ambiguous)';
  else if(labels.get(e.label)>1)e.label+=' · '+e.key.slice(-7);
 }
 return out;
}

export function inspectLinks(doc,entries){
 const issues=[];
 for(const item of doc.items){
  const seen=new Set();
  const flag=msg=>issues.push((item.label||item.role||item.id).split('\n')[0]+' ['+item.id+'] • '+msg);
  if(item.links==null)continue;
  if(!Array.isArray(item.links)){flag('Invalid links');continue}
  for(const link of item.links){
   if(!link||typeof link.kind!=='string'){flag('Invalid link');continue}
   const {kind,event,target,method}=link;
   if(kind!=='listen'&&!events.includes(event)){flag('Choose an event');continue}
   if(typeof target!=='string'||!target.trim()||target.trim()!==target){flag('Choose a target or enter a name');continue}
   const signature=JSON.stringify([kind,kind==='listen'?'':event,target,kind==='trigger'||kind==='behavior'?'':method]);
   if(seen.has(signature)){flag('Remove the duplicate link');continue}
   seen.add(signature);
   if(kind==='listen'){
    if(!['show','hide','toggle','activate'].includes(method))flag('Choose a response');
    if(method==='activate'&&item.links.some(l=>l&&l.kind==='trigger'&&l.target===target&&l.event==='tap'))flag('Trigger loop on '+target);
    continue;
   }
   if(kind==='trigger')continue;
   const matches=entries.filter(e=>e.key===target);
   if(!matches.length){flag('Reconnect missing '+kind+' target');continue}
   const entry=matches[0];
   if(matches.length!==1||entry.ambiguous){flag('Ambiguous target. Rename duplicate objects and reconnect');continue}
   if(entry.kind!==kind){flag('Target type changed. Reconnect '+kind);continue}
   if(kind==='function'){
    if(typeof method!=='string'||!/^[A-Za-z_$][\w$]*$/.test(method)||(method in Object.prototype)||method.startsWith("__"))flag('Enter a public function name without parentheses');
   }else if(kind!=='behavior'&&!entry.methods.includes(method))flag('Choose a valid '+kind+' action');
  }
 }
 return issues;
}

export function suggestions(item,entries){
 const out=[],links=Array.isArray(item.links)?item.links:[];
 const source=(item.role||item.label||item.type||'').toLowerCase();
 const event=item.role==='fire'?'Shot':['joystick','slider','toggle'].includes(item.type)?'change':'tap';
 const candidates=entries.filter(e=>!e.ambiguous&&e.kind!=='function');
 const rank=e=>{
  const words=source.split(/[^a-z0-9]+/).filter(w=>w.length>=3);
  return (words.some(w=>e.label.toLowerCase().includes(w))?10:0)+({behavior:4,sound:3,object:1}[e.kind]||0);
 };
 function suggest(kind,target,method,label){
  if(out.length>=4||out.concat(links).some(l=>l&&l.target===target&&l.kind===kind&&l.event===event&&(l.method===method||['trigger','behavior'].includes(kind))))return;
  out.push({kind,event,target,method,label});
 }
 for(const e of candidates.sort((a,b)=>rank(b)-rank(a))){
  if(out.length>=4)break;
  if(e.kind==='behavior'){
   suggest('behavior',e.key,'trigger','Run '+e.label);
   for(const name of e.triggers||[])suggest('trigger',name,'','Send '+name);
  }else if(e.kind==='sound'&&event!=='change')suggest('sound',e.key,'play','Play '+e.label);
  else if(e.kind==='object'&&event!=='change'&&rank(e)>1)suggest('object',e.key,'toggle','Toggle '+e.label);
 }
 return out;
}

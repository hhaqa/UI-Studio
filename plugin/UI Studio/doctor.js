// Design coordinates in the preview's 360 by 640 logical canvas.
const L=12,R=348,T=24,B=616;
const clamp=(n,l,h)=>Math.min(h,Math.max(l,n));
const touch=o=>o.action!=='none'||['button','toggle','slider','joystick'].includes(o.type);
const shown=(doc,s)=>doc.items.filter(o=>o.screen===s&&!o.hidden);
function half(o){
 const a=o.rotation*Math.PI/180,c=Math.abs(Math.cos(a)),s=Math.abs(Math.sin(a));
 return [(c*o.w+s*o.h)/2,(c*o.h+s*o.w)/2];
}
function outside(o){
 const [w,h]=half(o);
 return o.x-w<L-.01||o.x+w>R+.01||o.y-h<T-.01||o.y+h>B+.01;
}
function collide(a,b,gap=0){
 const [w,h]=half(a),[u,v]=half(b);
 return Math.abs(a.x-b.x)<w+u+gap-.01&&Math.abs(a.y-b.y)<h+v+gap-.01;
}
function required(o){
 const lines=o.label.split('\n');
 return [Math.min(330,Math.max(...lines.map(s=>s.length))*6+12),Math.min(560,18*lines.length+6)];
}
export function inspect(doc){
 const errors=[],layers=new Set(doc.items.map(o=>o.id));
 const flag=(message,o,fixable=true)=>errors.push({message,id:o?o.id:'',fixable:!!(fixable&&!(o&&o.locked))});
 if(doc.items.length>40||doc.items.reduce((s,o)=>s+(o.png||'').length,0)>4000000)flag('Reduce layers or PNG size for performance',null,false);
 if(!doc.items.some(o=>!o.hidden&&o.screen===(doc.startScreen||0)))flag('Start screen is empty',null,false);
 const has=t=>doc.items.some(o=>o.type===t&&!o.hidden);
 const screens=doc.screens?doc.screens.length:2;
 const previous=[];
 for(const o of doc.items){
  if(o.hidden)continue;
  if(outside(o))flag('Outside safe area',o);
  if(touch(o)&&Math.min(o.w,o.h)<44)flag('Small touch target',o);
  const [w,h]=required(o);
  if(o.label&&(o.w<w-.01||o.h<h-.01))flag('Small text area',o);
  if(o.type==='button'&&o.action==='none'&&!o.role&&!o.links?.length)flag('Choose a tap action',o,false);
  if(['score','timer','health'].includes(o.action)&&!has(o.action))flag('Add a '+o.action+' layer',o,false);
  if(['toggle','show','hide'].includes(o.action)&&!layers.has(o.target))flag('Choose a target layer',o,false);
  if(o.action==='object'&&!o.target)flag('Choose a scene object',o,false);
  if(o.action==='goto'&&(!/^\d+$/.test(o.target)||+o.target>=screens))flag('Choose a screen',o,false);
  if(o.action==='screen'&&!shown(doc,1-o.screen).length)flag('Destination screen is empty',o,false);
  const hit=previous.find(p=>p.screen===o.screen&&collide(p,o));
  if(hit)flag('Overlaps '+(o.locked?o:hit).id,o.locked?hit:o);
  previous.push(o);
 }
 return errors;
}
function constrain(o){
 const [w,h]=half(o),k=Math.min(1,(R-L)/(2*w),(B-T)/(2*h));
 if(k<1){
  const [u,v]=half({...o,w:24,h:24});
  const scale=Math.min(1,(R-L-2*u)/(2*w-2*u),(B-T-2*v)/(2*h-2*v));
  o.w=24+(o.w-24)*scale;o.h=24+(o.h-24)*scale;
 }
 const [x,y]=half(o);
 o.x=clamp(o.x,L+x,R-x);o.y=clamp(o.y,T+y,B-y);
}
export function fit(doc,screen=0){
 for(const o of shown(doc,screen))if(!o.locked)constrain(o);
 return doc;
}
// Keep locked elements as obstacles and find the closest open edge intersection.
function place(o,placed){
 const [w,h]=half(o),xs=[o.x,180,L+w,R-w],ys=[o.y,T+h,B-h];
 for(const p of placed){
  const [x,y]=half(p);
  xs.push(p.x-x-w-8,p.x+x+w+8);
  ys.push(p.y-y-h-8,p.y+y+h+8);
 }
 let best=Infinity,point=null;
 for(const x of xs){
  if(x<L+w-.01||x>R-w+.01)continue;
  for(const y of ys){
   if(y<T+h-.01||y>B-h+.01)continue;
   const cost=(x-o.x)**2+(y-o.y)**2;
   if(cost>=best)continue;
   const test={x,y,w:o.w,h:o.h,rotation:o.rotation};
   if(placed.some(p=>collide(test,p,6)))continue;
   point={x,y};best=cost;
   if(cost===0)return;
  }
 }
 if(point)Object.assign(o,point);
}
function untangle(items){
 const fixed=items.filter(o=>o.locked);
 for(const o of items.filter(o=>!o.locked).sort((a,b)=>b.w*b.h-a.w*a.h)){
  if(fixed.some(p=>collide(p,o,5)))place(o,fixed);
  fixed.push(o);
 }
}
export function arrange(doc,screen=0){
 fit(doc,screen);
 const items=shown(doc,screen),free=items.filter(o=>!o.locked).sort((a,b)=>a.y-b.y||a.x-b.x);
 const rows=[];
 for(const o of free){
  const [w,h]=half(o);
  let row=rows[rows.length-1];
  if(!row||row.w+2*w+8>R-L||Math.abs(o.y-row.y)>42){
   row={w:0,h:0,y:o.y,items:[]};rows.push(row);
  }
  row.w+=2*w+(row.items.length?8:0);row.h=Math.max(row.h,h*2);row.items.push(o);
 }
 const total=rows.reduce((s,r)=>s+r.h,0);
 if(rows.length&&total+8*(rows.length-1)<=B-T){
  const gap=rows.length===1?0:Math.min(64,(B-T-total)/(rows.length-1));
  let y=(B+T-total-gap*(rows.length-1))/2;
  for(const row of rows){
   const space=row.items.length===1?0:Math.min(20,8+(R-L-row.w)/(row.items.length-1));
   let x=180-(row.w+(row.items.length-1)*(space-8))/2;
   for(const o of row.items.sort((a,b)=>a.x-b.x)){
    const w=half(o)[0];o.x=x+w;o.y=y+row.h/2;x+=2*w+space;
   }
   y+=row.h+gap;
  }
 }
 untangle(items);return doc;
}
export function fixAll(doc){
 for(const o of doc.items){
  if(o.locked||o.hidden)continue;
  const [w,h]=required(o),min=touch(o)?44:24;
  o.w=Math.max(o.w,min,w);o.h=Math.max(o.h,min,h);
  constrain(o);
 }
 for(const s of new Set(doc.items.map(o=>o.screen)))untangle(shown(doc,s));
 return doc;
}

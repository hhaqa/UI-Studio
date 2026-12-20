// Keep to SVG 1.1 primitives supported by the Lens Studio editor.
const round=n=>Math.round(n*100)/100;
const color=(input,fallback)=>/^#[a-f0-9]{6}$/i.test(input)?input:fallback;
function blend(a,b,t){
 return '#'+[1,3,5].map(i=>Math.round(parseInt(a.slice(i,i+2),16)*(1-t)+parseInt(b.slice(i,i+2),16)*t).toString(16).padStart(2,'0')).join('');
}
function escapeText(t){
 return String(t).replace(/[\u0000-\u001f]/g,' ').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
}
function rect(x,y,w,h,r,fill,stroke='none',sw=1,opacity=1){
 return '<rect x="'+round(x)+'" y="'+round(y)+'" width="'+round(Math.max(w,0))+'" height="'+round(Math.max(h,0))+'" rx="'+round(Math.min(w/2,h/2,Math.max(r,0)))+'" fill="'+fill+'" stroke="'+stroke+'" stroke-width="'+sw+'" opacity="'+opacity+'"/>';
}
function dot(x,y,r,fill,stroke='none',sw=1,opacity=1){
 return '<circle cx="'+round(x)+'" cy="'+round(y)+'" r="'+round(Math.max(0,r))+'" fill="'+fill+'" stroke="'+stroke+'" stroke-width="'+sw+'" opacity="'+opacity+'"/>';
}
function path(d,c,w=1,opacity=1,fill='none'){
 return '<path d="'+d+'" stroke="'+c+'" stroke-width="'+w+'" opacity="'+opacity+'" fill="'+fill+'" stroke-linejoin="round" stroke-linecap="round"/>';
}
function gradient(id,a,b){
 return '<linearGradient id="'+id+'" x1="0%" y1="0%" x2="0%" y2="100%"><stop offset="0%" stop-color="'+a+'"/><stop offset="100%" stop-color="'+b+'"/></linearGradient>';
}
export const themes=[
 {name:'Cyber Neon',bg:'#080e21',accent:'#66f8df',secondary:'#ae86ff',ink:'#f2f7ff',panel:'#192044'},
 {name:'Arcade Pop',bg:'#271347',accent:'#ffe068',secondary:'#ff78ae',ink:'#fff9eb',panel:'#57348e'},
 {name:'Minimal Glass',bg:'#172131',accent:'#eff9ff',secondary:'#8cdbff',ink:'#f6fcff',panel:'#344b63'},
 {name:'Military HUD',bg:'#101a15',accent:'#c3ed76',secondary:'#ffc36e',ink:'#f1f8e5',panel:'#2a382e'},
 {name:'Ocean',bg:'#06243b',accent:'#50ebff',secondary:'#82fbd5',ink:'#effcff',panel:'#11496a'},
 {name:'Royal Gold',bg:'#1c1321',accent:'#ffd685',secondary:'#f6a2a2',ink:'#fff6de',panel:'#452639'},
 {name:'Bubble Pop',bg:'#351451',accent:'#ff9ccd',secondary:'#89faff',ink:'#fff9fc',panel:'#702f91'},
 {name:'Frosted Glass',bg:'#0a1e36',accent:'#c7f3ff',secondary:'#989aff',ink:'#f5fbff',panel:'#37607f'},
 {name:'Tactical',bg:'#171b21',accent:'#ffc44f',secondary:'#e3ecf6',ink:'#fcfcff',panel:'#313940'},
 {name:'Pixel Retro',bg:'#19193c',accent:'#75ff99',secondary:'#ff7e80',ink:'#fdfce2',panel:'#47389f'},
 {name:'Luxury Gold',bg:'#151218',accent:'#f5d38b',secondary:'#d6975c',ink:'#fff5df',panel:'#342826'}
];
function label(x,y,s,px,max,fill){
 const lines=String(s||'').split('\n');
 const unit=t=>Array.from(t).reduce((n,ch)=>n+(/[MW@]/.test(ch)?.95:/[Iil1\s:]/.test(ch)?.38:.69),0);
 const size=Math.min(px,max/Math.max(1,...lines.map(unit)));
 return lines.map((t,i)=>'<text x="'+round(x)+'" y="'+round(y+size*(.35+(i-(lines.length-1)/2)*1.2))+'" fill="'+fill+'" text-anchor="middle" font-family="Arial" font-weight="bold" font-size="'+round(size)+'">'+escapeText(t)+'</text>').join('');
}
function plate(x,y,w,h,r,kind,fill,edge,weight,opacity){
 if(kind===9){
  const n=Math.min(4,h/6,w/6);
  return path('M'+(x+n)+' '+y+'h'+(w-2*n)+'v'+n+'h'+n+'v'+(h-2*n)+'h-'+n+'v'+n+'h-'+(w-2*n)+'v-'+n+'h-'+n+'v-'+(h-2*n)+'h'+n+'Z',edge,weight,opacity,fill);
 }
 if(kind===8){
  const n=Math.min(8,h/4,w/4);
  return path('M'+x+' '+y+'h'+(w-n)+'l'+n+' '+n+'v'+(h-n)+'H'+(x+n)+'l-'+n+' -'+n+'Z',edge,weight,opacity,fill);
 }
 if(kind!==0&&kind!==3)return rect(x,y,w,h,r,fill,edge,weight,opacity);
 const cut=Math.min(h*.21,w*.13,kind===3?6:14);
 return path('M'+(x+cut)+' '+y+'H'+(x+w)+'V'+(y+h-cut)+'L'+(x+w-cut)+' '+(y+h)+'H'+x+'V'+(y+cut)+'Z',edge,weight,opacity,fill);
}
function draw(e,t,id,live){
 const w=e.w,h=e.h,x=w/2,y=h/2,d=Math.min(w,h),kind=themes.findIndex(a=>a.name===t.name);
 const type=e.type,a=color(e.color,t.accent),b=t.secondary,ink=t.ink;
 const panel=t.panel,base=t.bg,btn=type==='button',stroke=blend(panel,a,.49);
 const r=Math.min(d*.45,[10,15,12,3,30,9,44,16,2,1,6][kind]||10);
 const v=Number(e.value)||0,tx=((e.icon||'')+' '+(e.label||'')).trim();
 const pct=Math.max(0,Math.min(1,v/100));
 const grad='url(#'+id+')';
 let s='';
 if(type==='image'&&e.png&&/^iVBORw0KGgo[A-Za-z0-9+/]*={0,2}$/.test(e.png)){
  return '<image width="'+w+'" height="'+h+'" x="0" y="0" preserveAspectRatio="none" xlink:href="data:image/png;base64,'+e.png+'"/>';
 }
 if(type==='image'&&['badge','target','reticle','bullet'].includes(e.role)){
  const cyan='#66f8df',red='#ff5264';
  if(e.role==='bullet')return dot(x,y,d*.47,cyan,'none',0,.2)+dot(x,y,d*.29,cyan)+dot(x,y,d*.16,'#ffffff');
  if(e.role==='reticle'){
   s=dot(x,y,d*.35,'none','#092735',3)+dot(x,y,d*.35,'none',cyan,1.6)+dot(x,y,2,cyan,'#082032');
   for(let k=0;k<4;k++)s+='<g transform="rotate('+k*90+' '+x+' '+y+')">'+path('M'+x+' '+(y-d*.22)+'v'+(-d*.24),cyan,2)+'</g>';
   return s;
  }
  return '<g transform="translate('+x+' '+y+') scale('+(d/48)+')">'+
   dot(0,0,22,'#641d3e',red,1,.6)+
   path('M-20 -5L-12 -15H12L20 -5V7L12 15H-12L-20 7Z','#ffa290',1,1,'#c43048')+
   path('M-22 -9L-8 -5H8L22 -9L17 7H-17Z','#ff8c73',1,1,'#221536')+
   path('M-16 -4L-9 -2L-7 2H-13ZM16 -4L9 -2L7 2H13Z','#ffc44f',1,1,'#ffe890')+
   dot(0,0,7,'#491637',red,2)+dot(0,0,4,red)+dot(0,-1,2,'#fff')+
   path('M-9 -12H9M-9 11H9','#ffc69f',1.3)+
   path('M-12 16L-9 20L-6 16M12 16L9 20L6 16','#ff8165',2,1,'#ffb844')+'</g>';
 }
 if(type==='text')return live?label(x,y,tx,.44*h,w*.94,color(e.color,ink)):'';
 if(type==='joystick'){
  const radius=d*.48;
  s=dot(x,y,radius,panel,a,1.4,.82)+dot(x,y,d*.35,base,stroke,1,.85);
  for(let i=0;i<4;i++)s+='<g transform="rotate('+i*90+' '+x+' '+y+')">'+path('M'+(x-d*.05)+' '+(y-d*.39)+'l'+(d*.05)+' '+(-d*.04)+'l'+(d*.05)+' '+(d*.04),a,2)+'</g>';
  if(live)s+=dot(x,y,d*.215,a,ink,1);
  return s;
 }
 const top=btn?blend(a,'#ffffff',.26):blend(panel,ink,.08);
 const bottom=btn?blend(a,base,.13):blend(panel,base,.33);
 s+='<defs>'+gradient(id,top,bottom)+'</defs>';
 if(btn&&(kind===1||kind===6))s+=rect(1,4,w-2,h-5,r,kind===6?blend(a,base,.45):b);
 s+=plate(1,1,w-2,h-(btn&&(kind===1||kind===6)?6:2),r,kind,grad,btn?blend(a,ink,.7):stroke,btn?1.6:1,kind===7&&!btn?.74:kind===2&&!btn?.8:1);
 if(kind===6){
  s+=rect(w*.15,3,w*.7,Math.min(6,h*.1),3,'#ffffff','none',0,.35);
  s+=dot(w*.115,h*.23,1.8,'#ffffff','none',0,.68);
 }
 if(kind===7)s+=rect(2,2,w-4,h-4,r-1,'none','#ffffff',1,.5)+rect(w*.22,1,w*.56,1.5,1,'#ffffff','none',0,.87);
 if(kind===8)s+=path('M3 9V3H14M'+(w-3)+' '+(h-9)+'v6h-11',btn?base:a,2);
 if(kind===9)s+=rect(5,h-5,w-10,3,0,base,'none',0,.44)+rect(5,2,w-10,2,0,'#ffffff','none',0,.35);
 if(kind===10){
  s+=rect(4,4,w-8,h-8,3,'none',btn?base:a,1,.65);
  for(const px of [x])for(const py of [4,h-4])s+=path('M'+(px-4)+' '+py+'l4 -2.5 4 2.5 -4 2.5Z','none',0,1,btn?base:a);
 }
 if(kind===5)s+=rect(4,4,w-8,h-8,r*.66,'none',btn?base:a,.8,.42);
 if(type==='score'||type==='timer'){
  const sec=Math.max(0,Math.ceil(v));
  const content=type==='timer'?[Math.floor(sec/60),sec%60].map(n=>String(n).padStart(2,'0')).join(':'):(v<0?'-':'')+String(Math.abs(v)).padStart(5,'0');
  s+=rect(5,h*.32,3,h*.36,1.5,type==='timer'?b:a);
  if(live)s+=label(x,y,(tx+'  '+content).trim(),h*.41,w*.82,ink);
 }else if(['health','progress','slider'].includes(type)){
  const len=w*.86,l=w*.07,cy=h*.71,hh=.19*h;
  s+=rect(l,cy-hh/2,len,hh,hh*.5,base);
  if(live){
   s+=label(x,h*.32,tx,.27*h,.88*w,ink);
   if(pct)s+=rect(l,cy-hh/2,len*pct,hh,hh*.5,a);
   if(type==='slider')s+=dot(l+len*pct,cy,hh*.85,ink,a,1);
  }
 }else if(type==='toggle'){
  const ht=Math.min(h*.5,.17*w);
  s+=rect(w*.64,y-ht/2,w*.28,ht,ht*.5,base,stroke);
  if(live)s+=dot(w*(v?.84:.72),y,ht*.39,v?a:ink)+label(.35*w,y,tx,h*.36,w*.56,ink);
 }else if(type==='inventory'){
  for(let i=0;i<3;i++)s+=rect(w*(.07+i*.30),h*.39,w*.26,h*.5,4,base,stroke,.9);
  if(live)s+=label(x,.21*h,tx,h*.22,w*.88,ink);
 }else if(type==='image'){
  s+=dot(x+.17*d,y-.15*d,.068*d,a)+path('M'+(x-d*.33)+' '+(y+d*.21)+'l'+(.23*d)+' '+(-d*.33)+'l'+(.14*d)+' '+(.19*d)+'l'+(.09*d)+' '+(-.07*d)+'l'+(.19*d)+' '+(.21*d)+'Z','none',0,1,a);
 }else if(type==='leaderboard'||type==='popup'){
  s+=rect(.37*w,7,.26*w,3,1.5,a);
  if(live)s+=label(x,y,tx,Math.min(.19*h,.66*h/Math.max(1,tx.split('\n').length)),w*.86,ink);
 }else if(live)s+=label(x,y,tx,h*.44,.88*w,btn?base:ink);
 return s;
}
function svg(w,h,s){
 return '<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="'+w+'" height="'+h+'" viewBox="0 0 '+w+' '+h+'">'+s+'</svg>';
}
export function widget(item,themeObject){
 return svg(item.w,item.h,draw(item,themeObject||themes[0],'surface',false));
}
export function canvas(design,opts={}){
 const w=opts.width||360,h=opts.height||640,t=themes[design.theme]||themes[0],factor=Math.min(w/360,h/640);
 const left=(w-360*factor)/2,top=(h-640*factor)/2;
 const mark='#62ceff',g=opts.guides||{};
 let s='<defs>'+gradient('sky',blend(t.bg,t.secondary,.11),t.bg)+'</defs>'+rect(0,0,w,h,0,'url(#sky)');
 s+='<g transform="translate('+left+' '+top+') scale('+factor+')">';
 if(!opts.preview){
  let grid='';
  for(let i=20;i<360;i+=20)grid+='M'+i+' 0V640';
  for(let j=20;j<640;j+=20)grid+='M0 '+j+'H360';
  s+=path(grid,t.ink,.55,.074)+rect(.5,.5,359,639,0,'none',t.ink,.8,.22);
  s+='<rect x="12" y="24" width="336" height="592" fill="none" stroke="'+t.ink+'" stroke-width=".8" stroke-dasharray="5,5" opacity=".29"/>';
 }
 let selection='',count=0;
 design.items.forEach((e,i)=>{
  if(e.hidden||(e.screen||0)!==(opts.screen||0))return;
  count++;
  const fx=e.fx||{},scale=Number.isFinite(fx.scale)?fx.scale:1;
  const opacity=Number.isFinite(fx.opacity)?Math.min(1,Math.max(0,fx.opacity)):1;
  const group='<g opacity="'+opacity+'" transform="translate('+(e.x+(fx.dx||0))+' '+(e.y+(fx.dy||0))+') scale('+scale+') rotate('+(e.rotation||0)+') translate('+(-e.w/2)+' '+(-e.h/2)+')">';
  s+=group;
  if(fx.glow>0){
   const a=color(e.color,t.accent);
   for(let r=10;r>0;r-=2)s+=rect(-r,-r,e.w+2*r,e.h+2*r,r+7,'none',a,3,(12-r)*.045*fx.glow);
  }
  s+=draw(e,t,'surface'+i,true)+'</g>';
  if(!opts.preview&&e.id===opts.selected){
   const c=e.locked?'#ffca73':mark;
   selection=group+rect(-1,-1,e.w+2,e.h+2,2,'none',c,1.4);
   if(!e.locked)selection+=rect(e.w-5,e.h-5,10,10,2,'#ffffff',mark,2);
   selection+='</g>';
  }
 });
 if(!count&&!opts.preview)s+=label(180,308,'Empty screen',17,272,t.ink)+label(180,339,'Add an element to begin',12,272,t.accent);
 if(!opts.preview){
  if(g.x)s+=path('M180 0V640','#fba5f0',1.2);
  if(g.y)s+=path('M0 320H360','#fba5f0',1.2);
 }
 return svg(w,h,s+selection+'</g>');
}

// UI Studio. Geometry and history use the same logical canvas at all display sizes.
const W=360,H=640;
const clamp=(x,lo,hi)=>Math.max(lo,Math.min(x,hi));
const finite=(v,otherwise)=>Number.isFinite(v)?v:otherwise;

// Label, width, height, starting value and optional action.
const defaults={
 button:['JUMP',104,52,10,'score'], text:['NEW LABEL',200,38,0],
 score:['SCORE',144,44,0], timer:['TIME',136,44,60],
 health:['HEALTH',160,46,85], progress:['ENERGY',160,46,60],
 joystick:['',104,104,0], toggle:['MUSIC',128,44,1], slider:['VOLUME',200,48,70],
 inventory:['ITEMS',136,66,0], popup:['READY?\nTap to begin',260,144,0,'screen'],
 leaderboard:['TOP THREE\n01   NOVA     920\n02   LUNA     780\n03   JET       640',260,174,0],
 image:['',76,76,0]
};
export const types=Object.keys(defaults);
export const actions=['none','score','timer','screen','toggle','reset','pulse','sound','object','start','pause','resume','restart','health','show','hide','effect','goto'];
export const templates=['Racing','Arcade','Adventure','Menu','Ocean','Arena','Blank','Shooter','Puzzle','Horror','Quiz','Platformer','Luxury','Lens'];

function extent(o){
 const angle=o.rotation*Math.PI/180;
 const c=Math.abs(Math.cos(angle)),s=Math.abs(Math.sin(angle));
 return {x:(o.w*c+o.h*s)/2,y:(o.h*c+o.w*s)/2};
}
export function clampItem(o){
 o.rotation=finite(o.rotation,0)%360;
 o.w=clamp(finite(o.w,100),24,W);
 o.h=clamp(finite(o.h,44),24,H);
 let b=extent(o);
 if(b.x>W/2||b.y>H/2){
  // Contract toward the minimum size so a very narrow layer stays draggable.
  const min=extent({w:24,h:24,rotation:o.rotation});
  const ratio=Math.min(1,(W/2-min.x)/(b.x-min.x),(H/2-min.y)/(b.y-min.y));
  o.w=24+ratio*(o.w-24);o.h=24+ratio*(o.h-24);
  b=extent(o);
 }
 const dx=Math.min(W/2,b.x),dy=Math.min(H/2,b.y);
 o.x=clamp(finite(o.x,W/2),dx,W-dx);
 o.y=clamp(finite(o.y,H/2),dy,H-dy);
 return o;
}
export function hitTest(design,x,y,screen=0){
 for(let i=design.items.length-1;i>=0;i--){
  const o=design.items[i];
  if(o.screen!==screen||o.hidden||o.locked)continue;
  const r=o.rotation*Math.PI/180,c=Math.cos(r),s=Math.sin(r),dx=x-o.x,dy=y-o.y;
  if(Math.abs(dx*c+dy*s)<=o.w/2&&Math.abs(dy*c-dx*s)<=o.h/2)return o;
 }
 return null;
}
export function snapItem(o,design,tolerance=4){
 clampItem(o);
 const b=extent(o),guides={x:false,y:false};
 for(const axis of ['x','y']){
  const mid=(axis==='x'?W:H)/2;
  if(Math.abs(o[axis]-mid)<=tolerance){o[axis]=mid;guides[axis]=true;continue}
  let shift=0,best=tolerance+1e-6;
  if(design)for(const p of design.items){
   if(p.id===o.id||p.screen!==o.screen||p.hidden)continue;
   const pb=extent(p);
   for(const edge of [0,1,-1]){
    const d=p[axis]-o[axis]+edge*(pb[axis]-b[axis]);
    if(Math.abs(d)<best){shift=d;best=Math.abs(d)}
   }
  }
  o[axis]+=shift;
 }
 clampItem(o);
 return guides;
}
export function add(design,type,screen=0){
 if(!types.includes(type))throw Error('Unknown element type');
 const [label,w,h,value,action='none']=defaults[type];
 const used=new Set();
 for(const p of design.items){used.add(p.id);if(p.target)used.add(p.target)}
 let n=design.items.length+1;
 while(used.has('c'+n))n++;
 const item={id:'c'+n,type,label,x:W/2,y:H/2,w,h,rotation:0,action,target:'',value,screen,hidden:false,locked:false,color:'',animation:'none',trigger:'tap',icon:''};
 // Prefer open space, then cascade in a crowded layout.
 let best=Infinity;
 const others=design.items.filter(p=>p.screen===screen&&!p.hidden);
 for(let row=0;row<25;row++){
  const offset=(row%2?1:-1)*Math.ceil(row/2)*28, y=H/2+offset;
  if(y-h/2<8||y+h/2>H-8)continue;
  let area=0;
  for(const p of others){
   const b=extent(p);
   area+=Math.max(0,Math.min(item.x+w/2+6,p.x+b.x)-Math.max(item.x-w/2-6,p.x-b.x))*
         Math.max(0,Math.min(y+h/2+6,p.y+b.y)-Math.max(y-h/2-6,p.y-b.y));
  }
  if(area<best){best=area;item.y=y}
  if(!area)break;
 }
 design.items.push(item);
 return item;
}

export function template(index=0){
 if(!Number.isInteger(index)||index<0||index>=templates.length)index=0;
 const d={version:1,flow:false,screens:['Screen 1','Screen 2'],startScreen:0,theme:[0,1,3,2,4,5,0,8,6,0,4,9,10,7][index],items:[],name:templates[index]};
 let screen=0;
 function place(type,label,x,y,w,h,action,value){
  const o=add(d,type,screen);
  Object.assign(o,{x,y});
  if(label!==null)o.label=label;
  if(w)o.w=w;
  if(h)o.h=h;
  if(action)o.action=action;
  if(value!==undefined)o.value=value;
  return clampItem(o);
 }
 const title=(label,y,size=46)=>place('text',label,180,y,316,size);
 const btn=(label,x,y,w,action,value=0)=>place('button',label,x,y,w,52,action,value);
 const pair=(seconds)=>{place('score','SCORE',92,58,152,44,'none',0);place('timer','TIME',268,58,152,44,'none',seconds)};
 const settings=(label)=>{
  screen=1;
  title(label,106);
  place('toggle','MUSIC',99,203,138);
  place('toggle','SFX',261,203,138);
  place('slider','VOLUME',180,283,300);
  btn('RETURN',180,458,254,'screen');
  btn('RESTART',180,530,254,'reset');
 };
 switch(index){
  case 0:
   pair(90);
   title('NIGHT SHIFT',127,54);
   place('progress','NITRO',180,196,264);
   place('joystick','',76,520,112,112);
   btn('START',261,485,158,'timer');
   btn('BOOST +10',261,552,158,'score',10);
   btn('PIT STOP',180,398,154,'screen');
   settings('PIT STOP');
   break;
  case 1:
   pair(30);
   title('STAR BURST',159,60);
   place('progress','COMBO',180,225,236);
   btn('TAP +1',180,343,246,'score',1);
   btn('START',99,503,144,'timer');
   btn('RANKS',261,503,144,'screen');
   screen=1;
   place('leaderboard',null,180,256,278,198);
   btn('BACK',180,452,168,'screen');
   btn('REPLAY',180,523,168,'reset');
   break;
  case 2:{
   place('health','HEALTH',94,64,156);
   place('progress','STAMINA',266,64,156);
   title('OUTPOST 07',135);
   const bag=place('inventory','SUPPLIES',260,394,162);
   place('joystick','',76,524);
   btn('GEAR',261,486,156,'toggle').target=bag.id;
   btn('SYSTEM',261,554,156,'screen');
   settings('SYSTEM');
   break;
  }
  case 3:
   title('ORBIT',165,72);
   title('A NEW FRONTIER',228,30);
   btn('PLAY',180,378,242,'screen');
   place('toggle','MUSIC',180,456,168);
   screen=1;
   pair(45);
   place('popup','GET READY\nStart the clock',180,246,264,118,'timer');
   btn('COLLECT +5',180,434,222,'score',5);
   btn('HOME',180,527,172,'reset');
   break;
  case 4:
   pair(60);
   place('progress','OXYGEN',180,126,302);
   title('DEEP DIVE',215);
   place('joystick','',76,532);
   btn('DIVE',260,495,152,'timer');
   btn('PEARL +5',260,559,152,'score',5);
   btn('SURFACE',180,405,156,'screen');
   settings('SURFACE');
   break;
  case 5:
   title('GOLDEN ARENA',90,56);
   place('score','GOLD',180,168,196);
   place('health','ARMOR',180,234,268);
   btn('STRIKE +25',180,448,244,'score',25);
   btn('RANKS',180,518,182,'screen');
   screen=1;
   place('leaderboard',null,180,238,288,210);
   btn('BACK',180,428,184,'screen');
   btn('RESET',180,502,184,'reset');
   break;
  case 7:{
   d.shooter=true;
   const game=(role,type,label,x,y,w,h,value=0,color='')=>Object.assign(place(type,label,x,y,w,h,'none',value),{role,color});
   game('score','score','SCORE',92,49,152,44);
   place('timer','TIME',268,49,152,44,'none',45);
   game('health','health','SHIELD',120,100,208,44,100,'#66f8df');
   place('button','PAUSE',291,100,106,44,'screen');
   game('target','image','',74,173,48,48);
   game('target','image','',260,243,48,48);
   game('target','image','',126,313,48,48);
   game('reticle','image','',180,243,36,36);
   for(let i=0;i<3;i++)game('bullet','image','',146+i*34,381,24,24);
   game('hint','text','TAP TO AIM    /    HOLD FIRE',180,437,326,30,0,'#66f8df');
   game('aim','joystick','',83,532,124,124,0,'#66f8df');
   game('ammo','text','AMMO   6 / 6',257,475,172,28,6);
   const fire=game('fire','button','FIRE',257,524,172,58);
   fire.links=[{event:'Shot',kind:'trigger',target:'Weapon.Shot',method:''}];
   game('reload','button','RELOAD',257,586,172,48,0,'#66f8df');
   screen=1;
   title('PAUSED',188);
   btn('RESUME',180,304,240,'screen');
   btn('RESTART',180,376,240,'reset');
   break;
  }
  case 8:
   pair(120);
   title('COLOR LINK',136,56);
   place('progress','LEVEL 03',180,206,236);
   btn('MATCH +3',180,354,234,'score',3);
   btn('PLAY',100,499,140,'timer');
   btn('HINTS',260,499,140,'screen');
   screen=1;
   place('popup','TIP 01\nMatch the colors',180,264,278,144,'screen');
   btn('BACK',180,436,194,'screen');
   break;
  case 9:{
   pair(45);
   title('AFTER DARK',144,54);
   place('health','COURAGE',180,207,268,46,'none',40);
   const torch=title('LIGHT ON',302,48);
   btn('TORCH',180,379,172,'toggle').target=torch.id;
   btn('RUN',96,501,138,'timer');
   btn('HIDE',264,501,138,'screen');
   screen=1;
   title('STAY QUIET',228,64);
   btn('RETURN',180,398,204,'screen');
   break;
  }
  case 10:
   pair(30);
   title('QUICK QUIZ',126,44);
   title('2 + 3 = ?',217,76);
   btn('4',96,335,146,'pulse');
   btn('5',264,335,146,'score',10);
   btn('6',96,401,146,'pulse');
   btn('8',264,401,146,'pulse');
   btn('BEGIN',96,536,146,'timer');
   btn('RULES',264,536,146,'screen');
   screen=1;
   place('popup','QUICK QUIZ\nPick the right sum',180,264,278,144,'screen');
   btn('BACK',180,438,176,'screen');
   break;
  case 11:
   pair(60);
   title('SKY STEPS',126,44);
   place('health','LIVES',180,185,246);
   btn('GO',96,412,148,'timer');
   btn('OPTIONS',264,412,148,'screen');
   place('joystick','',84,525,110,110);
   btn('JUMP +1',264,525,148,'score',1);
   settings('OPTIONS');
   break;
  case 12:
   title('GOLD CLUB',128,62);
   place('score','GEMS',180,198,206);
   place('inventory','COLLECTION',180,285,234,76);
   btn('CLAIM +50',180,425,240,'score',50);
   btn('VAULT',180,496,190,'screen');
   screen=1;
   title('YOUR VAULT',134,56);
   place('inventory','REWARDS',180,292,236,106);
   btn('CLOSE',180,483,192,'screen');
   break;
  case 13:
   title('STUDIO LIGHT',84,54);
   place('slider','INTENSITY',180,407,292,54);
   place('toggle','GLOW',96,483,148);
   place('toggle','GRAIN',264,483,148);
   btn('RESET',96,557,148,'reset');
   btn('ADJUST',264,557,148,'screen');
   settings('LIGHTING');
   break;
 }
 for(const o of d.items){
  if(o.type==='button')o.animation='pop';
  if(o.type==='score'){o.trigger='change';o.animation='pulse'}
 }
 return d;
}

export function history(limit=60){
 const past=[],future=[];
 function transfer(from,to,d){
  const current=JSON.stringify(d);
  while(from.length&&from[from.length-1]===current)from.pop();
  if(!from.length)return d;
  to.push(current);return JSON.parse(from.pop());
 }
 return {
  push(d){
   const snapshot=JSON.stringify(d);
   if(past[past.length-1]!==snapshot)past.push(snapshot);
   if(past.length>limit)past.shift();
   future.length=0;
  },
  undo:d=>transfer(past,future,d),redo:d=>transfer(future,past,d),
  canUndo:()=>past.length>0,canRedo:()=>future.length>0
 };
}

// Generate a fresh five-screen design. Leave the original object untouched for Undo.
export function makeFlow(doc){
 const d=JSON.parse(JSON.stringify(doc));
 if(d.flow)return d;
 const base=d.name==='Menu'&&d.items.some(i=>i.screen===1&&i.type==='score')?1:0;
 d.items=d.items.filter(o=>o.screen===base);
 d.flow=true;d.startScreen=2;
 d.screens=['Gameplay','Pause','Main Menu','Countdown','Game Over'];
 const name=d.shooter?'PULSE RANGE':d.items.find(o=>o.type==='text'&&!o.hidden)?.label||((d.name==='Blank'?'MY GAME':d.name)||'MY GAME').toUpperCase();
 let pause=false;
 for(const o of d.items){
  o.screen=0;
  if(o.action==='screen'||o.action==='reset'||o.action==='goto'){
   o.action=o.action==='reset'?'restart':'pause';
   if(o.action==='pause'){o.label='PAUSE';pause=!o.hidden||pause}
  }
  if(o.action==='timer'){
   o.action='score';o.label='TAP +1';o.value=1;
  }
 }
 function ensure(type){
  const o=d.items.find(i=>i.type===type&&!i.hidden);
  if(o)return o;
  return add(d,type,0);
 }
 const time=ensure('timer');if(time.value<1)time.value=60;
 ensure('score');
 if(!d.shooter&&!d.items.some(o=>!o.hidden&&o.action==='score')){
  const tap=add(d,'button',0);tap.label='TAP +10';
 }
 if(!pause){
  const b=add(d,'button',0);b.action='pause';b.label='PAUSE';
 }
 function put(screen,type,label,y,w,h,action='none',target=''){
  const i=add(d,type,screen);
  Object.assign(i,{label,x:180,y,w,h,action,target,animation:type==='button'?'pop':'slide',trigger:type==='button'?'tap':'appear'});
  return i;
 }
 put(1,'text','PAUSED',188,292,64);
 put(1,'button','RESUME',304,240,56,'resume');
 put(1,'button','RESTART',376,240,56,'restart');
 put(1,'button','MAIN MENU',448,240,56,'goto','2');
 put(2,'text',String(name).split('\n')[0].slice(0,23),222,320,80);
 if(d.shooter){
  put(2,'image','',143,64,64).role='badge';
  put(2,'text','Tap a drone to aim. Hold FIRE to shoot.',294,316,36).color='#66f8df';
  put(2,'text','Reload after six shots. Protect your shield.',330,314,32);
 }
 put(2,'button','START GAME',392,236,58,'start');
 const countdown=put(3,'text','3',320,232,152);
 countdown.animation='pop';countdown.trigger='change';
 put(4,'text','GAME OVER',179,300,64);
 put(4,'score','SCORE',266,202,56);
 put(4,'button','RESTART',389,242,56,'restart');
 put(4,'button','MAIN MENU',461,242,56,'goto','2');
 return d;
}

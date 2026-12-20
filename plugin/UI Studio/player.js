// Local sandbox. All changes live on the preview copy.
import {makeGame} from './game.js';
import {hitTest} from './model.js';
const clone=o=>JSON.parse(JSON.stringify(o));
const bound=(v,l,h)=>Math.min(h,Math.max(l,v));
export function motion(kind,t){
 const p=Math.min(1,Math.max(0,t)),k=Math.sin(p*Math.PI);
 const f={scale:1,dx:0,dy:0,opacity:1,glow:0};
 switch(kind){
 case 'pop':f.scale=1+.22*k;break;
 case 'bounce':f.dy=-23*Math.abs(Math.sin(p*2*Math.PI))*(1-p);break;
 case 'slide':f.dx=-36*(1-p)**3;break;
 case 'fade':f.opacity=.1+.9*p;break;
 case 'shake':f.dx=9*Math.sin(8*p*Math.PI)*(1-p);break;
 case 'glow':f.glow=k;break;
 case 'elastic':f.scale=1-.32*Math.cos(p*Math.PI*4)*(1-p)**2;break;
 case 'pulse':f.scale=1+.09*k;break;
 }
 return f;
}
export function player(source,initial){
 const p={screen:initial,doc:clone(source),running:false,time:0,count:0,now:0,message:''};
 const effects=new Map();
 let game,held,finished=false;
 function initGame(){
  finished=false;
  if(source.shooter)game=makeGame(p.doc,(name,value)=>{
   p.message=name+'  '+value;
   if(name==='Dead')endGame();
  });
 }
 function endGame(){
  finished=true;goto(source.flow?4:1);
  if(!source.flow){
   const button=active().find(o=>o.action==='screen');
   if(button)button.hidden=true;
   const title=active().find(o=>o.type==='text');
   if(title)title.label='GAME OVER';
  }
 }
 initGame();
 function animate(o,kind){if(kind&&kind!=='none')effects.set(o,{kind,time:p.now})}
 function event(o,name){if(o.trigger===name)animate(o,o.animation)}
 function set(o,v){if(o.value!==v){o.value=v;event(o,'change')}}
 function active(){return p.doc.items.filter(o=>o.screen===p.screen&&!o.hidden)}
 function goto(n){
  effects.forEach((_,o)=>delete o.fx);effects.clear();
  if(game){game.cancel();held=null;}
  p.screen=n;if(p.doc.flow||game)p.running=n===0;p.count=n===3?3:0;p.time=0;
  active().forEach(o=>{if(n===3&&(o.label==='3'||o.label.includes('{countdown}')))o.label='3';event(o,'appear')});
 }
 function restart(n){p.doc=clone(source);p.running=false;initGame();goto(n)}
 function hit(pt){
  return hitTest({items:p.doc.items.filter(i=>i.action!=='none'||i.trigger==='tap'||['slider','toggle','button','joystick'].includes(i.type)).map(i=>({...i,locked:false}))},...pt,p.screen);
 }
 p.move=pt=>{
  if(!game||!held||!pt)return;
  if(held.role==='aim')game.aim((pt[0]-held.x)*2/held.w,(pt[1]-held.y)*2/held.h);
  if(held.role==='point')game.point(...pt);
  if(held.role==='fire'&&hit(pt)?.id!==held.id)p.up();
 };
 p.up=()=>{if(game&&held)game.release(held.role);held=null};
 p.tap=pt=>{p.down(pt);p.up(pt)};
 p.down=pt=>{
  p.up();
  if(game&&p.screen===0&&!finished){
   const control=hit(pt);
   if(control&&['fire','reload','aim'].includes(control.role)){
    held=control;
    event(p.doc.items.find(i=>i.id===control.id),'tap');
    game.press(control.role);p.move(pt);return;
   }
   if(pt[1]>=130&&pt[1]<=415&&(!control||control.action==='none')){
    held={role:'point'};p.message='Aim set. Hold FIRE.';p.move(pt);return;
   }
  }
  const h=hit(pt);if(!h)return;
  const all=p.doc.items,o=all.find(i=>i.id===h.id),target=all.find(i=>i.id===o.target);
  p.message=o.label.split('\n')[0]||o.type;
  if(o.type==='toggle')set(o,+!o.value);
  if(o.type==='slider')set(o,bound(Math.round(100*((pt[0]-o.x)/(.86*o.w)+.5)),0,100));
  if(o.type==='joystick')p.message='Test joystick input in Lens Studio Preview';
  event(o,'tap');
  switch(o.action){
   case 'score':all.filter(i=>i.type==='score').forEach(i=>set(i,i.value+o.value));break;
   case 'timer':all.filter(i=>i.type==='timer'&&i.value<=0).forEach(i=>set(i,source.items.find(v=>v.id===i.id).value));p.running=true;break;
   case 'start':case 'restart':restart(source.flow?3:0);if(!source.flow)p.running=true;break;
   case 'pause':goto(1);break;
   case 'resume':goto(0);break;
   case 'reset':restart(source.startScreen||0);break;
   case 'screen':goto(p.screen===0?1:0);break;
   case 'goto':goto(Number(o.target)||0);break;
   case 'health':all.filter(i=>i.type==='health'&&(!target||i===target)).forEach(i=>{set(i,bound(i.value+o.value,0,100));if(!i.value&&source.flow)goto(4)});break;
   case 'show':case 'hide':case 'toggle':if(target)target.hidden=o.action==='toggle'?!target.hidden:o.action==='hide';break;
   case 'effect':case 'pulse':animate(target||o,o.action==='effect'&&target&&target.animation&&target.animation!=='none'?target.animation:'pulse');break;
   case 'sound':case 'object':p.message='Test this scene action in Lens Studio Preview';break;
  }
 };
 p.tick=dt=>{
  p.now+=dt;
  let dirty=effects.size>0;
  effects.forEach(({kind,time},o)=>{const t=(p.now-time)/.62;if(t>=1){delete o.fx;effects.delete(o)}else o.fx=motion(kind,t)});
  if(!p.running&&!p.count)return dirty;
  if(game&&p.running&&p.screen===0){game.tick(dt);dirty=true;if(finished)return true}
  p.time+=dt;
  if(p.time<1)return dirty;
  p.time-=1;
  if(p.count){
   p.count--;if(!p.count)goto(0);
   else active().forEach(o=>{if(o.label===String(p.count+1)){o.label=String(p.count);event(o,'change')}});
  }else{
   let ended=false;
   active().filter(o=>o.type==='timer').forEach(o=>{if(o.value>0){set(o,o.value-1);if(o.value<=0)ended=true}});
   if(ended&&(source.flow||game))endGame();
  }
  return true;
 };
 goto(initial);return p;
}

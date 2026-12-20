// Fixed-step range simulation shared by the editor and the exported Lens.
// The caller owns pause, countdown and the match timer.
export function makeGame(doc, signal) {
 var lanes=[], bolts=[], ui={}, step=1/120, debt, ammo, shield, score, ax, ay, retry, loading, held, dead, notice;
 doc.items.forEach(function(i){
  if(i.screen!==0||!i.role)return;
  if(i.role==='target')lanes.push({sprite:i,x:i.x,y:i.y});
  else if(i.role==='bullet')bolts.push({sprite:i});
  else ui[i.role]=i;
 });
 var cursor=ui.reticle||{}, originX=cursor.x||180,originY=cursor.y||243;
 var tip='TAP TO AIM    /    HOLD FIRE';
 function emit(name,value){if(signal)signal(name,value);}
 function say(s){notice=.8;if(ui.hint)ui.hint.label=s;}
 function hud(){
  if(ui.ammo){ui.ammo.value=ammo;ui.ammo.label='AMMO   '+ammo+' / 6';}
  if(ui.reload)ui.reload.label=loading>0?'LOADING...':'RELOAD';
  if(ui.health)ui.health.value=shield;
  doc.items.forEach(function(i){if(i.type==='score')i.value=score;});
 }
 function cancel(){ax=ay=0;held=false;}
 function reset(){
  cancel();dead=false;debt=retry=notice=loading=score=0;ammo=6;shield=100;
  cursor.x=originX;cursor.y=originY;
  lanes.forEach(function(l,i){
   l.sprite.x=l.x;l.sprite.y=l.y;l.sprite.hidden=false;l.wait=0;
   l.v=(i%2?-1:1)*(45+7*i);l.attack=6+2*i;
  });
  bolts.forEach(function(b){b.sprite.hidden=true;});
  if(ui.hint)ui.hint.label=tip;
  hud();
 }
 function point(x,y){
  if(!isFinite(x)||!isFinite(y))return;
  cursor.x=Math.max(28,Math.min(332,x));cursor.y=Math.max(145,Math.min(395,y));
 }
 function aim(x,y){
  var scale=Math.max(1,Math.sqrt(x*x+y*y));
  ax=x/scale;ay=y/scale;
 }
 function fire(){
  if(dead||retry>0||loading>0)return;
  if(!ammo){held=false;say('EMPTY   /   TAP RELOAD');emit('Empty',0);return;}
  for(var i=0;i<bolts.length;i++){
   var b=bolts[i],s=b.sprite;
   if(!s.hidden)continue;
   s.hidden=false;s.x=180;s.y=409;
   var x=cursor.x-s.x,y=cursor.y-s.y;
   b.left=Math.sqrt(x*x+y*y);b.dx=x/b.left;b.dy=y/b.left;
   ammo--;retry=.19;hud();
   if(!ammo){held=false;say('EMPTY   /   TAP RELOAD');}
   emit('Shot',ammo);
   if(!ammo)emit('Empty',0);
   return;
  }
 }
 function press(role){
  if(dead)return;
  if(role==='fire'&&!held&&!loading){held=true;fire();}
  if(role==='reload'&&ammo<6&&!loading){
   held=false;loading=1.1;hud();say('RELOADING');emit('Reload',loading);
  }
 }
 function release(role){if(role==='fire')held=false;if(role==='aim')aim(0,0);}
 function advance(){
  if(notice>0&&(notice-=step)<=0&&ui.hint)ui.hint.label=ammo?tip:'EMPTY   /   TAP RELOAD';
  if(ax||ay)point(cursor.x+ax*step*225,cursor.y+ay*step*225);
  if(loading>0&&(loading-=step)<=1e-8){loading=0;ammo=6;hud();say('READY');emit('Loaded',ammo);}
  retry=Math.max(0,retry-step);
  if(held)fire();
  var j,l,t;
  for(j=0;j<lanes.length;j++){
   l=lanes[j];t=l.sprite;
   if(l.wait>0){
    l.wait-=step;if(l.wait>0)continue;
    t.hidden=false;t.x=t.x<180?314:46;l.v=t.x<180?Math.abs(l.v):-Math.abs(l.v);
   }
   t.x+=step*l.v;
   if(t.x<42||t.x>318){t.x=Math.max(42,Math.min(t.x,318));l.v=-l.v;}
   l.attack-=step;
   if(l.attack<=0){
    l.attack=7.5;shield=Math.max(0,shield-10);hud();say('SHIELD   -10');emit('Damage',shield);
    if(!shield){dead=true;cancel();emit('Dead',0);return;}
   }
  }
  for(var i=0;i<bolts.length;i++){
   var b=bolts[i],s=b.sprite;
   if(s.hidden)continue;
   var distance=Math.min(step*1080,b.left);
   b.left-=distance;s.x+=distance*b.dx;s.y+=distance*b.dy;
   for(j=0;j<lanes.length;j++){
    l=lanes[j];t=l.sprite;
    if(t.hidden)continue;
    var x=s.x-t.x,y=s.y-t.y,r=.46*Math.min(t.w,t.h)+4;
    if(x*x+y*y>r*r)continue;
    s.hidden=t.hidden=true;l.wait=.85;l.attack=7.5;
    score+=10;hud();say('DIRECT HIT   +10');emit('Hit',score);break;
   }
   if(b.left<=0)s.hidden=true;
  }
 }
 function tick(dt){
  if(!isFinite(dt)||dt<=0||dead)return;
  debt+=Math.min(1,dt);
  while(debt+1e-10>=step&&!dead){debt-=step;advance();}
 }
 reset();
 return {press:press,release:release,point:point,aim:aim,cancel:cancel,reset:reset,tick:tick};
}

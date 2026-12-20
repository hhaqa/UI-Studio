import {template,makeFlow,templates} from '../plugin/UI Studio/model.js';
import {player,motion} from '../plugin/UI Studio/player.js';
import assert from 'node:assert/strict';
for(const [index,name] of templates.entries()){
 const design=makeFlow(template(index)),start=JSON.stringify(design);
 const p=player(design,design.startScreen);
 function press(action){
  const it=p.doc.items.find(o=>o.screen===p.screen&&o.action===action&&!o.hidden);
  assert(it,name+' missing '+action);p.tap([it.x,it.y]);
 }
 assert.equal(p.screen,2);press('start');assert.equal(p.screen,3);
 p.tick(1);p.tick(1);p.tick(1);assert.equal(p.screen,0);
 if(design.shooter){
  const fire=p.doc.items.find(o=>o.role==='fire');
  p.tap([fire.x,fire.y]);
  assert.equal(p.doc.items.find(o=>o.role==='ammo').value,5);
 }else press('score');
 press('pause');assert.equal(p.screen,1);
 const time=p.doc.items.find(o=>o.type==='timer');const t=time.value;
 p.tick(1);assert.equal(time.value,t);press('resume');assert.equal(p.screen,0);
 time.value=1;p.tick(1);assert.equal(p.screen,4);press('restart');assert.equal(p.screen,3);
 assert.equal(JSON.stringify(design),start)
}
for(const k of ['pop','fade','bounce','slide','pulse','glow','shake','elastic'])assert(Object.values(motion(k,.3)).every(Number.isFinite));
console.log('All 14 preview routes passed with pause, score, game over and restart.')

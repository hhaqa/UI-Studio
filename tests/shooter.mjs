import assert from 'node:assert/strict';
import {template,makeFlow} from '../plugin/UI Studio/model.js';
import {player} from '../plugin/UI Studio/player.js';
import {makeGame} from '../plugin/UI Studio/game.js';

function range(fps) {
 const doc=makeFlow(template(7)),events=[];
 const item=role=>doc.items.find(o=>o.role===role);
 const game=makeGame(doc,(event,n)=>events.push([event,n]));
 const advance=t=>{for(let i=0;i<Math.round(fps*t);i++)game.tick(1/fps)};
 const count=k=>events.filter(e=>e[0]===k).length;
 const fire=()=>{game.press('fire');game.release('fire')};
 assert.equal(doc.items.some(i=>i.action==='score'),false);
 assert.equal(item('fire').links[0].target,'Weapon.Shot');
 game.point(126,313); fire();
 assert.equal(item('ammo').value,5);
 assert.equal(item('score').value,0);
 advance(.5);assert.equal(item('score').value,10);
 assert.equal(count('Hit'),1);assert.equal(doc.items.filter(i=>i.role==="target"&&i.hidden).length,1);
 game.point(46,390);game.press('fire');advance(1.5);
 assert.equal(count('Shot'),6);assert.equal(count('Hit'),1);
 assert.equal(doc.items.filter(i=>i.role==="target"&&i.hidden).length,0);
 assert.equal(count('Empty'),1);assert.equal(item('ammo').value,0);
 game.release('fire');game.press('reload');game.press('reload');fire();
 advance(.5);assert.equal(count('Shot'),6);assert.equal(count('Reload'),1);
 advance(1);assert.equal(item('ammo').value,6);assert.equal(count('Loaded'),1);
 game.aim(1,0);game.press('fire');advance(.5);game.cancel();
 assert.equal(count('Shot'),9);
 const x=item('reticle').x;
 assert(x>150);
 advance(1);assert.equal(item('reticle').x,x);assert.equal(count('Shot'),9);
 advance(40);assert.equal(item('health').value,0);assert.equal(count('Dead'),1);
 fire();assert.equal(count('Shot'),9);
 game.reset();assert.equal(item('health').value,100);assert.equal(item('ammo').value,6);assert.equal(item('score').value,0);
 assert.equal(item('target').x,74);
 return events;
}
for (const fps of [15,20,30,60,90,120])assert.deepEqual(range(fps),range(60));
for(const flow of [true,false]){
 const d=flow?makeFlow(template(7)):template(7),source=JSON.stringify(d);
 const p=player(d,d.startScreen);
 const item=k=>p.doc.items.find(o=>o.screen===p.screen&&(o.action===k||o.role===k));
 const pos=k=>[item(k).x,item(k).y];
 const tap=k=>p.tap(pos(k));
 if(flow){tap('start');for(let i=0;i<3;i++)p.tick(1);}
 p.tap([74,173]);p.down(pos('fire'));p.tick(.1);p.move([0,0]);p.tick(.4);p.up();
 assert.equal(item('score').value,10);assert.equal(item('ammo').value,5);
 const t=item('target').x;
 tap(flow?'pause':'screen');p.tick(1);tap(flow?'resume':'screen');
 assert.equal(item('target').x,t);p.tick(.5);assert.equal(item('ammo').value,5);
 for(let i=0;i<40;i++)p.tick(1);
 assert.equal(p.screen,flow?4:1);
 tap(flow?'restart':'reset');if(flow)for(let i=0;i<3;i++)p.tick(1);
 assert.equal(item('score').value,0);assert.equal(item('health').value,100);
 assert.equal(item('ammo').value,6);
 assert.equal(JSON.stringify(d),source);
}
console.log('Shooter passed at 15/20/30/60/90/120 fps. Verified touch, hit-only points, misses, magazine, reload, dual input, cancellation, shield, game over, restart, both preview modes.');

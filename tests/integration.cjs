// Run from UI Studio after python3 deploy.py. Simulated Lens input, no device or Behavior binary.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
const plugin='plugin/UI Studio/';
const code=vm.runInNewContext(read(plugin+'source.js').replace('export const runtime=','var runtime=')+'\nruntime');
for (const name of ['makeBridge','makeGame']) assert(code.includes(name),'Run deploy.py first: missing '+name);
const {template,makeFlow}=vm.runInNewContext(read(plugin+'model.js').replace(/export /g,'')+'\n({template,makeFlow})');
function test(nativeRelay){
const design=makeFlow(template(7));design.nativeRelay=nativeRelay;
assert(design.shooter && design.flow);
const history=[],sent=[],listeners=new Map(),logs=[];
const behaviorSystem={
    addCustomTriggerResponse(k,f){if(!listeners.has(k))listeners.set(k,new Set());listeners.get(k).add(f)},
    removeCustomTriggerResponse(k,f){listeners.get(k)?.delete(f)},
    sendCustomTrigger(k){
        sent.push(k);
        if(nativeRelay&&k==='UI.Press')this.sendCustomTrigger('Weapon.Start');
        if(nativeRelay&&k==='UI.Release')this.sendCustomTrigger('Weapon.Stop');
        for(const f of [...(listeners.get(k)||[])])f();
    }
};
const events={},objects=[],items=[];
let width=360,height=640,now=0,audio=0,draws=0;
class Vector{
 constructor(x,y,z,w){Object.assign(this,{x,y,z,w})}
 distance(o){return Math.hypot(this.x-o.x,this.y-o.y)}
}
class Obj{
 constructor(name){this.name=name;this.enabled=true;this.children=[];objects.push(this);}
 setParent(o){o.children.push(this);}
 isSame(o){return this===o}
 getChild(i){return this.children[i]}
 getChildrenCount(){return this.children.length}
 createComponent(type){
  if(type==='Component.ScreenTransform'){
   this.tr={localPointToWorldPoint:v=>new Vector(v.x*width/2,v.y*height/2),containsScreenPoint:p=>p.name===this.name,screenPointToLocalPoint:p=>p};
   return this.tr;
  }
  if(type==='Component.Text'||type==='Component.Image')return this.visual={textFill:{},setRenderOrder(i){this.order=i;draws++}};
  return this[type]={}
 }
}
const owner=new Obj('Tester'),other=new Obj('Tree');
const scene={createSceneObject:name=>new Obj(name),captureTarget:{},getRootObject:i=>[owner,other][i],getRootObjectsCount:()=>2};
const script={getSceneObject:()=>owner,uiMaterial:{clone:()=>({mainPass:{}})},audio:{play(){audio++}},createEvent:k=>({bind:f=>events[k]=f})};
const ctx={script,global:{scene,behaviorSystem},print(s){logs.push(s)},quat:{angleAxis:()=>1},getTime:()=>now,getDeltaTime:()=>1/60,
 LayerSet:{makeUnique:()=>1},Camera:{Type:{Orthographic:1}},ScreenRegionType:{SafeRender:1},StretchMode:{Stretch:1},TextureFormat:{RGBA8Unorm:1},
 HorizontalAlignment:{Center:1},VerticalAlignment:{Center:1},HorizontalOverflow:{Shrink:1},VerticalOverflow:{Shrink:1},
 ProceduralTextureProvider:{createWithFormat:(w,h)=>({control:{setPixels:(x,y,a,b,data)=>assert.equal(data.length,w*h*4)}})},
 Rect:{create:(l,r,b,t)=>({l,r,b,t})},vec2:Vector,vec3:Vector,vec4:Vector};
script.onScreenChange=s=>history.push(s);
vm.runInNewContext(code.replace('__DESIGN__',()=>JSON.stringify(design)),ctx);
events.OnStartEvent();
const role=r=>ctx.design.items.find(i=>i.role===r);
const event=(name,x=0,y=0,id=0)=>({getTouchPosition:()=>({name,x,y}),getTouchId:()=>id});
const down=(name,id=0,x=0,y=0)=>events.TouchStartEvent(event(name,x,y,id));
const up=(name,id=0)=>events.TouchEndEvent(event(name,0,0,id));
const tap=name=>{down(name);up(name)};
function tick(n){for(let i=0;i<n;i++){now+=1/60;events.UpdateEvent()}}
const value=r=>script.getUIValue(role(r).id);
const timer=()=>script.getUIValue(ctx.design.items.find(i=>i.type==='timer').id);
const count=name=>sent.filter(k=>k===name).length;
assert.equal(script.getUIScreen(),2);
tap('START GAME');assert.equal(script.getUIScreen(),3);
tick(181); assert.equal(script.getUIScreen(),0);
assert.equal(value('ammo'),6);
assert.equal(value('score'),0);
const origin=role('reticle').x;
down('joystick',1,.8);
down('FIRE',2);
tick(5);
assert.equal(value('ammo'),5);
assert.equal(value('score'),0,'a shot cannot award score before a hit');
assert(role('reticle').x>origin,'aim stick moves while shooting');
assert.equal(value('aim').x,1);
tick(11);assert.equal(value('ammo'),4);
up('outside',2);tick(24);assert.equal(value('ammo'),4,'release outside must stop firing');
assert.equal(value('aim').x,1);
down('FIRE',2);tick(6);assert.equal(value('ammo'),3);
tap('PAUSE');assert.equal(script.getUIScreen(),1);
const frozen=timer();tick(70);
assert.equal(value('ammo'),3);assert.equal(timer(),frozen);
assert.equal(value('aim').x,0);
tap('RESUME');tick(30);assert.equal(value('ammo'),3,'resume cannot restart firing');
up('outside',1);up('outside',2);
down('FIRE',2);tick(72);up('FIRE',2);
assert.equal(value('ammo'),0);
assert.equal(count('Weapon.Shot'),6);
tap('FIRE');tick(16);assert.equal(count('Weapon.Shot'),6,'empty clip blocks shots');
tap('RELOAD');tick(30);tap('FIRE');assert.equal(value('ammo'),0);
tick(42);assert.equal(value('ammo'),6,'reload refills six rounds');
if(nativeRelay){
    assert(count('UI.Press')>0);assert.equal(count('UI.Press'),count('Weapon.Start'));
    assert.equal(count('UI.Press'),count('UI.Release'),'all relay presses have matching stops');
}
tap('PAUSE');tap('RESTART');tick(181);
assert.equal(value('ammo'),6);assert.equal(value('health'),100);assert.equal(value('score'),0);
assert.equal(role('reticle').x,origin);
tick(80);tap('FIRE');assert.equal(value('score'),0);
tick(18);assert.equal(value('score'),10,'projectile hits center drone');
assert.equal(count('Weapon.Shot'),7);
tick(360);assert(value('health')<100,'enemy attack reduces shield');
tick(45*60);assert.equal(script.getUIScreen(),4);
assert.equal(script.getUIValue(ctx.design.items.find(i=>i.screen===4&&i.type==='score').id),10);
tap('MAIN MENU');assert.equal(script.getUIScreen(),2);
assert.deepEqual(history,[2,3,0,1,0,1,3,0,4,2]);
// Start again to test finger cancellation when moving off the button or disabling the HUD.
tap('START GAME');tick(181);
down('empty',9,.5,.25);up('empty',9);
assert.equal(role('reticle').x,270);assert.equal(role('reticle').y,240);
down('FIRE',5);tick(2);
events.TouchMoveEvent(event('outside',0,0,5));tick(45);
assert.equal(value('ammo'),5,'moving off FIRE ends the hold');
down('FIRE',6);tick(2);events.OnDisableEvent();tick(45);
events.OnEnableEvent();tick(45);
assert.equal(value('ammo'),4,'disabling HUD cancels held FIRE');
if(nativeRelay)assert.equal(count('UI.Press'),count('UI.Release'));
script.setUIValue(ctx.design.items.find(i=>i.type==='timer').id,1);
tick(62);assert.equal(script.getUIScreen(),4,'timeout before shield loss');
assert(value('health')>0);
events.OnDestroyEvent();
for (const bucket of listeners.values())assert.equal(bucket.size,0,'listener leak');
console.log('Shooter mock passed ('+(nativeRelay?'Behavior relay':'direct')+'): multitouch, outside release, pause, reload, hit confirmation, attack, end, restart, cleanup.');
}
test(false);
test(true);

// A deterministic mock of Lens Studio's screen-space API and event delivery.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const code=fs.readFileSync(path.join(__dirname,'../runtime/runtime.js'),'utf8');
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
const add=(id,type,action='none',value=0,target='',screen=0)=>items.push({id,type,action,value,target,label:id,x:150,y:100,w:100,h:50,rotation:0,screen});
add('points','score','none',123);
add('clock','timer','none',3);
add('earn','button','score',10);
add('start','button','timer');
add('next','button','screen');
add('off','toggle');
add('slide','slider');
add('move','joystick');
add('hide','button','toggle',0,'points');
add('tree','button','object',0,'Tree');
add('sound','button','sound');
add('again','button','reset',0,'',1);
['health','progress','popup','leaderboard','image','inventory','text'].forEach(t=>add(t,t));
const ctx={script,global:{scene},print(){},quat:{angleAxis:()=>1},getTime:()=>now,getDeltaTime:()=>.5,
 LayerSet:{makeUnique:()=>1},Camera:{Type:{Orthographic:1}},ScreenRegionType:{SafeRender:1},StretchMode:{Stretch:1},TextureFormat:{RGBA8Unorm:1},
 HorizontalAlignment:{Center:1},VerticalAlignment:{Center:1},HorizontalOverflow:{Shrink:1},VerticalOverflow:{Shrink:1},
 ProceduralTextureProvider:{createWithFormat:(w,h)=>({control:{setPixels:(x,y,a,b,data)=>assert.equal(data.length,w*h*4)}})},
 Rect:{create:(l,r,b,t)=>({l,r,b,t})},vec2:Vector,vec3:Vector,vec4:Vector};
vm.runInNewContext(code.replace('__DESIGN__',()=>JSON.stringify({items})),ctx);
events.OnStartEvent();
const obj=id=>objects.find(o=>o.name===id);
const event=(name,x=0,y=0,id=0)=>({getTouchPosition:()=>({name,x,y}),getTouchId:()=>id});
const tap=name=>{events.TouchStartEvent(event(name));events.TouchEndEvent(event(name))};
const tick=()=>{now+=.5;events.UpdateEvent()};
assert(draws>items.length);
assert.equal(script.getUIValue('points'),123);
tap('earn');assert.equal(script.getUIValue('points'),133);
tap('off');assert.equal(script.getUIValue('off'),1);
tap('hide');assert(!obj('points').enabled);tap('hide');assert(obj('points').enabled);
tap('sound');assert.equal(audio,1);
tap('tree');assert(!other.enabled);
events.TouchStartEvent(event('move',.7,0,1));
events.TouchStartEvent(event('slide',-.5,0,2));
events.TouchMoveEvent(event('slide',.86,0,2));
assert.equal(script.getUIValue('slide'),100);
assert.equal(script.getUIValue('move').x,1);
events.TouchEndEvent(event('move',0,0,1));
assert.equal(script.getUIValue('move').x,0);
tap('start');tick();tick();assert.equal(script.getUIValue('clock'),2);
tap('next');assert(obj('again').enabled);assert(!obj('earn').enabled);
tap('earn');assert.equal(script.getUIValue('points'),133);
tick();tick();tick();tick();tick();assert.equal(script.getUIValue('clock'),0);
tap('again');assert.equal(script.getUIValue('points'),123);assert.equal(script.getUIValue('clock'),3);
for(const pair of [[320,568],[360,640],[390,844],[412,915],[800,360]]){
 [width,height]=pair;tick();const a=obj('Design Frame').tr.anchors;
 assert(a.r<=1&&a.t<=1);assert(Math.abs(a.r*width/(a.t*height)-.5625)<.001);
}
console.log('UI Studio runtime mock passed: 13 types, score, timer, reset, screen visibility, toggle, scene object, sound, two touches, joystick, slider, five aspect ratios.');

// Instantiate another generated script, this time with the five-screen game flow.
objects.length=0;items.length=0;
add('launch','button','start',0,'',2);
add('3','text','none',0,'',3);
add('pause','button','pause');
add('resume','button','resume',0,'',1);
add('restart','button','restart',0,'',4);
add('goMenu','button','goto',0,'2',4);
add('life','health','none',60);
add('heal','button','health',80,'life');
add('clock','timer','none',4);
add('score','score');
add('earn','button','score',20);
add('hide','button','hide',0,'life');
add('show','button','show',0,'life');
add('effect','button','effect',0,'life');
add('final','score','none',0,'',4);
Object.assign(items.find(i=>i.id==='life'),{animation:'shake',trigger:'tap'});
Object.assign(items.find(i=>i.id==='score'),{animation:'pop',trigger:'change',icon:'+'});
Object.assign(items[0],{animation:'fade',trigger:'appear'});
const effects=['pop','bounce','slide','fade','shake','glow','elastic','pulse'];
for(const kind of effects){add(kind,'button');Object.assign(items.at(-1),{animation:kind,trigger:'tap'})}
const states=[];
script.onScreenChange=i=>states.push(i);
vm.runInNewContext(code.replace('__DESIGN__',()=>JSON.stringify({items,flow:true,startScreen:2,screens:['Game','Pause','Home','Count','End']})),ctx);
events.OnStartEvent();
const caption=name=>obj(name).children.find(c=>c.name==='Caption').visual;
assert.equal(script.getUIScreen(),2);
assert.equal(caption('launch').textFill.color.w,0);
tick();assert.equal(caption('launch').textFill.color.w,1);
tap('launch');assert.equal(script.getUIScreen(),3);assert.equal(caption('3').text,'3');
tick();tick();assert.equal(caption('3').text,'2');
tick();tick();tick();tick();assert.equal(script.getUIScreen(),0);
tap('earn');assert.equal(script.getUIValue('score'),20);
assert.equal(caption('score').text,'+ score  00020');
assert(obj('score').tr.scale.x<1);
tap('hide');assert(!obj('life').enabled);
tap('show');assert(obj('life').enabled);
tap('heal');assert.equal(script.getUIValue('life'),100);
tick();tap('pause');tick();tick();
assert.equal(script.getUIValue('clock'),3.5);
tap('resume');tick();assert.equal(script.getUIValue('clock'),3);
for(let i=0;i<6;i++)tick();
assert.equal(script.getUIScreen(),4);
assert.equal(caption('final').text,'final  00020');
tap('restart');assert.equal(script.getUIScreen(),3);
assert.equal(script.getUIValue('life'),60);assert.equal(script.getUIValue('score'),0);
for(let i=0;i<6;i++)tick();
ctx.getDeltaTime=()=>0;
const frameAt=seconds=>{now+=seconds;events.UpdateEvent()};
for(const kind of effects){
 const node=obj(kind),left=node.tr.anchors.l,bottom=node.tr.anchors.b;
 tap(kind);frameAt(.08);
 if(kind==='shake'||kind==='slide')assert.notEqual(node.tr.anchors.l,left);
 else if(kind==='bounce')assert.notEqual(node.tr.anchors.b,bottom);
 else if(kind==='fade')assert(caption(kind).textFill.color.w<1);
 else assert.notEqual(node.tr.scale.x,1);
 tick();
 assert.equal(node.tr.scale.x,1);
 assert(Math.abs(node.tr.anchors.l-left)<.0001);
 assert(Math.abs(node.tr.anchors.b-bottom)<.0001);
 assert.equal(caption(kind).textFill.color.w,1);
}
const left=obj('life').tr.anchors.l;tap('effect');frameAt(.08);
assert.notEqual(obj('life').tr.anchors.l,left);
script.setUIValue('life',0);assert.equal(script.getUIScreen(),4);
tap('goMenu');assert.equal(script.getUIScreen(),2);
assert.deepEqual(states,[2,3,0,1,0,4,3,0,4,2]);
console.log('Flow mock passed: five screens, timeout, health, score, countdown, pause, restart, target controls, eight animations, all three triggers.');

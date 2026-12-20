const assert=require('node:assert/strict');
const fs=require('node:fs');
const load=name=>import('data:text/javascript;base64,'+fs.readFileSync(__dirname+'/../plugin/UI Studio/'+name+'.js').toString('base64'));
(async()=>{
 const {inspect,fit,arrange,fixAll}=await load('doctor');
 const {add,templates,template,makeFlow}=await load('model');
 for(const [i,name] of templates.entries()){
  const d=template(i),old=JSON.stringify(d);
  if(name!=='Blank')assert.deepEqual(inspect(d),[]);
  const f=makeFlow(d);
  assert.equal(JSON.stringify(d),old);assert.deepEqual(makeFlow(f),f);
  assert.equal(f.startScreen,2);assert.equal(f.screens.length,5);
  assert.equal(new Set(f.items.map(o=>o.id)).size,f.items.length);
  for(const [s,acts] of [[0,['pause','score']],[1,['resume','restart']],[2,['start']],[4,['restart']]]){
   for(const act of acts){
    if(f.shooter&&act==='score')assert(f.items.some(o=>o.screen===s&&o.role==='fire'&&o.action==='none'));
    else assert(f.items.some(o=>o.screen===s&&o.action===act));
   }
  }
  assert(f.items.some(o=>o.screen===3&&o.label==='3'));
  assert(f.items.some(o=>o.screen===0&&o.type==='timer'&&o.value>0));
  assert.deepEqual(inspect(f),[]);
  for(let j=0;j<5;j++)arrange(f,j);
  assert.deepEqual(inspect(f),[]);
 }
 const d=template(6);
 const a=add(d,'button'),b=add(d,'slider'),c=add(d,'text');
 Object.assign(a,{locked:true,action:'none'});
 Object.assign(b,{x:a.x,y:a.y,w:32,h:32});
 Object.assign(c,{x:0,y:0,w:28,rotation:40});
 const saved={...a};
 const errors=inspect(d);
 for(const part of ['Overlaps','Choose a tap','Small touch','Small text','Outside safe'])assert(errors.some(e=>e.message.includes(part)),part);
 fixAll(d);assert.deepEqual(a,saved);
 assert.deepEqual(inspect(d),[{message:'Choose a tap action',id:a.id,fixable:false}]);
 b.w=360;b.h=640;b.rotation=47;
 fit(d,0);assert(!inspect(d).some(e=>e.message.includes('Outside')));
 arrange(d,0);assert.deepEqual(a,saved);
 a.action='hide';a.target='bad';assert(inspect(d).some(e=>e.message.includes('Choose a target')));
 d.items=Array.from({length:48},(_,i)=>({...a,id:'item'+i}));
 assert(inspect(d).some(e=>e.message.includes('performance')));
 console.log('PASS • 14 flows, 70 arranged screens, locks, geometry, missing actions, invalid targets and performance warnings');
})().catch(e=>{console.error(e.message);process.exitCode=1});

const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const src=readFileSync(__dirname+'/../plugin/UI Studio/model.js','utf8');
(async()=>{
 const {history,template,templates,types,actions,add,clampItem,snapItem,hitTest}=await import('data:text/javascript;base64,'+Buffer.from(src).toString('base64'));
 assert.equal(templates[6],'Blank');
 assert.equal(types.length,13);
 const designs=templates.map((_,i)=>template(i));
 assert.deepEqual(designs[6].items,[]);
 function inside(o){
  const rad=o.rotation*Math.PI/180,c=Math.cos(rad),s=Math.sin(rad);
  for(const dx of [-o.w/2,o.w/2])for(const dy of [-o.h/2,o.h/2]){
   const x=o.x+c*dx-s*dy,y=o.y+s*dx+c*dy;
   assert(x>=-1e-6&&x<=360.000001&&y>=-1e-6&&y<=640.000001);
  }
  assert(o.w>=24&&o.h>=24);
 }
 for(const [i,d] of designs.entries()){
  assert.equal(d.name,templates[i]);
  assert.deepEqual(d,JSON.parse(JSON.stringify(d)));
  assert.equal(new Set(d.items.map(o=>o.id)).size,d.items.length);
  for(const o of d.items){
   inside(o);
   assert(types.includes(o.type)&&actions.includes(o.action));
   assert.equal(hitTest(d,o.x,o.y,o.screen),o);
   if(o.action==='toggle')assert(d.items.some(t=>t.id===o.target));
   for(const p of d.items.filter(p=>p!==o&&p.screen===o.screen)){
    assert(Math.abs(o.x-p.x)>=(o.w+p.w)/2||Math.abs(o.y-p.y)>=(o.h+p.h)/2,o.label+' overlaps '+p.label);
   }
  }
 }
 const d=template(6);
 for(const t of types)add(d,t,1);
 for(const o of d.items)inside(o);
 const a=add(d,'button'),b=add(d,'score');
 assert.notEqual(a.y,b.y);
 Object.assign(b,{x:a.x,y:a.y});
 assert.equal(hitTest(d,a.x,a.y),b);
 b.locked=true;assert.equal(hitTest(d,a.x,a.y),a);
 b.hidden=true;b.locked=false;assert.equal(hitTest(d,a.x,a.y),a);
 a.rotation=90;
 assert.equal(hitTest(d,a.x+40,a.y),null);
 assert.equal(hitTest(d,a.x,a.y+40),a);
 a.x=177;a.y=324;
 assert.deepEqual(snapItem(a,d),{x:true,y:true});assert.equal(a.x,180);assert.equal(a.y,320);
 b.hidden=false;b.x=95;b.y=431;a.x=97;a.y=429;
 assert.deepEqual(snapItem(a,d),{x:false,y:false});assert.equal(a.x,95);assert.equal(a.y,431);
 for(let i=0;i<=360;i++)for(const w of [1,24,199,360,511])for(const h of [24,80,641]){
  const o={w,h,x:i-80,y:2*i,rotation:i};
  inside(clampItem(o));const orig={...o};clampItem(o);
  for(const key in orig)assert(Math.abs(orig[key]-o[key])<1e-6);
 }
 const stack=history(3);
 let doc=template(0);
 assert.equal(stack.undo(doc),doc);
 stack.push(doc);doc.items[0].label='NEW';doc=stack.undo(doc);assert.equal(doc.items[0].label,'SCORE');
 doc=stack.redo(doc);assert.equal(doc.items[0].label,'NEW');
 doc=stack.undo(doc);stack.push(doc);doc.theme=2;assert(!stack.canRedo());
 for(let j=0;j<4;j++){stack.push(doc);doc.theme++}
 for(let j=0;j<3;j++)doc=stack.undo(doc);
 assert(!stack.canUndo());assert.equal(doc.theme,3);
 console.log('PASS • 14 templates, 13 widgets, 5415 rotated bounds and idempotence checks, picking, alignment, history');
})().catch(e=>{console.error(e.message);process.exitCode=1});

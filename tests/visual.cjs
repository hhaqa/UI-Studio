const assert=require('node:assert/strict'),fs=require('fs');
const {canvas,themes,widget}=Function(fs.readFileSync(__dirname+'/../plugin/UI Studio/visual.js','utf8').replace(/export /g,'')+';return {canvas,widget,themes}')();
const items=['button','text','score','timer','health','progress','joystick','toggle','slider','inventory','popup','leaderboard','image'].map((type,i)=>({
 type,id:'c'+i,label:'T<ag> & "Hi"',x:i%2?260:100,y:68+Math.floor(i/2)*82,w:148,h:62,rotation:i%2?0:5,value:i%2?36:0
}));
const png=process.env.TEST_PNG?fs.readFileSync(process.env.TEST_PNG).toString('base64'):'';
if(png)items[12].png=png;
const snapshot=JSON.stringify(items);
const engine=process.env.RESVG_MODULE?require(process.env.RESVG_MODULE).Resvg:null;
let checked=0;
function check(svg){
 assert.doesNotMatch(svg,/NaN|Infinity|undefined|<script|<ag>|<filter/);
 for(const [,id] of svg.matchAll(/url\(#([^)]+)\)/g))assert.ok(svg.includes('id="'+id+'"'));
 if(engine)assert.ok(new engine(svg).render().asPng().length);
 checked++;
}
const renders=new Set();
for(let theme=0;theme<themes.length;theme++){
 for(const item of items){
  const icon=widget(item,themes[theme]);check(icon);
  assert.doesNotMatch(icon,/<text/);
 }
 const d={items,theme},base=canvas(d);
 check(base);renders.add(base);
 assert.match(base,/T&lt;ag&gt; &amp;/);
 if(png)assert.ok(base.includes(png));
 check(canvas(d,{selected:'c2',guides:{x:true,y:true},width:320,height:568}));
 const preview=canvas(d,{preview:true,width:390,height:844});check(preview);
 assert.doesNotMatch(preview,/stroke-dasharray/);
 const empty=canvas(d,{screen:1});check(empty);assert.match(empty,/Empty screen/);
}
assert.equal(renders.size,11);assert.equal(snapshot,JSON.stringify(items));
const card=Function('canvas','themes',fs.readFileSync(__dirname+'/../plugin/UI Studio/gallery.js','utf8').replace(/^import .*$/gm,'').replace(/export /g,'')+';return card')(canvas,themes);
const a={...items[0],icon:'★',fx:{dx:3,dy:5,scale:1.2,opacity:.1,glow:1}};
const fx=canvas({items:[a],theme:10},{preview:true});
assert.match(fx,/★/);assert.match(fx,/opacity="0.1" transform="translate\(103 73\) scale\(1.2\)/);check(fx);
for(const [i,name] of ['Racing','Arcade','Adventure','Menu','Ocean','Arena','Blank','Shooter','Puzzle','Horror','Quiz','Platformer','Luxury','Lens'].entries()){
 const d={name,items,theme:i%11};check(card(d));check(card(d,true));assert.notEqual(card(d),card(d,true));
}
console.log('Verified '+checked+' SVG screens, template cards, animation and widget textures across 11 themes'+(engine?' with rasterization':''));

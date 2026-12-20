import {projectName,labelItems} from './names.js';
import {scan,inspectLinks,suggestions} from './connect.js';
import {PanelPlugin,Descriptor} from 'LensStudio:PanelPlugin';
import * as Ui from 'LensStudio:Ui';
import * as fs from 'LensStudio:FileSystem';
import {canvas,themes} from './visual.js';
import {card} from './gallery.js';
import {player,motion} from './player.js';
import {inspect,fixAll,arrange,fit} from './doctor.js';
import {makeFlow,templates,types,actions,template,add,clampItem,hitTest,snapItem,history} from './model.js';
import {build} from './build.js';

const copy=o=>JSON.parse(JSON.stringify(o)), title=s=>s[0].toUpperCase()+s.slice(1);
const phones=['9:16','19.5:9','4:3'], widths=[279,229,372],height=496;
export class UIStudio extends PanelPlugin{
 static descriptor(){
  const d=new Descriptor();d.id='Com.UIStudio.Connect';d.name='UI Studio';d.isUnique=true;
  d.menuActionHierarchy=['Window',d.name];d.defaultDockState=Ui.DockState.Detached;
  d.defaultSize=new Ui.Size(882,650);d.minimumSize=new Ui.Size(842,632);return d;
 }
 createWidget(parent){
  this.connections=[];this.temp=fs.TempDir.create();
  const system=this.pluginSystem,project=system.findInterface(Editor.Model.IModel).project;
  const path=project.projectDirectory.appended('UIStudioDraft.json');
  const hist=history(32),root=new Ui.Widget(parent),bindings=[];
  let doc=template(0),selected='c7',screen=0,preview=null,phone=0,busy=false,painting=false,drag=null,clock=null,slot=0;
  const current=()=>doc.items.find(o=>o.id===selected&&o.screen===screen);
  const list=()=>doc.items.filter(o=>o.screen===screen);
  const selectable=()=>!preview&&!!current(),editable=()=>selectable()&&!current().locked;
  const note=s=>status.text=String(s).slice(0,108);
  function safe(fn){try{fn()}catch(e){note(e.message||e);console.log('UI Studio | '+e)}}
  const on=(ev,fn)=>this.connections.push(ev.connect((...a)=>{if(!painting&&!busy)safe(()=>fn(...a))}));
  function box(w,vertical,margin=0){
   const b=new Ui.BoxLayout();b.setDirection(vertical?Ui.Direction.TopToBottom:Ui.Direction.LeftToRight);
   b.setContentsMargins(margin,margin,margin,margin);b.spacing=6;w.layout=b;return {w,b};
  }
  function put(r,C,width){const w=new C(r.w);r.b.addWidget(w);if(width)w.setFixedWidth(width);return w}
  const group=(r,v=false,width)=>box(put(r,Ui.Widget,width),v);
  function label(r,text,width){const w=put(r,Ui.Label,width);if(typeof text==='string')w.text=text;else bindings.push(()=>w.text=text());return w}
  const editMode=()=>!preview;
  function button(r,text,fn,enabled=editMode,primary=()=>false){
   const w=put(r,Ui.PushButton);w.setFixedHeight(24);
   bindings.push(()=>{w.text=typeof text==='string'?text:text();w.primary=!!primary();w.enabled=!!enabled()&&!busy});
   on(w.onClick,()=>{fn();refresh()});return w;
  }
  function combo(r,values,get,set,enabled=editMode){
   const w=put(r,Ui.ComboBox);values.forEach(s=>w.addItem(s));
   bindings.push(()=>{w.enabled=!!enabled()&&!busy;w.currentText=values[get()]||values[0]});
   on(w.onCurrentTextChange,s=>{const i=values.indexOf(s);if(i>=0&&i!==get()&&enabled()){set(i);refresh()}});return w;
  }
  const thisTemp=this.temp,outer=box(root,true,12),top=group(outer),home=group(outer,true),body=group(outer),bottom=group(outer);
  const status=label(bottom,'Use layout opens the design. Game flow adds a menu, countdown, pause and results.');
  const left=group(body,true,210),center=group(body,true),right=group(body,true,231);
  let page='home',section='game',pro=false,advanced=false,batch=0,issues=[],issue=0;
  let cards=[],cardsKey='',lastSaved=false,animClock=null,openDocs=[],baseColor=null;
  const preset=project.projectDirectory.appended('UI Templates');
  const always=()=>true,show=(w,fn)=>{bindings.push(()=>{w.visible=!!fn()});return w};
  function block(parent,fn){const b=group(parent,true);show(b.w,fn);return b}
  function dynamic(r,options,get,set,enabled=editable){
   const w=put(r,Ui.ComboBox);let old='',rows=[];
   bindings.push(()=>{
    rows=options();const key=JSON.stringify(rows);
    if(key!==old){w.clear();rows.forEach(a=>w.addItem(a[1]));old=key}
    w.currentText=(rows.find(a=>a[0]===get())||rows[0]||['',''])[1];w.enabled=enabled()&&!busy
   });
   on(w.onCurrentTextChange,s=>{const v=rows.find(a=>a[1]===s);if(v&&v[0]!==get()&&enabled()){set(v[0]);refresh()}});
  }
  function render(w,svg,name){const p=thisTemp.path.appended(name+'.svg');fs.writeFile(p,svg);w.pixmap=new Ui.Pixmap(p)}
  function info(parent,text,h=38){const w=label(parent,text);w.wordWrap=true;w.setFixedHeight(h);return w}
  const screens=()=>doc.screens||['Main','Second screen'];
  function save(){fs.writeFile(path,JSON.stringify({doc,selected,screen,pro}));lastSaved=true}
  function change(fn){hist.push(doc);fn();focus();save();note('Saved automatically   ·   Undo to restore your previous edit.')}
  const update=fn=>{if(editable())change(()=>{const it=current();fn(it);clampItem(it)})};
  function focus(){if(!screens()[screen])screen=0;if(!current())selected=list().slice(-1)[0]?.id||''}
  function stop(){if(clock!==null)clearInterval(clock);clock=null;if(animClock!==null)clearInterval(animClock);animClock=null}
  function edit(){if(preview){screen=preview.origin;preview=null}stop();page='edit';focus()}
  function snapshot(){
   if(!fs.exists(preset))fs.createDir(preset,{recursive:true});
   const name=projectName(doc);
   let i=1,p;
   do{p=preset.appended(name+(i++===1?'':' '+(i-1))+'.json')}while(fs.exists(p));
   fs.writeFile(p,JSON.stringify(doc));note('Saved to My designs   ·   '+p.fileNameBase);
  }
  function load(d,flow=false){
   edit();change(()=>{doc=flow?makeFlow(copy(d)):copy(d);screen=doc.startScreen||0;selected='';advanced=false});
   note(doc.flow?'Press Preview and tap Start to try the complete flow.':'Select a control to customize it, or drag its white corner to resize.');
  }
  function togglePreview(){
   if(preview){edit();note('Back to your design. Test values were discarded.');return}
   stop();page='edit';preview=player(doc,doc.flow?doc.startScreen:screen);preview.origin=screen;
   let last=Date.now();clock=setInterval(()=>{if(!preview)return;try{
    const t=Date.now(),before=preview.screen,dirty=preview.tick(Math.min(1,(t-last)/1000));last=t;
    if(before!==preview.screen)refresh();else if(dirty)paint()
   }catch(e){stop()}},50);
   note('Try the controls in the phone. Exit preview to keep editing.');
  }
  function animate(){
   stop();const active=current();if(!active||!active.animation||active.animation==='none')return;
   const t=Date.now();animClock=setInterval(()=>{try{const k=(Date.now()-t)/650;
    if(k>=1||active!==current()){stop();paint();return}
    paint({},motion(active.animation,k))
   }catch(e){stop()}},40)
  }
  const inEditor=()=>page!=='home',normal=()=>page==='edit'&&!preview;
  function dashboard(which){
   edit();page='home';section=which;batch=0;cardsKey='';
   if(which==='mine'){
    openDocs=[];
    if(lastSaved)openDocs.push({...doc,name:'Continue '+doc.name});
    if(fs.exists(preset))for(const f of fs.readDir(preset,{recursive:false})){
     try{const p=String(f).endsWith('.json')?f:null;if(!p)continue;
      const entry=JSON.parse(fs.readFile(fs.exists(p)?p:preset.appended(p)));
      if(valid(entry))openDocs.push({...entry,name:p.fileNameBase});
     }catch(e){}
    }
   }
   note(which==='mine'?'Open a template or continue your saved draft.':'Pick a layout. Game flow adds a menu, countdown, pause and results.');
  }
  label(top,'UI STUDIO',108);
  show(button(top,'Templates',()=>dashboard('game')),inEditor);
  show(button(top,'Undo',()=>{doc=hist.undo(doc);focus();save()},()=>!preview&&hist.canUndo()),inEditor);
  show(button(top,'Redo',()=>{doc=hist.redo(doc);focus();save()},()=>!preview&&hist.canRedo()),inEditor);
  show(button(top,()=>pro?'Pro mode':'Simple mode',()=>{pro=!pro;advanced=pro;save();note(pro?'Pro mode shows geometry and layer controls.':'Simple mode shows the essentials.')},editMode,()=>pro),inEditor);
  show(button(top,()=>preview?'Exit preview':'Preview',togglePreview,always,()=>!!preview),inEditor);
  show(button(top,()=>page==='create'?'Back to edit':'Create UI',()=>{page=page==='create'?'edit':'create';issue=0},editMode,always),inEditor);
  show(button(top,()=>lastSaved?'Continue design':'Open editor',()=>{edit();note('Choose a component or select an element in the phone.')},always,always),()=>!inEditor());
  const categories=group(home);
  for(const [k,v] of [['game','Game UI'],['lens','Lens UI'],['parts','Components'],['blank','Start blank'],['mine','My designs']]){
   button(categories,v,()=>{if(k==='blank')load(template(6));else if(k==='parts'){if(!lastSaved)load(template(6));else edit();note('Select a component on the left to add it.')}else dashboard(k)},always,()=>section===k);
  }
  button(categories,'Try Shooter',()=>{load(template(7),true);togglePreview()},always,always);
  const intro=group(home);
  label(intro,()=>section==='game'?'Choose a game layout':section==='mine'?'Your designs':'Interactive Lens layouts');
  show(button(intro,'Open JSON',()=>dialog(false)),()=>section==='mine');
  const pages=()=>Math.max(1,Math.ceil(cards.length/6));
  show(button(intro,'Previous',()=>{batch--;cardsKey=''},()=>batch>0),()=>pages()>1);
  show(label(intro,()=>String(batch+1)+' / '+pages(),52),()=>pages()>1);
  show(button(intro,'Next',()=>{batch++;cardsKey=''},()=>batch+1<pages()),()=>pages()>1);
  const tiles=[];
  for(let i=0;i<2;i++){
   const row=group(home);
   for(let j=0;j<3;j++){
    const k=i*3+j,col=group(row,true),pic=put(col,Ui.ImageView);
    pic.setFixedHeight(205);pic.scaledContents=true;pic.radius=10;
    const item=()=>cards[batch*6+k];
    const choose=flow=>{if(item())load(item(),flow)};
    on(pic.onMouseRelease,()=>{if(item()){choose(false);refresh()}});
    const btns=group(col);
    button(btns,()=>section==='mine'?'Edit design':'Use layout',()=>choose(false),()=>!!item(),()=>section!=='game');
    show(button(btns,'Game flow',()=>choose(true),()=>!!item(),always),()=>section==='game');
    tiles.push({pic,col});
   }
  }
  const empty=label(home,'No saved templates yet. Choose Game UI to start, or open a JSON file.');
  show(empty,()=>!cards.length);home.b.addStretch(1);
  function gallery(){
   const key=section+batch;if(key===cardsKey)return;
   cards=section==='mine'?openDocs:section==='lens'?[13,3,4].map(i=>template(i)):[0,7,8,9,10,11,1,2,4,5,12,3].map(i=>template(i));
   tiles.forEach(({pic,col},i)=>{const d=cards[batch*6+i];
    col.w.visible=!!d;
    if(d)render(pic,card(d,false),'thumb'+i)
   });cardsKey=key
  }
  label(left,'01    STYLE');
  combo(left,themes.map(t=>t.name),()=>doc.theme,i=>change(()=>doc.theme=i));
  const palette=put(left,Ui.ImageView);palette.scaledContents=true;palette.setFixedHeight(14);
  label(left,'02    ADD A CONTROL');
  for(let i=0;i<types.length;i+=2){
   const r=group(left);for(const t of types.slice(i,i+2))button(r,t==='image'?'Import PNG':t==='leaderboard'?'Ranking':title(t),()=>{
    page='edit';if(t==='image')png();else change(()=>selected=add(doc,t,screen).id)
   },normal);
  }
  label(left,'03    SMART LAYOUT');
  const layout=group(left);
  button(layout,'Auto arrange',()=>change(()=>arrange(doc,screen)),normal);
  button(layout,'Fit to screen',()=>change(()=>fit(doc,screen)),normal);
  button(left,()=>doc.flow?'Open main menu':'Build game flow',()=>{
   if(doc.flow){screen=doc.startScreen;focus()}else load(doc,true)
  },normal);
  button(left,()=>page==='doctor'?'Back to edit':'UI Doctor   ·   '+(issues.length||'Ready'),()=>{page=page==='doctor'?'edit':'doctor';issue=0},editMode,()=>page==='doctor');
  let entries=scan(project),linkIndex=0,draft={},linkOwner='',pick=0;
  const links=()=>current()?.links||[];
  const kinds={trigger:'Send Behavior trigger',listen:'Receive Behavior trigger',behavior:'Run Behavior',function:'Call script function',object:'Scene object',sound:'Audio component'};
  const events={tap:'Tap',down:'Press down',up:'Release / cancel',hold:'Held · every frame',change:'Value changed',Shot:'Shot accepted',Hit:'Target hit',Empty:'Empty magazine',Reload:'Reload began',Loaded:'Reload complete',Damage:'Shield damaged',Dead:'Shield lost'};
  const selectRefs=()=>entries.filter(e=>!e.ambiguous&&e.kind===draft.kind);
  const methodsFor=()=>draft.kind==='listen'?['show','hide','toggle','activate']:selectRefs()[0]?.methods||[];
  const named=()=>['listen','trigger'].includes(draft.kind);
  const suggested=()=>current()?suggestions(current(),entries):[];
  function newLink(kind='trigger'){
   draft={kind,event:current()?.role==='fire'?'Shot':['joystick','slider','toggle'].includes(current()?.type)?'change':'tap',target:'',method:''};
   draft.target=named()?'UI.Test':selectRefs()[0]?.key||'';
   draft.method=methodsFor()[0]||'';
  }
  function beginLink(){
   entries=scan(project);linkOwner=selected;linkIndex=0;pick=0;newLink();
  }
  function describe(l){
   const dest=entries.find(e=>e.key===l.target)?.label||l.target;
   return l.kind==='listen'?dest+' → '+l.method:(events[l.event]||l.event)+' → '+dest+(l.method?' · '+l.method:'')+(l.filter?' / '+l.filter:'');
  }
  function addLink(l){
   if(!editable())return;
   const {kind,event,target,method}=l;
   const fresh={kind,event,target,method,filter:l.filter||''};
   const warnings=inspectLinks({items:[{...current(),links:[...links(),fresh]}]},entries);
   if(warnings.length){note(warnings[0]);return}
   update(o=>o.links=[...(o.links||[]),fresh]);linkIndex=links().length-1;pick=0;
   note('Saved. Use Create UI > Add to scene to run the connection in Lens Studio.');
  }
  button(left,()=>page==='links'?'Back to design':'Smart Connect',()=>{if(page==='links')edit();else{page='links';beginLink()}},editMode,()=>page==='links');
  const linkUI=block(right,()=>!preview&&page==='links');
  label(linkUI,'SMART CONNECT');
  dynamic(linkUI,()=>list().map(o=>[o.id,o.uiName||o.id]),()=>selected,id=>{selected=id;beginLink()},editMode);
  const connected=block(linkUI,()=>!!current());
  const help=block(connected,()=>!!suggested().length);
  label(help,'Suggested connections');
  dynamic(help,()=>suggested().map((s,i)=>[i,s.label.slice(0,35)]),()=>pick,i=>pick=i);
  button(help,'Use suggestion',()=>addLink(suggested()[pick]),editable);
  label(connected,'Add an action');
  dynamic(connected,()=>Object.entries(kinds),()=>draft.kind,k=>newLink(k));
  const when=block(connected,()=>draft.kind!=='listen');
  dynamic(when,()=>Object.entries(events).slice(0,doc.shooter?12:5),()=>draft.event,k=>draft.event=k);
  const filters=[['','Always'],['positive','If value > 0'],['zero','If value = 0'],['playing','While playing']];
  dynamic(when,()=>filters,()=>draft.filter||'',v=>draft.filter=v);
  function entryLine(parent,key,hint){
   const input=put(parent,Ui.LineEdit);input.placeholderText=hint;
   bindings.push(()=>{input.enabled=editable();if(input.text!==(draft[key]||''))input.text=draft[key]||''});
   on(input.onEditingFinished,()=>{draft[key]=String(input.text).trim()});
  }
  entryLine(block(connected,named),'target','Exact trigger name');
  const refBox=block(connected,()=>!named());
  dynamic(refBox,()=>selectRefs().length?selectRefs().map(e=>[e.key,e.label]):[['','No matching component']],()=>draft.target,key=>draft.target=key);
  entryLine(block(connected,()=>draft.kind==='function'),'method','Public function name');
  dynamic(block(connected,()=>methodsFor().length>1),()=>methodsFor().map(v=>[v,title(v)]),()=>draft.method,v=>draft.method=v);
  const ops=group(connected);
  button(ops,'Connect',()=>addLink(draft),editable,always);
  button(ops,'Rescan',()=>{beginLink();note('Found '+entries.length+' scene targets.')});
  label(connected,()=>links().length+' connections');
  const saved=block(connected,()=>links().length>0);
  dynamic(saved,()=>links().map((l,i)=>[i,(i+1)+' · '+describe(l)]),()=>linkIndex,i=>linkIndex=i,editMode);
  info(saved,()=>links()[linkIndex]?describe(links()[linkIndex]):'',46);
  button(saved,'Remove selected link',()=>{update(o=>o.links.splice(linkIndex,1));linkIndex=0},editable);
  info(connected,()=>current()?.role==='fire'?'FIRE → Behavior → Weapon.Start / Stop. Shot runs only when ammo is spent.':named()?'Use the same trigger name in Behavior. UI.Test prints in Logger on a standard HUD.':'Scene references stay in this project. Use named triggers for sharing.',62);
  left.b.addStretch(1);
  const modes=group(center);
  dynamic(modes,()=>screens().map((s,i)=>[i,s]),()=>preview?preview.screen:screen,n=>{screen=n;selected='';focus();save()},editMode);
  combo(modes,phones,()=>phone,i=>phone=i,always);
  const frame=group(center);frame.b.addStretch(1);
  const pad=put(frame,Ui.ImageView);pad.scaledContents=true;pad.setFixedHeight(height);pad.radius=10;frame.b.addStretch(1);
  const editor=block(right,normal);
  label(editor,()=>current()?(current().uiName||title(current().type)):'Select an element');
  const nav=group(editor);
  button(nav,'Previous',()=>cycle(-1));button(nav,'Next',()=>cycle(1));
  const insp=block(editor,()=>!!current());
  const basic=block(insp,()=>!advanced);
  const is=(...ts)=>ts.includes(current()?.type);
  const action=()=>current()?.action;
  const line=block(basic,()=>!is('image','joystick'));
  label(line,()=>is('button')?'Button text':'Label   ·   | adds a new line');field(line,'label','Type a label');
  const iconRow=block(basic,()=>is('button'));
  const icons=['','▶','Ⅱ','↻','★','♥','+','◆','✓','✦','←','→'];
  combo(iconRow,['No icon','Play','Pause','Restart','Star','Heart','Plus','Gem','Check','Spark','Left','Right'],()=>icons.indexOf(current()?.icon||''),i=>update(o=>o.icon=icons[i]),editable);
  const shades=block(basic,()=>!is('image'));
  const swatches=put(shades,Ui.ImageView);swatches.setFixedHeight(25);swatches.scaledContents=true;
  const colors=['','#61F1CF','#70BEFF','#B093FF','#FF809D','#FFD36B','#FFFFFF'];
  on(swatches.onMousePress,e=>{update(o=>o.color=colors[Math.min(6,Math.floor(7*e.x/swatches.width))]);refresh()});
  const tapSettings=block(basic,()=>!current()?.role&&(is('button','popup','toggle','image')||pro||!!current()&&action()!=='none'));
  info(block(basic,()=>!!current()?.role),()=> 'Shooter · '+title(current()?.role||'control')+'   /   Smart Connect adds actions.',44);
  const names={none:'No action',score:'Add points',timer:'Start timer',screen:'Switch screen',toggle:'Show / hide layer',reset:'Reset to first screen',pulse:'Pulse',sound:'Play sound',object:'Toggle scene object',start:'Start game',pause:'Pause game',resume:'Resume game',restart:'Restart game',health:'Restore health',show:'Show layer',hide:'Hide layer',effect:'Play effect',goto:'Go to screen'};
  label(tapSettings,'When tapped');
  dynamic(tapSettings,()=>actions.map(k=>[k,names[k]||title(k)]),action,k=>{
   update(o=>{o.action=k;o.target='';if(['health','score'].includes(k)&&!o.value)o.value=10});
   if(!doc.flow&&['start','pause','resume','restart'].includes(k))note('Use Build game flow for automatic menus and countdown.');
  });
  const values=block(basic,()=>is('score','timer','health','progress','toggle','slider')||['score','health'].includes(action()));
  const vr=group(values);
  label(vr,()=>is('timer')?'Seconds':is('score')?'Initial score':action()==='score'?'Points per tap':action()==='health'?'Health gain':is('toggle')?'Off 0 / On 1':'Percent',117);
  field(vr,'value','Value',true);
  const targets=block(basic,()=>['toggle','show','hide','object','effect','goto','health'].includes(action()));
  function options(){
   if(action()==='goto')return [['','Choose a screen'],...screens().map((s,i)=>[String(i),s])];
   if(action()==='object'){
    const queue=[...project.scene.rootSceneObjects],rows=[['','Choose scene object']];
    for(let i=0;i<queue.length;i++){const obj=queue[i];if(!obj.name.startsWith('UIStudio_'))rows.push([obj.name,obj.name]);queue.push(...(obj.children||[]))}
    return rows;
   }
   return [['',action()==='health'?'All health bars':action()==='effect'?'This control':'Choose a layer'],...doc.items.filter(o=>o.id!==selected&&(action()!=='health'||o.type==='health')).map((o,i)=>[o.id,(i+1)+'   '+(o.label.split('\n')[0]||title(o.type)).slice(0,22)])];
  }
  dynamic(targets,options,()=>current()?.target,v=>update(o=>o.target=v));
  const anim=['none','pop','bounce','slide','fade','shake','glow','elastic','pulse'];
  const trig=['appear','tap','change'];
  label(basic,'Motion');
  const ar=group(basic);
  combo(ar,anim.map(title),()=>anim.indexOf(current()?.animation||'none'),i=>{update(o=>{o.animation=anim[i];o.trigger=o.trigger||'appear'});animate()},editable);
  button(ar,'Replay',animate,()=>editable()&&!!current().animation&&current().animation!=='none');
  const tr=block(basic,()=>!!current()?.animation&&current()?.animation!=='none');
  combo(tr,['On appearance','On tap','On value change'],()=>trig.indexOf(current()?.trigger||'appear'),i=>update(o=>o.trigger=trig[i]),editable);
  const adv=block(insp,()=>advanced);
  label(adv,'POSITION AND SIZE');
  for(const pair of [['x','y'],['w','h'],['rotation','value']]){
   const r=group(adv);for(const k of pair){label(r,k==='rotation'?'Deg':k==='value'?'Val':k.toUpperCase(),25);field(r,k,k,true)}
  }
  label(adv,'Accent color');field(adv,'color','Theme default or #RRGGBB');
  const order=group(adv);
  for(const front of [false,true])button(order,front?'To front':'To back',()=>update(o=>{doc.items.splice(doc.items.indexOf(o),1);if(front)doc.items.push(o);else doc.items.unshift(o)}),editable);
  const state=group(adv);
  button(state,()=>current()?.hidden?'Show':'Hide',()=>update(o=>o.hidden=!o.hidden),editable);

  button(state,()=>current()?.locked?'Unlock':'Lock',()=>change(()=>current().locked=!current().locked),selectable);
  button(insp,()=>advanced?'Back to properties':'Advanced settings',()=>advanced=!advanced);
  const tools=group(insp);
  button(tools,'Duplicate',()=>update(o=>{const n=add(doc,o.type,screen);Object.assign(n,copy(o),{role:undefined,id:n.id,x:o.x+14,y:o.y+14});clampItem(n);selected=n.id}),editable);
  button(tools,'Delete',()=>change(()=>{doc.items=doc.items.filter(o=>o.id!==selected);focus()}),editable);
  const doctor=block(right,()=>!preview&&page==='doctor');
  label(doctor,'UI DOCTOR');
  info(doctor,()=>issues.length?issues.length+(issues.length===1?' item to review':' items to review'):'All layout checks passed.');
  for(const s of ['Safe area','Touch targets','Text size','Overlap','Actions','Performance'])label(doctor,()=>{const flags={'Safe area':/safe area/,'Touch targets':/touch/,'Text size':/text/,'Overlap':/Overlaps/,'Actions':/Choose|Add a|screen|target layer/,'Performance':/performance/};return (issues.some(i=>flags[s].test(i.message))?'Review     ':'OK            ')+s});
  info(doctor,()=>issues.length?(issue+1)+' / '+issues.length+'    '+(issues[issue].id?issues[issue].id+'   ':'')+issues[issue].message:'Ready to create your interface.',64);
  button(doctor,'Next issue',()=>{issue=(issue+1)%issues.length;locate()},()=>!!issues.length);
  function locate(){const o=doc.items.find(i=>i.id===issues[issue]?.id);if(o){screen=o.screen;selected=o.id}}
  button(doctor,'Edit selection',()=>{locate();edit()},()=>!!issues.length);
  button(doctor,'Fix all',()=>{change(()=>fixAll(doc));issue=0;note(inspect(doc).length?'Applied safe repairs. Review the remaining issues.':'Layout repaired. All checks passed.')},()=>issues.some(i=>i.fixable),always);
  const create=block(right,()=>!preview&&page==='create');
  label(create,'CREATE UI');
  info(create,()=>{
   const links=doc.items.flatMap(i=>i.links||[]),refs=links.filter(l=>!['trigger','listen'].includes(l.kind)).length;
   return refs?refs+' scene references. Use named triggers for export.':(doc.shooter?'Includes Shooter and native Behavior. ':'')+links.length+' linked actions. Check receivers.';
  },60);
  info(create,()=>issues.length?issues.length+(issues.length===1?' check needs attention.':' checks need attention.'):'Layout checks passed.');
  button(create,'Review in UI Doctor',()=>page='doctor');
  info(create,'Build a working HUD in this project. Earlier generated versions are disabled.',57);
  show(button(create,'Run Shooter checks',()=>publish(false,true)),()=>!!doc.shooter&&doc.flow);
  button(create,'Add to scene',()=>publish(false),editMode,always);
  info(create,'Build and save a portable .lspkg in UI Exports.',42);
  button(create,'Export package',()=>publish(true));
  info(create,'Keep an editable copy for other projects.',42);
  button(create,'Save template',snapshot);
  button(create,'Save JSON elsewhere',()=>dialog(true));
  const playing=block(right,()=>!!preview);
  label(playing,'INTERACTIVE PREVIEW');
  info(playing,()=>doc.shooter?'Aim at a drone, then hold FIRE. Reload after six shots. Pause to stop.':'Tap controls in the phone. Exit to return to your design.',70);
  info(playing,'This is a local simulation. Use Add to scene to test actual Behavior events.',70);
  const demo=block(playing,()=>doc.shooter);
  label(demo,'BEHAVIOR FLOW');
  info(demo,'Press FIRE  →  UI.Press\nBehavior  →  Weapon.Start\nShot accepted  →  Ammo −1\nTarget hit  →  Score +10\nRelease  →  Weapon.Stop',125);
  button(demo,'Inspect Fire Button',()=>{edit();screen=0;selected=doc.items.find(i=>i.role==='fire')?.id;page='links';beginLink()},always);
  button(playing,'Replay from start',()=>{togglePreview();togglePreview()},always);
  right.b.addStretch(1);
  function dialog(store){
   const gui=system.findInterface(Ui.IGui);
   if(!fs.exists(preset))fs.createDir(preset,{recursive:true});
   const p=gui.dialogs[store?'selectFileToSave':'selectFileToOpen']({caption:store?'Save UI template':'Open UI template',filter:'*.json'},preset);
   if(!p||p.isEmpty)return;
   if(store){fs.writeFile(p.toString().toLowerCase().endsWith('.json')?p:p.replaceExtension('json'),JSON.stringify(doc));note('Template saved');return}
   const parsed=JSON.parse(fs.readFile(p)),n=parsed.doc||parsed;
   if(!valid(n))throw Error('Select a UI Studio template');load(n);
  }
  function png(){
   const gui=system.findInterface(Ui.IGui);
   const p=gui.dialogs.selectFileToOpen({caption:'Import PNG',filter:'*.png'},new Editor.Path(''));
   if(!p||p.isEmpty)return;
   const bytes=fs.readBytes(p);if(bytes.length>2097152||bytes[0]!==137||bytes[1]!==80)throw Error('Choose a PNG under 2 MB');
   const pic=new Ui.Pixmap(p);if(!pic.width||!pic.height)throw Error('Unreadable image');
   change(()=>{const o=add(doc,'image',screen);o.png=Base64.encode(bytes);o.h=o.w*pic.height/pic.width;clampItem(o);selected=o.id});
  }
  function cycle(delta){const a=list();if(a.length)selected=a[(a.indexOf(current())+a.length+delta)%a.length].id}
  function field(r,key,placeholder,numeric=false){
   const w=put(r,Ui.LineEdit);w.placeholderText=placeholder;
   bindings.push(()=>{w.enabled=editable()&&!busy;const v=current()?.[key];w.text=v==null?'':numeric?String(Math.round(v)):String(v).replace(/\n/g,' | ')});
   on(w.onEditingFinished,()=>{
    if(!editable())return;
    let v=numeric?Number(w.text):w.text.replace(/\s*\|\s*/g,'\n');
    if(numeric&&!Number.isFinite(v)||key==='color'&&v&&!/^#[a-f0-9]{6}$/i.test(v)){refresh();note('Enter a number or a #RRGGBB color');return}
    if(key==='value'){
     if(is('slider','progress','health'))v=Math.min(100,Math.max(0,v));
     if(is('timer'))v=Math.max(1,Math.min(5999,Math.round(v)));
     if(is('toggle'))v=Number(v>0);
    }
    if(current()[key]!==v&&!(numeric&&Math.round(current()[key])===v))update(o=>o[key]=v);
    refresh()
   });
  }
  async function publish(pack,check=false){
   if(!doc.items.some(o=>!o.hidden&&o.screen===(doc.startScreen||0))){note('Add a visible element to the starting screen first');return}
   save();page='edit';busy=true;refresh();
   try{await build(system,project,thisTemp.path,{...copy(doc),liveCheck:check},pack,note);note(check?'Watch Range checks in Logger. Add to scene again for normal play.':pack?'Package saved in UI Exports':'Built in scene. Reset Preview if needed, then save the project.')}
   catch(e){note('Build failed · '+(e.message||e));console.log('UI Studio build | '+e+' '+e.stack)}
   finally{busy=false;refresh()}
  }

  function point(e){
   const k=Math.min(widths[phone]/360,height/640);
   return [(e.x*widths[phone]/pad.width-widths[phone]/2)/k+180,(e.y*height/pad.height-height/2)/k+320];
  }
  on(pad.onMousePress,e=>{
   const p=point(e);if(preview){preview.down(p);note(preview.message);refresh();return}
   let o=current(),resize=false;
   if(o&&!o.hidden&&!o.locked){
    const r=o.rotation*Math.PI/180,c=Math.cos(r),s=Math.sin(r);
    resize=Math.hypot(p[0]-o.x-(o.w*c-o.h*s)/2,p[1]-o.y-(o.h*c+o.w*s)/2)<13;
   }
   if(!resize)o=hitTest(doc,...p,screen);
   selected=o?o.id:'';drag=o?{p,o:copy(o),resize,moved:false}:null;refresh();
  });
  function move(e){
   if(!drag||!current())return;
   const p=point(e),x=p[0]-drag.p[0],y=p[1]-drag.p[1],it=current(),o=drag.o;
   if(!drag.moved){if(Math.hypot(x,y)<1)return;hist.push(doc);drag.moved=true}
   let guides={};
   if(drag.resize){
    const r=o.rotation*Math.PI/180,c=Math.cos(r),s=Math.sin(r);
    it.w=Math.max(24,o.w+x*c+y*s);it.h=Math.max(24,o.h+y*c-x*s);
    it.x=o.x+((it.w-o.w)*c-(it.h-o.h)*s)/2;it.y=o.y+((it.h-o.h)*c+(it.w-o.w)*s)/2;
   }else{it.x=o.x+x;it.y=o.y+y;guides=snapItem(it,doc)}
   clampItem(it);paint(guides)
  }
  on(pad.onMouseMove,e=>{if(preview)preview.move(point(e));else move(e)});
  on(pad.onMouseRelease,e=>{if(preview){preview.up(point(e));return}if(!drag)return;move(e);drag=null;save();refresh()});
  function valid(n){
   return n&&n.version===1&&Number.isInteger(n.theme)&&themes[n.theme]&&Array.isArray(n.items)&&n.items.length<=200&&
    (!n.screens||Array.isArray(n.screens)&&n.screens.length===(n.flow?5:2)&&n.screens.every(s=>typeof s==='string'))&&
    n.items.every(o=>(o.links==null||Array.isArray(o.links)&&o.links.every(l=>l&&typeof l.target==="string"&&typeof l.kind==="string"))&&types.includes(o.type)&&typeof o.label==='string'&&typeof o.id==='string'&&[o.x,o.y,o.w,o.h,o.rotation,o.value].every(Number.isFinite)&&o.w>0&&o.h>0&&o.w<=360&&o.h<=640&&Number.isInteger(o.screen)&&o.screen>=0&&o.screen<(n.flow?5:2)&&(!o.png||/^[a-zA-Z0-9+/=]+$/.test(o.png)))
  }
  function paint(guides={},fx){
   const width=widths[phone];pad.setFixedWidth(width);
   const view=preview?preview.doc:fx?{...doc,items:doc.items.map(o=>o===current()?{...o,fx}:o)}:doc;
   render(pad,canvas(view,{width:width*2,height:height*2,screen:preview?preview.screen:screen,selected,preview:!!preview||!!fx,guides}),'preview');
  }
  function refresh(){
   painting=true;
   try{
    home.w.visible=page==='home';body.w.visible=inEditor();
    if(!inEditor())gallery();
    else{
     labelItems(doc);if(page==='links'&&selected!==linkOwner)beginLink();
     if(!preview&&(page==='doctor'||page==='create'))entries=scan(project);
     issues=inspect(doc).concat(inspectLinks(doc,entries).map(message=>({message,id:message.match(/\[([^\]]+)\]/)?.[1],fixable:false})));
     if(issue>=issues.length)issue=0;
     const t=themes[doc.theme];
     if(baseColor!==doc.theme){
      const chips=(a,h)=>'<svg xmlns="http://www.w3.org/2000/svg" width="420" height="'+h+'">'+a.map((c,i)=>'<rect x="'+(i*420/a.length+2)+'" y="1" width="'+(420/a.length-4)+'" height="'+(h-2)+'" rx="7" fill="'+c+'"/>').join('')+'</svg>';
      render(palette,chips([t.bg,t.panel,t.secondary,t.accent,t.ink],28),'palette');
      render(swatches,chips([t.accent,...colors.slice(1)],50),'chips');baseColor=doc.theme;
     }
     paint()
    }
    bindings.forEach(fn=>fn());
   }finally{painting=false}
  }
  on(root.onClose,stop);
  safe(()=>{
   const old=project.projectDirectory.appended('UIStudio.json');
   if(fs.exists(path)||fs.exists(old)){
    const f=JSON.parse(fs.readFile(fs.exists(path)?path:old));
    if(valid(f.doc)){doc=f.doc;screen=f.screen||0;selected=f.selected;lastSaved=true;pro=!!f.pro;advanced=pro;focus()}
   }
  });
  refresh();return root;
 }
}

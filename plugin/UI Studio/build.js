import {labelItems,uniqueBuild,projectName} from './names.js';
import {scan,inspectLinks} from './connect.js';
import {nativeAsset,bindNative} from './native.js';
import * as Ui from 'LensStudio:Ui';
import * as fs from 'LensStudio:FileSystem';
import {widget,themes} from './visual.js';
import {runtime} from './source.js';
import {exportPackage} from './pack.js';

export async function build(system,project,temp,doc,pack,note){
 const mgr=project.assetManager, name=uniqueBuild(project,doc);labelItems(doc);
 const importAsset=async p=>{
  const r=await mgr.importExternalFileAsync(p,new Editor.Path(''),Editor.Model.ResultType.Packed);
  if(!r||!r.primary)throw Error('Import failed '+p.toString());
  return r.primary;
 };
 const entries=scan(project),problems=inspectLinks(doc,entries);
 if(problems.length)throw Error(problems[0]);
 const links=doc.items.flatMap(i=>i.links||[]);
 const needsBus=doc.shooter||links.some(l=>['listen','trigger'].includes(l.kind));
 const asset=needsBus?await nativeAsset(project):null;
 const refs=entries.filter(e=>links.some(l=>l.target===e.key&&l.kind===e.kind));
 if(pack&&refs.length)throw Error('Scene references cannot travel. Use named triggers or add to scene.');
 const prior=project.scene.rootSceneObjects.filter(o=>o.enabled&&(/^UIStudio_\d+$/.test(o.name)||o.name.startsWith('UI Studio - ')&&o.getComponents('ScriptComponent').some(c=>c.scriptAsset&&/ Controller(\.js)?$/.test(c.scriptAsset.name))));
 note('Preparing the UI material');
 const path=new Editor.Model.SourcePath(new Editor.Path(''),Editor.Model.SourceRootDirectory.Assets);
 let mat=mgr.assets.find(a=>a.name==='UI Surface'&&a.type==='Material');
 if(!mat){
  const graph=await importAsset(new Editor.Path(import.meta.resolve('LensStudio:Resources')).appended('flat.graphShader'));
  mat=mgr.createNativeAsset('Material','UI Surface',path);
  const pass=mat.addPass(graph);
  pass.defines=[...pass.defines,'ENABLE_BASE_TEX'];
  pass.depthTest=false;pass.depthWrite=false;pass.blendMode=Editor.Assets.BlendMode.Normal;
 }
 const data=JSON.parse(JSON.stringify(doc));data.palette=themes[doc.theme];
 data.nativeRelay=!!doc.shooter;
 const types={behavior:'Component.ScriptComponent',function:'Component.ScriptComponent',object:'SceneObject',sound:'Component.AudioComponent'};
 const art=[],inputs=refs.map(e=>'// @input '+types[e.kind]+' '+e.key),cache=new Map();
 let rangeArt;
 if(doc.shooter){
  const p=temp.appended(name+' Backdrop.png'),v=temp.appended('Range.svg');
  const lines=Array.from({length:29},(_,n)=>'<path d="M0 '+n*48+'h720 M'+n*48+' 0v1280" stroke="#224153" stroke-width="1"/>').join('');
  fs.writeFile(v,'<svg xmlns="http://www.w3.org/2000/svg" width="720" height="1280"><defs><radialGradient id="a"><stop stop-color="#163248"/><stop offset="1" stop-color="#07121f"/></radialGradient></defs><rect width="720" height="1280" fill="url(#a)"/>'+lines+'<g fill="none" stroke="#255367" stroke-width="2"><circle cx="360" cy="540" r="174"/><circle cx="360" cy="540" r="302"/><path d="M360 180v720M0 540h720"/></g><path d="M0 85h185l22 22h306l22-22h185M0 1165h185l22-22h306l22 22h185" fill="none" stroke="#3c8494" stroke-width="3"/></svg>');
  new Ui.Pixmap(v).save(p);
  rangeArt=await importAsset(p);inputs.push('// @input Asset.Texture rangeArt');
 }
 for(let i=0;i<data.items.length;i++){
  const it=data.items[i];note('Building '+(i+1)+' / '+data.items.length+'   '+it.type);
  if(it.type==='text')continue;
  const key=it.png||widget(it,data.palette);
  inputs.push('// @input Asset.Texture art'+i+' {"label":"'+it.uiName+'"}');
  if(cache.has(key)){art[i]=cache.get(key);delete it.png;continue}
  const p=temp.appended(name+' - '+it.uiName+'.png');
  if(it.png){fs.writeFile(p,Base64.decode(it.png));delete it.png}
  else{
   const svg=temp.appended('shape'+i+'.svg');
   const pixel=v=>Math.max(12,Math.round(v/2)*2);
   fs.writeFile(svg,key.replace(/width="[^"]*" height="[^"]*"/,'width="'+pixel(it.w)+'" height="'+pixel(it.h)+'"'));
   new Ui.Pixmap(svg).save(p);
  }
  art[i]=await importAsset(p);cache.set(key,art[i]);
 }
 note('Connecting touch actions');
 const source=temp.appended(name+' Controller.js');
 fs.writeFile(source,inputs.join('\n')+'\n'+runtime.replace('__DESIGN__',()=>JSON.stringify(data)));
 const script=await importAsset(source);
 const root=project.scene.createSceneObject('UI Studio - '+name);
 try{
  if(doc.shooter){
   bindNative(root,asset,'UI.Press','Weapon.Start');
   bindNative(root,asset,'UI.Release','Weapon.Stop');
   bindNative(root,asset,'Weapon.Shot','');
  }else if(asset)bindNative(root,asset,'UI.Test','');
  const c=root.addComponent('ScriptComponent');c.scriptAsset=script;c.uiMaterial=mat;
  if(rangeArt)c.rangeArt=rangeArt;
  refs.forEach(e=>{c[e.key]=e.ref});
  art.forEach((a,i)=>c['art'+i]=a);
  if(pack){
   note('Packaging the HUD');
   const folder=project.projectDirectory.appended('UI Exports');
   if(!fs.exists(folder))fs.createDir(folder,{recursive:true});
   let id=projectName(doc),v=2;
   while(fs.exists(folder.appended(id+'.lspkg')))id=projectName(doc)+' '+v++;
   await exportPackage(project,root,folder.appended(id+'.lspkg'),system,id);
  }
  if(pack)root.enabled=false;else prior.forEach(o=>o.enabled=false);
 }catch(e){root.enabled=false;throw e}
}

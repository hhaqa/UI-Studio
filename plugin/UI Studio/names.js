export function clean(s){
 return String(s||'').replace(/\b[0-9]{5,}\b/g,'').replace(/[^a-z0-9 ]+/gi,' ').trim().replace(/\s+/g,' ').slice(0,29).trim().toLowerCase().replace(/\b[a-z]/g,c=>c.toUpperCase());
}
export const projectName=doc=>doc.shooter?'Pulse Range':clean(doc.name)||'Custom Layout';
export function labelItems(doc){
 const used=new Set(),roles={score:'Score Counter',health:'Shield Meter',aim:'Aim Stick',target:'Target Drone',bullet:'Energy Bolt',fire:'Fire Button',reload:'Reload Button',reticle:'Crosshair',hint:'Training Tip',badge:'Range Emblem',ammo:'Ammo Counter'};
 for(const i of doc.items){
  const text=clean(i.label),type=clean(i.type);
  let base=roles[i.role]||({timer:'Round Timer',score:'Final Score',joystick:'Control Stick'})[i.type]||(i.type==='text'?(text||'Caption'):((text&&text!==type?text+' ':'')+type));
  if(i.screen===4&&i.type==='score')base='Final Score';
  let name=base,k=2;while(used.has(name))name=base+' '+k++;
  used.add(name);i.uiName=name;
 }
}
export function uniqueBuild(project,doc){
 const base=projectName(doc)+(doc.liveCheck?' Test':'');
 const used=new Set([...project.assetManager.assets,...project.scene.rootSceneObjects].map(a=>a.name.replace(/\.js$/,'').replace(/ Controller$/,'').replace(/^UI Studio - /,'')));
 let name=base,k=2;while(used.has(name))name=base+' '+k++;
 return name;
}

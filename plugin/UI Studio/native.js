import * as Utils from 'LensStudio:Utils@1.0.js';
import * as fs from 'LensStudio:FileSystem';
export async function nativeAsset(project){
 const manager=project.assetManager;
 const existing=manager.assets.find(a=>/^Behavior(\.js)?$/.test(a.name)&&/Script/.test(a.type));
 if(existing)return existing;
 const suffix='JsPlugins/HelperScriptsRegistry/Assets/Scripts/Resources/Behavior.lsc';
 const paths=[import.meta.resolve('LensStudio:Resources')+'/../'+suffix,'/Applications/Lens Studio.app/Contents/'+suffix];
 for(const p of paths){
  const source=new Editor.Path(p);
  if(fs.exists(source))return await Utils.findOrCreateAsync(manager,p,new Editor.Path('../Packages'));
 }
 throw Error('Add Scripts > Behavior in Scene Hierarchy, then retry.');
}
export function bindNative(root,asset,from,to){
 const component=root.addComponent('ScriptComponent');
 component.scriptAsset=asset;
 component.triggeringEventType='onCustomTrigger';
 component.onCustomTriggerTriggerName=from;
 component.responseType=to?'sendCustomTrigger':'printMessage';
 if(to)component.sendCustomTriggerTriggerName=to;
 else component.printMessageText='UI Studio | '+from;
 if(component.onCustomTriggerTriggerName!==from)throw Error('Check the installed Behavior component');
 return component;
}

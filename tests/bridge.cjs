const fs=require("node:fs"),vm=require("node:vm"),path=require("node:path"),assert=require("node:assert/strict");
const box={global:{}};
vm.runInNewContext(fs.readFileSync(path.join(__dirname,"../runtime/bridge.js"),"utf8").replace("export function","function"),box);
const received=[],logs=[],calls=[],subscriptions=new Map();
const sender={id:"c1",links:[]},listener={id:"c2",links:[]};
function add(item,event,kind,target,method) { item.links.push({event,kind,target,method}); }
add(sender,"down","trigger","Weapon.FireStart");
add(sender,"down","trigger","Weapon.FireStart","ignored");
add(listener,"","listen","Weapon.FireStart","activate");
add(listener,"change","listen","Weapon.FireStart","activate");
add(listener,"tap","trigger","Weapon.FireStart");
for (const e of ["Shot","Hit","Empty","Reload","Dead"]) add(sender,e,"function","weapon","notify");
add(sender,"up","function","weapon","stop");
add(sender,"hold","behavior","native");
add(sender,"tap","object","obj","toggle");
add(sender,"change","sound","speaker","play");
add(sender,"end","sound","speaker","stop");
const script={weapon:{notify(v){assert.equal(this,script.weapon);calls.push(v)},api:{stop(v){calls.push(v)}}},
    native:{api:{trigger(){calls.push("native")}}},obj:{enabled:true},speaker:{play(n){calls.push(n)},stop(b){calls.push(b)}}};
const bridge=box.makeBridge(script,{items:[sender,listener]},s=>logs.push(s),(i,m)=>{
    received.push([i.id,m]);bridge.emit(i,"tap");bridge.emit(sender,"down");
});
bridge.init();bridge.init();
assert.equal(bridge.emit(sender,"down"),0);
assert.equal(logs.length,2);
box.global.behaviorSystem={
    addCustomTriggerResponse(name,f){assert.equal(subscriptions.has(name),false); subscriptions.set(name,f)},
    removeCustomTriggerResponse(name,f){assert.equal(subscriptions.get(name),f);subscriptions.delete(name)},
    sendCustomTrigger(name){subscriptions.get(name)()}
};
bridge.init();bridge.init();
assert.equal(subscriptions.size,1);
assert.equal(bridge.emit(sender,"down"),1);
assert.deepEqual(received,[["c2","activate"]]);
const callback=subscriptions.get("Weapon.FireStart");
callback();assert.equal(received.length,2);
for(const e of ["Shot","Hit","Empty","Reload","Dead","up","hold","hold","tap","change","end"])
    assert.equal(bridge.emit(sender,e,e),1);
assert.deepEqual(calls,["Shot","Hit","Empty","Reload","Dead","up","native","native",1,false]);
assert.equal(script.obj.enabled,false);
add(sender,"bad","function","weapon","constructor");
add(sender,"bad","object","notHere","toggle");
add(sender,"bad","behavior","broken");
script.broken={api:{trigger(){throw Error("unavailable")}}};
add(sender,"bad","object","obj","enable");
for(let j=0;j<10;j++)assert.equal(bridge.emit(sender,"bad"),1);
assert.equal(script.obj.enabled,true);
assert.equal(logs.length,5);
bridge.dispose();bridge.dispose();
assert.equal(subscriptions.size,0);
callback();assert.equal(received.length,2);assert.equal(bridge.emit(sender,"tap"),0);
console.log("Behavior bridge mock passed: send, receive, cycles, duplicate suppression, late init, native API, data, audio, objects, teardown.");

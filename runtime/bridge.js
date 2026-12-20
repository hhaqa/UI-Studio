// Bundled into generated Lens scripts. One bridge owns all listeners for one HUD.
export function makeBridge(script, doc, log, onReceive) {
    var listeners = [], warned = Object.create(null), active = true;
    var depth = 0, visited = null;
    function warn(message) {
        if (!warned[message]) {
            warned[message] = true;
            if (typeof log === "function") log("UI Studio | " + message);
        }
    }
    function bus() {
        return typeof global !== "undefined" && global.behaviorSystem;
    }
    function valid(name) {
        return typeof name === "string" && /^[A-Za-z_$][A-Za-z0-9_$]*$/.test(name) &&
            !(name in Object.prototype) && name.indexOf("__") !== 0;
    }
    function enter() {
        if (!depth) visited = Object.create(null);
        depth++;
    }
    function leave() {
        if (!--depth) visited = null;
    }
    function key(item, event, link) {
        var kind = link.kind;
        return JSON.stringify([item.id,event,kind,link.target,
            kind === "behavior" || kind === "trigger" ? "" : link.method || ""]);
    }
    function once(id, action, description) {
        if (!active || visited[id]) return 0;
        if (depth > 32) { warn("Connection loop stopped"); return 0; }
        visited[id] = true;
        try {
            if (action() !== false) return 1;
            warn("Check connection " + description);
        } catch (error) {
            warn("Connection failed " + description + " (" + String(error) + ")");
        }
        return 0;
    }
    function dispatch(link, value) {
        var name = link.target, method = link.method, system, ref, receiver;
        if (typeof name !== "string" || !name.trim()) return false;
        if (link.kind === "trigger") {
            system = bus();
            if (!system || typeof system.sendCustomTrigger !== "function") return false;
            system.sendCustomTrigger(name);
            return true;
        }
        if (!valid(name)) return false;
        ref = script[name];
        if (!ref || (typeof isNull === "function" && isNull(ref))) return false;
        switch (link.kind) {
        case "behavior":
            if (!ref.api || typeof ref.api.trigger !== "function") return false;
            ref.api.trigger();
            return true;
        case "function":
            if (!valid(method)) return false;
            receiver = typeof ref[method] === "function" ? ref : ref.api;
            if (!receiver || typeof receiver[method] !== "function") return false;
            receiver[method](value);
            return true;
        case "object":
            if (typeof ref.enabled !== "boolean" || ["enable","disable","toggle"].indexOf(method) < 0) return false;
            ref.enabled = method === "toggle" ? !ref.enabled : method === "enable";
            return true;
        case "sound":
            if (method === "play") ref.play(1);
            else if (method === "stop") ref.stop(false);
            else return false;
            return true;
        default: return false;
        }
    }
    function emit(item, event, value) {
        if (!active || !item || !Array.isArray(item.links) || !item.links.length) return 0;
        var count = 0;
        enter();
        try {
            item.links.forEach(function (link) {
                if (!link || link.kind === "listen" || link.event !== event) return;
                if(link.filter==='positive'&&!(value>0)||link.filter==='zero'&&value!==0||link.filter==='playing'&&(!script.getUIScreen||script.getUIScreen()!==0))return;
                count += once(key(item,event,link), function () {
                    return dispatch(link,value);
                }, item.id + " / " + event + " / " + link.target);
            });
        } finally { leave(); }
        return count;
    }
    function subscribe(item, link) {
        var system = bus(), name = link.target, method = link.method;
        var id = key(item,"listen",link);
        if (listeners.some(function (entry) { return entry.id === id; })) return;
        if (typeof name !== "string" || !name.trim() || ["show","hide","toggle","activate"].indexOf(method) < 0 ||
                typeof onReceive !== "function" || !system ||
                typeof system.addCustomTriggerResponse !== "function" ||
                typeof system.removeCustomTriggerResponse !== "function") {
            warn("Check Behavior listener " + item.id + " / " + name);
            return;
        }
        function receive() {
            if (!active) return;
            enter();
            try {
                once(id, function () { onReceive(item,method); }, item.id + " / " + name);
            } finally { leave(); }
        }
        try {
            system.addCustomTriggerResponse(name,receive);
            listeners.push({id:id,system:system,name:name,receive:receive});
        } catch (error) { warn("Could not listen for " + name + " (" + String(error) + ")"); }
    }
    function init() {
        if (!active) return;
        doc.items.forEach(function (item) {
            if (!Array.isArray(item.links)) return;
            item.links.forEach(function (link) {
                if (link && link.kind === "listen") subscribe(item,link);
            });
        });
    }
    function dispose() {
        active = false;
        listeners.forEach(function (entry) {
            try { entry.system.removeCustomTriggerResponse(entry.name,entry.receive); }
            catch (error) { warn("Failed to release " + entry.name); }
        });
        listeners = [];
    }
    return {init:init,emit:emit,dispose:dispose};
}

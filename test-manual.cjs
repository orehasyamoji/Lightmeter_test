const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const {exposureDifference:diff,signedEV}=require('./app.js');
assert.equal(diff(100,8,1/250,200,8,1/250),1);
assert.equal(diff(100,8,1/250,200,8,1/500),0);
assert.equal(diff(100,8,1/250,100,8,1/500),-1);
assert.equal(signedEV(diff(100,8,1/250,200,5.6,1/250)),'+2.0');
assert.equal(signedEV(-0.001),'0.0');
assert.throws(()=>diff(0,8,1/250,200,8,1/250));
const html=fs.readFileSync(__dirname+'/index.html','utf8'),js=fs.readFileSync(__dirname+'/app.js','utf8');
const ids=[...html.matchAll(/id="([^"]+)"/g)].map(x=>x[1]);
const nodes={};class Element {
 constructor(){this.children=[];this.style={};this.classList={toggle:(k,v)=>{this[k]=v}};this.hidden=false;this.value='';this.textContent='';this.listeners={};}
 replaceChildren(...a){this.children=a}append(...a){this.children.push(...a)}setAttribute(){}
 addEventListener(k,fn){this.listeners[k]=fn}
 dispatchEvent(e){this['on'+e.type]?.();this.listeners[e.type]?.()}
 get selectedIndex(){return this.children.findIndex(o=>String(o.value)===String(this.value))}
 set selectedIndex(i){this.value=this.children[i]?.value}
 get options(){return this.children}
}
for(const id of ids)nodes[id]=new Element();
const old={rolls:[{id:'r',brand:'Kodak Gold 200',iso:200,nextFrame:2,shots:[{id:'old',frame:1,at:'2026-12-01T00:00:00Z',iso:200,f:8,ss:1/500,ev:0,reference:{iso:100,f:8,ss:1/250}}]}],activeRoll:'r',inputs:{refIso:100,refF:8,refSs:1/250,filmF:8,filmSs:1/250,mode:'ap',ev:0}};
let persisted=structuredClone(old);
const db={transaction(){const t={objectStore(){return {get(){const req={result:structuredClone(persisted)};setImmediate(()=>req.onsuccess());return req},put(v){persisted=structuredClone(v);setImmediate(()=>t.oncomplete())}}}};return t}};
const context={document:{getElementById:id=>{assert(nodes[id],id);return nodes[id]},createElement:()=>new Element(),addEventListener(){},querySelectorAll:()=>[]},navigator:{},indexedDB:{open(){const r={result:db};setImmediate(()=>r.onsuccess());return r}},crypto:require('node:crypto').webcrypto,structuredClone,Date,Math,Number,Set,Promise,Event:class{constructor(type){this.type=type}},setTimeout,clearTimeout,console};
vm.createContext(context);vm.runInContext(js.replace('init().catch(error=>','globalThis.testValidBackup=validBackup;init().catch(error=>'),context);
(async()=>{const wait=()=>new Promise(r=>setTimeout(r,30));await wait();
 assert.equal(nodes.ev.textContent,'+1.0 EV');assert.ok(context.testValidBackup(old));
 nodes.ssPlus.onclick();assert.equal(nodes.ev.textContent,'0.0 EV');assert.equal(+nodes.filmF.value,8);
 nodes.fPlus.onclick();assert.equal(nodes.ev.textContent,'-0.9 EV');assert.equal(+nodes.filmSs.value,1/500);
 nodes.fMinus.onclick();assert.equal(nodes.ev.textContent,'0.0 EV');await wait();
 assert.equal(persisted.rolls[0].shots.length,2);assert.equal(persisted.rolls[0].shots[1].deltaEv,0);assert.deepEqual(persisted.rolls[0].shots[0],old.rolls[0].shots[0]);
 nodes.refIso.value='200';nodes.refIso.listeners.input();assert.equal(nodes.ev.textContent,'-1.0 EV');assert.equal(+nodes.filmSs.value,1/500);await wait();
 assert.equal(persisted.rolls[0].shots[1].deltaEv,-1);assert.equal(nodes.saveDot.saved,true);assert.ok(context.testValidBackup(persisted));const extreme=structuredClone(persisted);extreme.rolls[0].shots[1].deltaEv=12;assert.ok(context.testValidBackup(extreme));
 assert.ok(nodes.evRows.children.some(x=>x.className.includes('selected')));
 assert.ok(html.indexOf('meter-card')<html.indexOf('film-controls'));
 console.log('PASS: 6 numeric cases, manual controls, instantaneous reference update, zero EV autosave, grouping, old record preservation, EV highlight, UI order (mock DOM/IndexedDB).');
})().catch(e=>{console.error(e);process.exitCode=1});

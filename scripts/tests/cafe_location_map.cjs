const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const createMap=require('../../prototype/cafe-location-map.js'),M=require('../../prototype/cafe-setup-model.js');
test('map point is optional for old profiles and strictly validated when present',()=>{
 const x=M.blank();x.address='Fixture café';assert(M.valid(x));
 for(const location of [null,{pin:[-73.99,40.68],confirmed:false},{pin:[-73.99,40.68],confirmed:true}])assert(M.valid({...x,location}));
 for(const location of [{pin:[181,40.68],confirmed:true},{pin:[-73.99,91],confirmed:true},{pin:[NaN,40.68],confirmed:true},{pin:[-73.99,40.68,2],confirmed:true},{pin:['-73.99',40.68],confirmed:true},{pin:[-73.99,40.68],confirmed:'yes'},{pin:[-73.99,40.68],confirmed:true,extra:'bad'}])assert(!M.valid({...x,location}));
});
test('map commits deliberate points, ignores stale events after removal and handles provider failure',()=>{
 let native,ready=0,failed=0;const moved=[];
 class Map{constructor(options){native=this;this.handlers={};this.center={lng:options.center[0],lat:options.center[1]};this.options=options;}on(event,fn){this.handlers[event]=fn;}addControl(){}getCenter(){return this.center;}jumpTo({center}){this.center={lng:center[0],lat:center[1]};this.handlers.moveend?.();}remove(){this.removed=true;}}
 const args={target:{},provider:{Map,NavigationControl:class{}},token:'pk.fixture',point:[-73.99,40.68],onMove:p=>moved.push(p),onReady:()=>ready++,onError:()=>failed++};
 const api=createMap(args);assert.equal(ready,0);assert.equal(moved.length,0);native.handlers.load();assert.equal(ready,1);
 api.show([-73.991,40.681]);assert.deepEqual(moved,[[-73.991,40.681]]);native.handlers.moveend();assert.equal(moved.length,1);
 native.handlers.click({lngLat:{lng:-73.992,lat:40.682}});assert.deepEqual(moved.at(-1),[-73.992,40.682]);
 native.handlers.error({error:{status:403}});assert.equal(failed,1);assert.equal(api.available,false);
 api.destroy();native.handlers.load();native.handlers.moveend();assert.equal(ready,1);assert.equal(moved.length,2);assert(native.removed);
 createMap({...args,provider:null});assert.equal(failed,2);
 createMap({...args,provider:{Map:class{constructor(){throw Error('No WebGL');}}}});assert.equal(failed,3);
});
function controller(data){
 const nodes=new Map(),listeners={},storage=new Map([['site-selector-cafe-setup-session-v1',JSON.stringify({scope:'offline',data,entrySeen:true})]]),maps=[];
 const get=s=>{if(!nodes.has(s))nodes.set(s,{textContent:'',innerHTML:'',disabled:false,focus(){},querySelectorAll(){return []}});return nodes.get(s);};
 const shell={hidden:false,innerHTML:'',querySelector:get,replaceChildren(){this.innerHTML=''},addEventListener:(n,fn)=>(listeners[n]??=[]).push(fn)};
 const window={cafeSetupModel:M,createCafeLocationMap:options=>{const map={options,available:true,removed:false,show:pin=>options.onMove([...pin]),destroy(){this.removed=true;}};maps.push(map);return map;}};
 const document={documentElement:{dataset:{}},body:{children:[shell],style:{}},getElementById:id=>id==='cafe-setup'?shell:null,querySelector:()=>null,addEventListener(){}};
 const context=vm.createContext({window,document,rentScenario:{shopValues:()=>({})},discoveryCorridors:[['Fixture St','A','B',-73.99,40.68]],sessionStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k)},requestAnimationFrame(){}});
 vm.runInContext(fs.readFileSync('prototype/cafe-setup-model.js','utf8'),context);window.cafeSetupModel=context.cafeSetupModel;
 vm.runInContext(fs.readFileSync('prototype/cafe-setup.js','utf8'),context);
 const click=dataset=>listeners.click.forEach(fn=>fn({preventDefault(){},target:{closest:selector=>selector==='button'?{dataset}:null}}));
 return {window,shell,get,maps,storage,click,changeAddress:value=>listeners.input.forEach(fn=>fn({target:{id:'setup-address',value}})),snapshot:()=>JSON.parse(JSON.stringify(window.cafeSetup.snapshot()))};
}
test('confirmation retains a separate point across navigation/reload; edits invalidate it without losing money',()=>{
 const data=M.blank();data.address='Fixture café';data.money.sales=30000;data.origin='Fixture St|A|B|-73.99|40.68';
 const a=controller(data);a.window.cafeSetup.open();a.click({edit:'location'});const map=a.maps.at(-1);assert.deepEqual(Array.from(map.options.point),[-73.99,40.68]);
 map.options.onReady();assert.equal(a.snapshot().origin,data.origin);assert.equal(a.snapshot().location.confirmed,false);
 a.click({action:'confirm-location'});assert(a.snapshot().location.confirmed);assert.match(a.get('#setup-location-status').textContent,/confirmed/);
 a.click({action:'next'});assert(map.removed);assert.match(a.shell.innerHTML,/<dt>Map location<\/dt><dd>Confirmed<\/dd>/);assert.equal(a.snapshot().money.sales,30000);
 const restored=controller(a.snapshot());restored.window.cafeSetup.open();restored.click({edit:'location'});assert.deepEqual(Array.from(restored.maps.at(-1).options.point),[-73.99,40.68]);
 restored.maps.at(-1).options.onReady();restored.changeAddress('Different fixture café');assert(!restored.snapshot().location.confirmed);assert.equal(restored.snapshot().origin,'');
 restored.maps.at(-1).options.onMove([-73.991,40.681]);assert(!restored.snapshot().location.confirmed);restored.click({action:'confirm-location'});assert(restored.snapshot().location.confirmed);
 restored.maps.at(-1).options.onError();restored.changeAddress('One more fixture');restored.click({action:'confirm-location'});assert(!restored.snapshot().location.confirmed);assert(restored.get('[data-action="confirm-location"]').disabled);
 restored.window.endCafeSetupSession();assert(restored.maps.at(-1).removed);assert.equal(restored.snapshot().address,'');
});

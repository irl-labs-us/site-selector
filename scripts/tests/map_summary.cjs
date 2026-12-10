const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const model=require('../../prototype/map-discovery-model.js');
function app(){
 const handlers={},layers={open:true,querySelector:()=>({focus(){}})},ctx={window:{},areaExplorer:{refresh(){}},document:{addEventListener(n,f){(handlers[n]??=[]).push(f)}},$:id=>id==='map-layers'?layers:null,mapDiscoveryModel:model,neighborhoodBoundaries:{features:[]},cafeBlocks:{rows:[]},cafeModel:{field:{inputs:0},input:{weekdayTrafficContext:0,weekendTrafficContext:1,incomeMedianD5:2,transitWalkMinutesContext:3}},esc:s=>String(s),num:(v,n=0)=>Number(v).toLocaleString('en-US',{maximumFractionDigits:n}),displayedRadiusRecommendations:r=>r.recommendations,savedBlockId:()=>null};
 vm.createContext(ctx);vm.runInContext(fs.readFileSync('prototype/cafe-detail.js','utf8'),ctx);vm.runInContext(fs.readFileSync('prototype/map-experience.js','utf8'),ctx);
 return {ctx,layers,pointer:inside=>handlers.pointerdown.forEach(f=>f({target:{closest:s=>inside&&s==='#map-layers'?layers:null}}))};
}
test('summary includes four source inputs, time window and honest missing values',()=>{
 const {ctx}=app();ctx.inputs=[0,123,95000,4.5];
 const html=vm.runInContext(`mapExperience.cards({recommendations:[{id:'test',name:'Street',bounds:['A','B'],cafe:{inputs}}]})`,ctx);
 for(const text of ['Weekday ped/hr','Weekend ped/hr','Area median income','Subway walk','8–9 a.m.','<dd>0</dd>','$95,000','4.5 min'])assert(html.includes(text));
 ctx.inputs=[null,undefined,null,null];const missing=vm.runInContext(`mapExperience.cards({recommendations:[{id:'test',name:'Street',bounds:['A','B'],cafe:{inputs}}]})`,ctx);assert.equal((missing.match(/<dd>Missing<\/dd>/g)||[]).length,4);
});
test('pointer capture closes Layers outside; inside interaction keeps it open',()=>{
 const {layers,pointer}=app();pointer(true);assert(layers.open);pointer(false);assert(!layers.open);
});

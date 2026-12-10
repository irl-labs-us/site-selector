const {test}=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const M=require('../../prototype/map-recommendations-model.js');
const block=id=>({id,pin:[100,100],cafe:{line:[[-74,40.7],[-73.9,40.7]]}});
const blocks=['a','b','c'].map(block),rows=['a','c'].map(id=>({candidate:{id},assessed:['sales'],signature:'sales:assessed'}));
test('comparison assigns each stretch exactly one category and never changes membership by geometry or row order',()=>{
 const out=M.compare([...blocks,blocks[0]],rows,[blocks[1],blocks[2]]);
 assert.deepEqual(out.map(x=>[x.block.id,x.kind]),[['a','personal'],['b','model'],['c','both']]);
 assert.equal(out[2].block,blocks[2]); // Complete crossing line survives even with a distant midpoint.
 assert.deepEqual(M.compare(blocks,rows,[blocks[1],blocks[2]],{personal:false}).map(x=>[x.block.id,x.kind]),[['b','model'],['c','model']]);
 assert.deepEqual(M.compare(blocks,rows,[blocks[1],blocks[2]],{model:false}).map(x=>[x.block.id,x.kind]),[['a','personal'],['c','personal']]);
 assert.deepEqual(M.compare(blocks,rows,blocks,{personal:false,model:false}),[]);
});
function controller(){
 const events={},groups=[],vectors=[],map={},classes=new Set();let legacyRemoved=0;
 class Group{
  constructor(){this.layers=[];groups.push(this)}addLayer(l){this.layers.push(l)}
  addTo(m){this.map=m;return this}remove(){this.removed=true;return this}
 }
 const window={mapRecommendationsModel:M,cafeOpportunities:{mapSnapshot:()=>({profile:{goals:['sales']},result:{groups:[rows],rows}})},addEventListener(){}};
 const ctx={window,document:{body:{classList:{remove:c=>classes.delete(c),toggle:(c,on)=>on?classes.add(c):classes.delete(c)}},querySelector:()=>null,addEventListener:(n,f)=>(events[n]??=[]).push(f)},$:()=>null,
  areaExplorer:{snapshot:()=>({settings:{band:'all'}}),previewMapFilters:(c,w)=>w.context?[blocks[1],blocks[2]]:blocks},
  cafeModel:{defaults:()=>({})},radiusSearch:{result:{},cafeWeights:{context:true}},view:'Discovery',browseMap:map,
  cafeLineLayer:{remove(){legacyRemoved++}},esc:String,
  ResizeObserver:class{observe(){}disconnect(){}},L:{layerGroup:()=>new Group(),polyline:(line,style)=>{const v={line,style,on(){return this},addTo(g){g.addLayer(this);return this}};vectors.push(v);return v;}}
 };
 vm.createContext(ctx);vm.runInContext(fs.readFileSync('prototype/map-recommendations.js','utf8'),ctx);
 return {ctx,events,groups,vectors,classes,get legacyRemoved(){return legacyRemoved}};
}
test('one combined renderer keeps stable geometry/colors across pan and zoom notifications',()=>{
 const x=controller();assert.equal(x.groups.length,1);assert.equal(x.legacyRemoved,1);
 assert.deepEqual(x.groups[0].layers.map(v=>v.style.color),['#245f98','#225849','#7a5195']);
 for(let i=0;i<12;i++)x.ctx.window.mapRecommendations.drawComparison();
 assert.equal(x.groups.length,1);assert.equal(x.vectors.length,3);assert(!x.groups[0].removed);
 assert.equal(x.ctx.cafeLineLayer,null);
});
test('layer toggles reclassify overlap atomically, and ending the session stops rendering',()=>{
 const x=controller(),toggle=(selector,checked)=>x.events.change.forEach(f=>f({target:{matches:s=>s===selector,checked}}));
 toggle('[data-owner-recommendations]',false);
 assert.equal(x.groups.length,2);assert(x.groups[0].removed);assert.equal(x.groups[1].layers.length,2);
 assert(x.groups[1].layers.every(v=>v.style.color==='#225849'));
 toggle('[data-owner-model-context]',false);assert.equal(x.groups.at(-1).layers.length,0);assert(x.classes.has('owner-model-hidden'));
 x.ctx.window.endCafeSetupSession();const n=x.groups.length;x.ctx.window.mapRecommendations.drawComparison();assert.equal(x.groups.length,n);assert(x.groups.at(-1).removed);assert(!x.classes.has('owner-model-hidden'));
});
test('new search results replace both ranking memberships while ordinary map movement reuses the layer',()=>{
 const x=controller();
 x.ctx.window.cafeOpportunities.mapSnapshot=()=>({profile:{goals:['sales']},result:{groups:[[rows[0]]],rows:[rows[0]]}});
 x.ctx.areaExplorer.previewMapFilters=(c,w)=>w.context?[blocks[1]]:blocks;
 x.ctx.radiusSearch.result={newSearch:true};x.ctx.window.mapRecommendations.drawComparison();
 assert.equal(x.groups.length,2);assert(x.groups[0].removed);
 assert.deepEqual(x.groups[1].layers.map(v=>v.style.color),['#245f98','#225849']);
 x.ctx.window.mapRecommendations.drawComparison();assert.equal(x.groups.length,2);
});

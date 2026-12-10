const {test}=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const M=require('../../prototype/map-recommendations-model.js');
const block=id=>({id,name:id,bounds:['First St','Second St'],pin:[100,100],cafe:{line:[[-74,40.7],[-73.9,40.7]]}});
const blocks=['a','b','c'].map(block),rows=['a','c','b'].map((id,i)=>({candidate:{id},assessed:['sales'],signature:'sales:assessed',score:100-i}));
test('model shortlist is the boundary, priorities order only its members',()=>{
 const result={groups:[rows],rows},out=M.shortlist(result,[blocks[1],blocks[2]]);
 assert.deepEqual(out.rows.map(r=>r.candidate.id),['c','b']);
 assert(!out.rows.some(r=>r.candidate.id==='a'));
 assert.equal(result.groups[0][0].candidate.id,'a');
});
test('shortlist retains missing-evidence candidates and model order for ties',()=>{
 const missing=id=>({candidate:{id},assessed:[],signature:'sales:not assessed',score:null});
 const out=M.shortlist({groups:[[missing('a'),missing('b')]],rows:[]},[blocks[1],blocks[0]]);
 assert.deepEqual(out.rows.map(r=>r.candidate.id),['b','a']);
 assert.equal(out.unassessed,2);assert.equal(out.groups.length,0);
 assert.deepEqual(out.contextGroups.flat().map(r=>r.candidate.id),['b','a']);
});
function controller(){
 const events={},groups=[],vectors=[],map={},classes=new Set(),list={setAttribute(){},innerHTML:""};let legacyRemoved=0;
 class Group{
  constructor(){this.layers=[];groups.push(this)}addLayer(l){this.layers.push(l)}
  addTo(m){this.map=m;return this}remove(){this.removed=true;return this}
 }
 const window={cafeSetupModel:{goals:{sales:["Higher sales"]}},mapRecommendationsModel:M,cafeOpportunities:{mapSnapshot:()=>({profile:{goals:['sales']},result:{groups:[rows],rows}})},addEventListener(){}};
 const ctx={window,document:{body:{classList:{remove:c=>classes.delete(c),toggle:(c,on)=>on?classes.add(c):classes.delete(c)}},querySelector:s=>s==='.block-list'?list:null,addEventListener:(n,f)=>(events[n]??=[]).push(f)},$:()=>null,
  areaExplorer:{snapshot:()=>({settings:{band:'all'}}),previewMapFilters:(c,w)=>w.context?[blocks[1],blocks[2]]:blocks},
  cafeModel:{defaults:()=>({})},radiusSearch:{result:{},cafeWeights:{context:true}},view:'Discovery',browseMap:map,
  cafeLineLayer:{remove(){legacyRemoved++}},esc:String,
  savedBlockId:()=>null,ResizeObserver:class{observe(){}disconnect(){}},L:{layerGroup:()=>new Group(),polyline:(line,style)=>{const v={line,style,on(){return this},addTo(g){g.addLayer(this);return this}};vectors.push(v);return v;}}
 };
 vm.createContext(ctx);vm.runInContext(fs.readFileSync('prototype/map-recommendations.js','utf8'),ctx);
 return {ctx,events,groups,vectors,classes,list,get legacyRemoved(){return legacyRemoved}};
}
test('one recommendation renderer keeps shortlist geometry stable across pan and zoom',()=>{
 const x=controller();assert.equal(x.groups.length,1);assert.equal(x.legacyRemoved,1);
 assert.equal(x.groups[0].layers.length,2);assert(x.groups[0].layers.every(v=>v.style.color==='#245f98'));
 for(let i=0;i<12;i++)x.ctx.window.mapRecommendations.drawRecommendations();
 assert.equal(x.groups.length,1);assert.equal(x.vectors.length,2);assert(!x.groups[0].removed);
 assert.equal(x.ctx.cafeLineLayer,null);assert(x.classes.has('owner-model-hidden'));
 assert.deepEqual([...x.list.innerHTML.matchAll(/data-block-id="([^"]+)"/g)].map(m=>m[1]),['c','b']);
 assert.deepEqual(JSON.parse(JSON.stringify(x.groups[0].layers.map(v=>v.line))),[blocks[2],blocks[1]].map(b=>b.cafe.line.map(([lon,lat])=>[lat,lon])));
});
test('recommendation toggle changes only visibility and ending the session stops rendering',()=>{
 const x=controller(),toggle=checked=>x.events.change.forEach(f=>f({target:{matches:s=>s==='[data-owner-recommendations]',checked}}));
 toggle(false);assert.equal(x.groups.length,2);assert(x.groups[0].removed);assert.equal(x.groups[1].layers.length,0);
 toggle(true);assert.equal(x.groups.at(-1).layers.length,2);
 x.ctx.window.endCafeSetupSession();const n=x.groups.length;x.ctx.window.mapRecommendations.drawRecommendations();assert.equal(x.groups.length,n);assert(x.groups.at(-1).removed);assert(!x.classes.has('owner-model-hidden'));
});
test('new search replaces shortlist membership; preview uses draft factors without changing applied state',()=>{
 const x=controller(),original=x.ctx.radiusSearch.cafeWeights;
 x.ctx.areaExplorer.previewMapFilters=(c,w)=>w.draft?[blocks[0]]:w.context?[blocks[1],blocks[2]]:blocks;
 assert.equal(x.ctx.window.mapRecommendations.filterCount({band:'all'},{draft:true}),1);
 assert.equal(x.ctx.radiusSearch.cafeWeights,original);
 assert.equal(x.ctx.window.mapRecommendations.filterCount({band:'all'}),2);
 x.ctx.areaExplorer.previewMapFilters=()=>[blocks[0]];
 x.ctx.radiusSearch.result={newSearch:true};x.ctx.window.mapRecommendations.drawRecommendations();
 assert.equal(x.groups.length,2);assert(x.groups[0].removed);assert.equal(x.groups[1].layers.length,1);
 x.ctx.window.mapRecommendations.drawRecommendations();assert.equal(x.groups.length,2);
});

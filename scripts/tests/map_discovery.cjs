const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const M=require('../../prototype/map-discovery-model.js');
const square=(x,y,s)=>[[x,y],[x+s,y],[x+s,y+s],[x,y+s],[x,y]];
test('true polygon matching includes shared edges, excludes holes, supports multipolygons',()=>{
 const g={type:'MultiPolygon',coordinates:[[square(0,0,10),square(2,2,2)],[square(20,20,2)]]};
 assert(M.contains(g,[1,1]));assert(!M.contains(g,[3,3]));assert(M.contains(g,[2,3]));assert(M.contains(g,[0,5]));assert(M.contains(g,[21,21]));assert(!M.contains(g,[15,15]));
 const at=M.index([{id:'a',geometry:{type:'Polygon',coordinates:[square(0,0,1)]}},{id:'b',geometry:{type:'Polygon',coordinates:[square(1,0,1)]}}]);
 assert.deepEqual(at([1,.5]),['a','b']);assert.deepEqual(at([.5,.5]),['a']);
});
const c={};vm.createContext(c);for(const name of ['neighborhood-boundaries','cafe-blocks'])vm.runInContext(fs.readFileSync('prototype/'+name+'.js','utf8'),c);
const nta=vm.runInContext('neighborhoodBoundaries',c),blocks=vm.runInContext('cafeBlocks',c);
test('official Brooklyn snapshot assigns real known block midpoints and preserves special areas',()=>{
 assert.equal(nta.features.length,69);assert.equal(new Set(nta.features.map(f=>f.id)).size,69);
 assert(nta.features.every(f=>f.id.startsWith('BK')&&f.geometry.type==='MultiPolygon'));
 assert(nta.features.some(f=>f.type!=='0'));
 const at=M.index(nta.features),names=pin=>at(pin).map(id=>nta.features.find(f=>f.id===id).name);
 assert(names([-73.977235,40.68117]).includes('Park Slope'));
 assert(names([-73.95136,40.72477]).includes('Greenpoint'));
 assert(names([-73.991605,40.70326]).some(n=>n.includes('DUMBO')));
 assert.equal(at([-74.5,40.6]).length,0);
});
test('histogram uses original finite observations; null is not zero and counts reconcile',()=>{
 const t=M.histogram(blocks.rows.map(r=>r[11][0]));assert.equal(t.n,9462);assert.equal(t.missing,1);
 assert.equal(t.bins.reduce((a,b)=>a+b,0),9462);assert(Math.abs(t.mean-145.89776157260656)<1e-8);assert(Math.abs(t.median-133.9)<1e-9);
 assert.deepEqual(t.bins,[0,689,5385,2410,663,187,66,14,24,2,12,0,10]);
 assert.deepEqual(M.histogram([null,0,10]).bins,[2]);
});
test('presence choices combine with OR and unknown statuses never become evidence',()=>{
 assert(M.matchesPresence('no_cafe',['none','unclear']));assert(M.matchesPresence('unclear',['none','unclear']));assert(!M.matchesPresence('listed',['none','unclear']));assert(M.matchesPresence('cafe',['listed']));assert(M.matchesPresence('listed',[]));assert.deepEqual(M.cleanPresence(['none','none','all','invented']),['none']);
});
test('parcel proximity checks the entire polyline, not only its midpoint',()=>{
 const line=[[-74,40.7],[-73.99,40.7]];
 assert(M.distanceToLine([-73.999,40.7001],line)<12);assert(M.distanceToLine([-73.995,40.71],line)>1000);assert(M.distanceToLine([-74.01,40.7],line)>800);
});
function propertyContext(responder){
 const calls=[],context={window:{},document:{addEventListener(){}},URL,AbortController,setTimeout,clearTimeout,Intl,Date,fetch:async url=>{const u=new URL(url);calls.push(u);return {ok:true,json:async()=>responder(u)}}};
 vm.createContext(context);vm.runInContext(fs.readFileSync('prototype/property-evidence.js','utf8'),context);return {api:context.window.blockParcelEvidence,calls};
}
test('live public-record queries retain exact BBL, dates, caps and pending inspections',async()=>{
 const {api,calls}=propertyContext(u=>u.pathname.includes('43nn')?[{dba:'A < B',last_seen:'1900-01-01T00:00:00'}]:[]),p={bbl:'3000260050',block:'26',lot:'50'};
 const food=await api.detailReport('restaurants',p,'2026-12-09');assert(food.includes('Applied; not yet inspected'));assert(food.includes('A &lt; B'));assert(food.includes('not a complete business or tenant history'));
 await api.detailReport('requests',p,'2026-12-09');await api.detailReport('jobs',p,'2026-12-09');
 assert(calls[0].searchParams.get('$where').includes("bbl='3000260050'"));assert(calls[0].searchParams.get('$where').includes("1900-01-01"));
 assert(calls[1].searchParams.get('$where').includes('2024-12-09'));assert(calls[2].searchParams.get('$where').includes('2021-12-09'));assert.equal(calls[1].searchParams.get('$limit'),'6');
});
test('explorer filters agree, and listing-layer toggles and legacy history preserve map state',()=>{
 const classes=new Set();
 const ctx={assert,URL,console,window:{handlers:{},addEventListener(n,f){this.handlers[n]=f},scrollTo(x,y){this.scrollY=y;},scrollY:0},document:{body:{classList:{add:x=>classes.add(x),remove:x=>classes.delete(x),contains:x=>classes.has(x)}},handlers:{},addEventListener(n,f){this.handlers[n]=f},querySelector:selector=>selector==='.listing-preview'?ctx.preview:null},requestAnimationFrame(fn){fn()},localStorage:{setItem(){}},history:{state:{},replaceState(){}},$:()=>({textContent:''}),brooklynLocationSearch:{resolve:()=>[]}};vm.createContext(ctx);
 for(const name of ['cafe-blocks','cafe-model','neighborhood-boundaries','map-discovery-model','curated-storefronts'])vm.runInContext(fs.readFileSync('prototype/'+name+'.js','utf8'),ctx);
 vm.runInContext(`
 const key='test',s={leads:[{id:'fixture',kind:'Storefronts',name:'Synthetic regression lead',monthly:4000,sf:800,pin:[-73.977235,40.68117]}],saved:[],watchedBlocks:[]},catalog=[];
 const radiusSearch={center:null,miles:.5,day:'weekday',cafeWeights:cafeModel.defaults(),weights:{},cafeStatus:'all'};
 const compositeProfileVersion=1;const defaultCompositeWeights={};
 const corridorLabel=b=>b.name+' '+b.bounds.join(' to ');
 const curatedTitle=r=>r.address,curatedLabel=()=>'',base=l=>l.monthly,frontagePin=l=>({coords:l.pin}),propertyEvidencePin=()=>null;
 const refreshRadius=()=>{},render=()=>{};const browseMap=null;let mapSelectedBlockId=null,view='Discovery',activeLeadId=null,activeBlockId=null,selectedCuratedId=null,selectedPrivateId=null,investigationBlock=null,pairIds=[];
 function navigate(route){view=route}
 const lookupBrooklynBlock=id=>cafeModel.block(id),journeyOptions=()=>({});
 const pointAreas=mapDiscoveryModel.index(neighborhoodBoundaries.features);
 window.mapExperience={afterRender(){},neighborhoodsFor:b=>pointAreas(b.pin),matchesNeighborhood:(p,ids)=>pointAreas(p).some(x=>ids.includes(x))};
 `,ctx);
 vm.runInContext(fs.readFileSync('prototype/explorer.js','utf8').replace('areaExplorer.init();',''),ctx);
 vm.runInContext(`{
 let popupRemoved=false;
 document.querySelector=selector=>selector==='.listing-preview'?{remove(){popupRemoved=true}}:null;
 document.handlers.pointerdown({target:{closest:()=>({})}});assert(!popupRemoved);
 document.handlers.pointerdown({target:{closest:()=>null}});assert(popupRemoved);
 document.querySelector=()=>null;
 const sourceBlock=cafeModel.search({status:'unclear'}).blocks[0],baselineRank=sourceBlock.cafe.rank,baselineScore=sourceBlock.score;
 window.cafeConfirmations={hasBlock:id=>id===sourceBlock.id};
 const confirmed=cafeModel.block(sourceBlock.id);assert.equal(confirmed.cafe.status,'confirmed');assert.equal(confirmed.cafe.catalogueStatus,'unclear');assert.equal(confirmed.cafe.rank,baselineRank);assert.equal(confirmed.score,baselineScore);
 assert(mapDiscoveryModel.matchesPresence(confirmed.cafe.status,['listed']));assert(!mapDiscoveryModel.matchesPresence(confirmed.cafe.status,['unclear']));
 assert(cafeModel.search({status:'listed'}).blocks.some(b=>b.id===sourceBlock.id));assert(!cafeModel.search({status:'unclear'}).blocks.some(b=>b.id===sourceBlock.id));delete window.cafeConfirmations;
 assert.equal(areaExplorer.snapshot().settings.band,'top10');
 const defaults=areaExplorer.snapshot().settings;
 const all=areaExplorer.previewMapFilters({...defaults,band:'all'},cafeModel.defaults());
 assert.equal(areaExplorer.previewMapFilters(defaults,cafeModel.defaults()).length,Math.ceil(all.length*.1));
 const slopeId=neighborhoodBoundaries.features.find(f=>f.name==='Park Slope').id;
 const local={...defaults,neighborhoods:[slopeId],band:'all'};
 const localAll=areaExplorer.previewMapFilters(local,cafeModel.defaults());
 for(const [band,fraction] of [['top10',.1],['top20',.2],['top50',.5]]){
   const subset=areaExplorer.previewMapFilters({...local,band},cafeModel.defaults());
   assert.deepEqual(subset.map(b=>b.id),localAll.slice(0,Math.ceil(localAll.length*fraction)).map(b=>b.id));
 }
 const filtered={...local,minTraffic:'200',presence:['none','unclear']};
 const filteredAll=areaExplorer.previewMapFilters(filtered,cafeModel.defaults());
 assert.deepEqual(areaExplorer.previewMapFilters({...filtered,band:'top10'},cafeModel.defaults()).map(b=>b.id),filteredAll.slice(0,Math.ceil(filteredAll.length*.1)).map(b=>b.id));
 const weights={...cafeModel.defaults(),foot_traffic:2};
 const reordered=areaExplorer.previewMapFilters(local,weights);assert.notDeepEqual(reordered.map(b=>b.id),localAll.map(b=>b.id));
 assert.deepEqual(areaExplorer.previewMapFilters({...local,band:'top10'},weights).map(b=>b.id),reordered.slice(0,Math.ceil(reordered.length*.1)).map(b=>b.id));
 const one={...defaults,band:'top10',mapBounds:{type:'bounds',west:all[0].pin[0]-.00000001,east:all[0].pin[0]+.00000001,south:all[0].pin[1]-.00000001,north:all[0].pin[1]+.00000001}};
 assert.equal(areaExplorer.previewMapFilters(one,cafeModel.defaults()).length,1);
 assert.equal(areaExplorer.previewMapFilters({...one,minTraffic:'9999999'},cafeModel.defaults()).length,0);
 const focused={...local,band:'top10',block:localAll.at(-1).id};
 areaExplorer.applyMapFilters(focused,cafeModel.defaults());
 areaExplorer.focusBlock(focused.block);
 const inspection=areaExplorer.filterRanking(cafeModel.search({}));assert.equal(inspection.count,1);assert.equal(inspection.blocks[0].id,focused.block);assert.equal(areaExplorer.snapshot().settings.band,'top10');
 areaExplorer.applyMapFilters(defaults,cafeModel.defaults());
 const config={...areaExplorer.snapshot().settings,maxRent:'5000',includeUnknownRent:false};
 const preview=areaExplorer.previewMapFilters(config,cafeModel.defaults());assert(preview.length>0);
 areaExplorer.applyMapFilters(config,cafeModel.defaults());
 const applied=areaExplorer.filterRanking(cafeModel.search({}));assert.deepEqual(applied.blocks.map(b=>b.id),preview.map(b=>b.id));
 assert(preview.some(b=>b.name==='5th Ave'));
 const slope=neighborhoodBoundaries.features.find(f=>f.name==='Park Slope');config.neighborhoods=[slope.id];
 const inside=areaExplorer.previewMapFilters(config,cafeModel.defaults());assert(inside.length>0);assert(inside.every(b=>pointAreas(b.pin).includes(slope.id)));
 areaExplorer.applyMapFilters(config,cafeModel.defaults());
 const query=areaExplorer.listingQuery();assert.equal(query.geometry.type,'bounds');assert(query.geometry.north-query.geometry.south<.05);
 config.presence=['none','unclear'];assert(areaExplorer.previewMapFilters(config,cafeModel.defaults()).every(b=>['none','no_cafe','unclear'].includes(b.cafe.status)));
 const before=areaExplorer.snapshot();areaExplorer.setLeadLayer(true);assert(areaExplorer.snapshot().settings.showLeads);
 areaExplorer.setLeadLayer(false);assert.equal(areaExplorer.snapshot().settings.showLeads,false);
 assert.deepEqual(areaExplorer.snapshot().settings.neighborhoods,before.settings.neighborhoods);assert.deepEqual(radiusSearch.cafeWeights,before.radius.cafeWeights);
 view='Listing leads';areaExplorer.showListingLeads();assert.equal(view,'Discovery');assert.equal(areaExplorer.snapshot().settings.mode,'map');assert(areaExplorer.snapshot().settings.showLeads);
 window.handlers.popstate({state:{siteSelector:{view:'Listing leads',settings:{mode:'list',showLeads:false}}}});
 assert.equal(view,'Discovery');assert.equal(areaExplorer.snapshot().settings.mode,'map');assert(areaExplorer.snapshot().settings.showLeads);
 assert.equal(areaExplorer.snapshot().settings.band,'top10');
 window.handlers.popstate({state:{siteSelector:{view:'Discovery',settings:{...defaults,band:'all',bandScopeVersion:2}}}});assert.equal(areaExplorer.snapshot().settings.band,'all');

 areaExplorer.openCalculator();assert(document.body.classList.contains('calculator-open'));
 window.handlers.popstate({state:{siteSelector:{view:'Discovery',scroll:640}}});
 assert(!document.body.classList.contains('calculator-open'));assert.equal(window.scrollY,0);
 const savedContent={scrollTop:0};document.querySelector=selector=>selector==='main>.grid'?savedContent:null;
 window.handlers.popstate({state:{siteSelector:{view:'Shortlist',scroll:640,workspaceScroll:120}}});
 assert.equal(window.scrollY,0);assert.equal(savedContent.scrollTop,120);
 }`,ctx);
});

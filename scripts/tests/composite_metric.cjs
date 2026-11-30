const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const context=vm.createContext({assert});
for(const name of ['component-definitions','discovery-data','land-eligibility','commercial-sites','census-data','composite-model','radius-model']){
 vm.runInContext(fs.readFileSync('prototype/'+name+'.js','utf8'),context);
}
vm.runInContext(`
 const num=(value,decimals=0)=>Number(value).toFixed(decimals);
 assert.equal(componentComparison(120,100,'traffic'),'20.0% above median');
 assert.equal(componentComparison(80,100,'traffic'),'20.0% below median');
 assert.equal(componentComparison(50000,50000,'wealth'),'At median');
 assert.equal(componentComparison(45000,50000,'wealth'),'10.0% below median');
 assert.equal(componentComparison(3,0,'cafes'),'3.0 above a median of zero');
 assert.equal(defaultCompositeWeights.trend,0);
 assert.equal(Object.values(defaultCompositeWeights).reduce((s,w)=>s+w,0),100);
 assert.equal(compositeDemandShare(defaultCompositeWeights),60);
 assert.equal(defaultCompositeWeights.wealth,20);
 assert.equal(defaultCompositeWeights.retail,20);
 assert.equal(defaultCompositeWeights.traffic,60);
 assert.deepEqual(compositeScoringKeys,['traffic','wealth','retail']);
 for(const key of ['households','jobs','destinations','transit','cafes','rent','trend']){
   assert.equal(defaultCompositeWeights[key],0);
   assert.equal(normalizedCompositeWeights({[key]:100})[key],0);
   assert.equal(toggleCompositeComponent(defaultCompositeWeights,key,true)[key],0);
   const retired=computeComposite('weekday',{[key]:100},'more');
   assert([...retired.byId.values()].every(r=>r.score===null&&r.active.length===0));
 }
 const oldProfile=restoredCompositeSettings({weights:{traffic:1,rent:99},cafePreference:'fewer',requireCommercial:true});
 assert.deepEqual(oldProfile.weights,defaultCompositeWeights);
 assert.equal(oldProfile.cafePreference,'more');assert.equal(oldProfile.requireCommercial,false);assert(oldProfile.compositeUpdated);
 const customProfile=restoredCompositeSettings({compositeProfileVersion,weights:{traffic:30,wealth:20,retail:50,cafes:900,rent:900},rememberedWeights:{retail:23,cafes:25,rent:25},cafePreference:'fewer',requireCommercial:true});
 assert.equal(customProfile.weights.traffic,30);assert.equal(customProfile.weights.retail,50);
 assert.equal(customProfile.weights.rent,0);assert.equal(customProfile.requireCommercial,false);assert(!customProfile.compositeUpdated);
 assert.deepEqual(customProfile.rememberedWeights,{retail:23});assert.equal(customProfile.cafePreference,'more');
 assert.equal(Object.values(restoredCompositeSettings({compositeProfileVersion,weights:{}}).weights).reduce((a,b)=>a+b,0),0);
 const history=censusHeatmap.features.map(f=>f.properties);
 assert(history.filter(p=>Number.isFinite(p.incomeTrend)).length===1468);
 for(const p of history){
   if(Number.isFinite(p.incomeTrend)){
     assert(p.incomeBoundaryOverlap>=.98);
     assert(Math.abs(p.income2019Real-p.income2019*313.689/255.657)<.01);
     assert(Math.abs(p.incomeTrend-100*(p.medianIncome/p.income2019Real-1))<.02);
   }
   if(Number.isFinite(p.incomeTrendEvidence))assert(Math.abs(p.incomeTrendEvidence-(p.incomeTrend-p.incomeTrendMoe))<.02);
 }
 assert.equal(defaultCompositeWeights.rent,0);
 const rentOnly=computeComposite('weekday',{rent:1},'fewer');
 const rentRows=[...rentOnly.byId.values()].sort((a,b)=>a.values.rent-b.values.rent);
 assert(rentRows[0].scores.rent>rentRows.at(-1).scores.rent);
 assert(rentRows.every(r=>r.score===null));
 assert(censusHeatmap.features.filter(f=>f.properties.siteEligible===false).every(f=>!rentOnly.byId.has(f.properties.geoid)&&f.geometry===null));
 const subwayOnly=computeComposite('weekday',{transit:1},'fewer');
 const subwayRows=[...subwayOnly.byId.values()].filter(r=>!r.imputed.includes('transit')).sort((a,b)=>a.values.transit-b.values.transit);
 assert(subwayRows[0].scores.transit>subwayRows.at(-1).scores.transit);
 assert(subwayRows.every(r=>r.score===null));
 const incomeOnly=computeComposite('weekday',{wealth:1},'fewer');
 for(const [id,row] of incomeOnly.byId){
   const raw=censusHeatmap.features.find(f=>f.properties.geoid===id).properties.medianIncome;
   if(Number.isFinite(raw))assert.equal(row.values.wealth,raw);
 }
 const weights={...defaultCompositeWeights};
 const boundaryGroup=censusHeatmap.features.find(f=>f.properties.geoid==='360470129014').properties;
 assert.equal(boundaryGroup.cafes,0);
 assert(boundaryGroup.cafesNearby400m>0);
 const result=computeComposite('weekday',weights,'fewer');
 assert.equal(result.byId.get(boundaryGroup.geoid).values.cafes,boundaryGroup.cafesNearby400m);
 let scored=0,missing=0;
 for(const [id,row] of result.byId){
   const p=censusHeatmap.features.find(f=>f.properties.geoid===id).properties;
   if(row.active.every(k=>Number.isFinite(row.scores[k]))){
     const expected=row.active.reduce((s,k)=>s+row.scores[k]*weights[k]/100,0);
     assert(Math.abs(row.score-expected)<1e-9);
     assert(row.score>=0 && row.score<=100 && row.coverage<=100);
     assert.equal(p.compositeScore,row.score);scored++;
   }else {assert.equal(row.score,null);assert(row.coverage<100);missing++;}
 }
 assert.equal(scored,censusHeatmap.features.filter(f=>f.properties.siteEligible!==false).length);
 assert.equal(missing,0);
 const imputedRows=[...result.byId.values()].filter(row=>row.imputed.length);
 assert(imputedRows.length>0);
 for(const row of imputedRows)for(const key of row.imputed){
   assert.equal(row.values[key],result.stats[key].median);
   assert.equal(row.scores[key],result.stats[key].medianFit);
 }
 assert(imputedRows.some(row=>row.coverage<100));
 const original=rankRadiusBlocks([-73.9566,40.7177],.5,'weekday',weights,'fewer');
 for(const block of original.blocks)assert.equal(block.score,result.byId.get(block.geoid)?.score??null);
 const off=computeComposite('weekday',{},'fewer');
 assert([...off.byId.values()].every(r=>r.score===null));
 const lower=computeComposite('weekday',weights,'fewer');
 const higher=computeComposite('weekday',{...weights,cafes:999999},'more');
 for(const [id,row] of lower.byId)assert.equal(row.score,higher.byId.get(id).score);
 const retailOnly=computeComposite('weekday',{retail:1},'more');
 const retailRows=[...retailOnly.byId.values()].sort((a,b)=>a.values.retail-b.values.retail);
 assert(retailRows[0].score<retailRows.at(-1).score);
 const weekend=computeComposite('weekend',weights,'fewer');
 assert([...weekend.byId].some(([id,row])=>row.score!==result.byId.get(id).score));
 const before=computeComposite('weekday',{traffic:1},'fewer');
 const after=computeComposite('weekday',{traffic:1},'more');
 for(const [id,row] of before.byId)assert.equal(row.score,after.byId.get(id).score);
 assert.equal(censusHeatmap.features.reduce((n,f)=>n+f.properties.jobs,0),758503);
 // Test redistribution and the score-change bound at defaults and sparse settings.
 const pairs=[weights,{traffic:.1,wealth:.1},{traffic:99.9,wealth:.1}];
 for(const initial of pairs){
   const current=normalizedCompositeWeights(initial);
   for(const key of Object.keys(current).filter(k=>current[k]>0)){
     const target=Math.min(100,current[key]+1);
     const next=changeCompositeShare(current,key,target);
     assert(Math.abs(Object.values(next).reduce((s,w)=>s+w,0)-100)<1e-9);
     const baseline=computeComposite('weekday',current,'fewer'),changed=computeComposite('weekday',next,'fewer');
     for(const [id,row] of baseline.byId)assert(Math.abs(row.score-changed.byId.get(id).score)<=target-current[key]+1e-9);
     for(const other of Object.keys(current))if(current[other]===0&&other!==key)assert.equal(next[other],0);
   }
 }
 const allOff=Object.fromEntries(Object.keys(weights).map(k=>[k,0]));
 const sole=toggleCompositeComponent(allOff,'traffic',true);
 assert.equal(sole.traffic,100);assert(weightControlsLocked(sole,'traffic'));
 assert.equal(changeCompositeShare(sole,'traffic',99).traffic,100);
 const withIncome=toggleCompositeComponent(sole,'wealth',true);
 assert.equal(withIncome.wealth,20);assert.equal(withIncome.traffic,80);
 assert.equal(toggleCompositeComponent(withIncome,'wealth',false).traffic,100);
 assert.equal(toggleCompositeComponent(sole,'traffic',false).traffic,0);
 console.log('PASS composite sums, score bounds, missingness, shared recommendation score, day selection, café direction, disabled component invariance.');
`,context);
// Preserve the complete reviewed ranking, not only a hand-picked winning street.
const ledger=JSON.parse(fs.readFileSync('docs/coordination/evidence/retail-substitution.json','utf8'));
for(const day of ['weekday','weekend'])for(const preference of ['fewer','more']){
 const expected=ledger.areas.find(a=>a.name==='Brooklyn'&&a.day===day);
 const actual=vm.runInContext(`rankRadiusBlocks([-73.95,40.65],10,'${day}',defaultCompositeWeights,'${preference}').recommendations`,context);
 assert.equal(actual.length,expected.ranks.length);
 actual.forEach((row,i)=>{
  assert.equal(row.geoid,expected.ranks[i].geoid);
  assert(Math.abs(row.score-expected.ranks[i].score)<1e-9);
 });
}
console.log('PASS three-factor arithmetic, excluded-factor invariance, profile migration and full Brooklyn ranks for both days/directions.');

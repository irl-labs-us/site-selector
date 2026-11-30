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
 assert.equal(defaultCompositeWeights.cafes,20);
 // Each overlapping input preserves its relative share within the smaller default budget.
 const prior={traffic:30,households:15,jobs:10,destinations:10,transit:5,retail:10};
 for(const key of compositeDemandKeys)assert.equal(defaultCompositeWeights[key],prior[key]*.75);
 // Owner choices remain literal score shares; no hidden cap or migration of saved weights.
 assert.equal(compositeDemandShare(prior),100);
 assert.equal(normalizedCompositeWeights(prior).traffic,37.5);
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
 assert(rentRows[0].score>rentRows.at(-1).score);
 assert(censusHeatmap.features.filter(f=>f.properties.siteEligible===false).every(f=>!rentOnly.byId.has(f.properties.geoid)&&f.geometry===null));
 const subwayOnly=computeComposite('weekday',{transit:1},'fewer');
 const subwayRows=[...subwayOnly.byId.values()].filter(r=>!r.imputed.includes('transit')).sort((a,b)=>a.values.transit-b.values.transit);
 assert(subwayRows[0].score>subwayRows.at(-1).score);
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
 const lower=computeComposite('weekday',{cafes:1},'fewer');
 const higher=computeComposite('weekday',{cafes:1},'more');
 for(const [id,row] of lower.byId){
   if(row.score!==null)assert(Math.abs(row.score+higher.byId.get(id).score-100)<1e-9);
 }
 const weekend=computeComposite('weekend',weights,'fewer');
 assert([...weekend.byId].some(([id,row])=>row.score!==result.byId.get(id).score));
 const before=computeComposite('weekday',{traffic:1},'fewer');
 const after=computeComposite('weekday',{traffic:1},'more');
 for(const [id,row] of before.byId)assert.equal(row.score,after.byId.get(id).score);
 assert.equal(censusHeatmap.features.reduce((n,f)=>n+f.properties.jobs,0),758503);
 // Test redistribution and the score-change bound at defaults and sparse settings.
 const pairs=[weights,{traffic:.1,rent:.1},{traffic:99.9,rent:.1}];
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
 const withRent=toggleCompositeComponent(sole,'rent',true);
 assert.equal(withRent.rent,10);assert.equal(withRent.traffic,90);
 assert.equal(toggleCompositeComponent(withRent,'rent',false).traffic,100);
 assert.equal(toggleCompositeComponent(sole,'traffic',false).traffic,0);
 console.log('PASS composite sums, score bounds, missingness, shared recommendation score, day selection, café direction, disabled component invariance.');
`,context);

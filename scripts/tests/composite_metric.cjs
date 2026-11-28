const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const context=vm.createContext({assert});
for(const name of ['component-definitions','discovery-data','land-eligibility','census-data','composite-model','radius-model']){
 vm.runInContext(fs.readFileSync('prototype/'+name+'.js','utf8'),context);
}
vm.runInContext(`
 const num=(value,decimals=0)=>Number(value).toFixed(decimals);
 assert.equal(componentComparison(120,100,'traffic'),'20.0% above median');
 assert.equal(componentComparison(80,100,'traffic'),'20.0% below median');
 assert.equal(componentComparison(50,50,'wealth'),'At median');
 assert.equal(componentComparison(45,50,'wealth'),'5.0 points below median');
 assert.equal(componentComparison(3,0,'cafes'),'3.0 above a median of zero');
 assert.equal(defaultCompositeWeights.trend,0);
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
 assert.equal(defaultCompositeWeights.rent,1);
 const rentOnly=computeComposite('weekday',{rent:1},'fewer');
 const rentRows=[...rentOnly.byId.values()].sort((a,b)=>a.values.rent-b.values.rent);
 assert(rentRows[0].score>rentRows.at(-1).score);
 assert(censusHeatmap.features.filter(f=>f.properties.siteEligible===false).every(f=>!rentOnly.byId.has(f.properties.geoid)&&f.geometry===null));
 const weights={...defaultCompositeWeights};
 const result=computeComposite('weekday',weights,'fewer');
 let scored=0,missing=0;
 for(const [id,row] of result.byId){
   const p=censusHeatmap.features.find(f=>f.properties.geoid===id).properties;
   if(row.active.every(k=>Number.isFinite(row.scores[k]))){
     const expected=row.active.reduce((s,k)=>s+row.scores[k]*weights[k]/11,0);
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
 console.log('PASS composite sums, score bounds, missingness, shared recommendation score, day selection, café direction, disabled component invariance.');
`,context);

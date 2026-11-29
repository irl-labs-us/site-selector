// Reproduce the commercial-screen revision from repository root. The prior model is pinned.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),{execFileSync}=require('node:child_process');
const prior='78574588eceb29192575000ded1743c8c43d702c';
function context(old){const c=vm.createContext({});for(const name of ['component-definitions','discovery-data','land-eligibility','census-data','composite-model','radius-model','radius-streets','radius-location']){if(!old&&name==='radius-model')vm.runInContext(fs.readFileSync('prototype/commercial-sites.js','utf8'),c);const path='prototype/'+name+'.js';vm.runInContext(old?execFileSync('git',['show',prior+':'+path],{encoding:'utf8',maxBuffer:20e6}):fs.readFileSync(path,'utf8'),c);}return c;}
const before=context(true),after=context(false);
const run=(ctx,s)=>vm.runInContext(s,ctx);
const areas=run(after,`[{name:'Brooklyn',pin:[-73.95,40.65],radius:10},...['Downtown Brooklyn','Williamsburg','Park Slope','Sunset Park','Bay Ridge','Flatbush'].map(name=>({name,pin:brooklynLocationSearch.resolve(name)[0].pin,radius:.5}))]`);
const result={prior,areas:[]};
for(const area of areas){const a=JSON.stringify(area.pin),rad=area.radius;
 const old=run(before,`rankRadiusBlocks(${a},${rad})`),all=run(after,`rankRadiusBlocks(${a},${rad})`),filtered=run(after,`rankRadiusBlocks(${a},${rad},'weekday',defaultCompositeWeights,'fewer',{requireCommercial:true})`);
 const ids=old.recommendations.slice(0,10).map(b=>b.geoid),base=new Map(filtered.blocks.map(b=>[b.id,b.score]));let max=0;
 for(const [key,share] of Object.entries(run(after,'defaultCompositeWeights')).filter(([,w])=>w>0))for(const delta of [-1,1]){
  const next=run(after,`rankRadiusBlocks(${a},${rad},'weekday',changeCompositeShare(defaultCompositeWeights,'${key}',${share+delta}),'fewer',{requireCommercial:true})`);
  for(const b of next.blocks)max=Math.max(max,Math.abs(b.score-base.get(b.id)));
 }
 assert(max<=1+1e-9);
 result.areas.push({name:area.name,allStretches:all.count,commercialStretches:filtered.count,allGroups:all.recommendations.length,commercialGroups:filtered.recommendations.length,priorTop10GroupsKept:filtered.recommendations.slice(0,10).filter(b=>ids.includes(b.geoid)).length,maxOnePercentagePointScoreChange:max,top5:filtered.recommendations.slice(0,5).map(b=>({name:b.name,geoid:b.geoid,score:b.score,retailWithin100m:b.commercial[0],reportedVacant400m:b.commercial[2]}))});
}
result.householdOnly=run(after,`(()=>{const a=rankRadiusBlocks([-73.95,40.65],10,'weekday',{households:100},'fewer'),b=rankRadiusBlocks([-73.95,40.65],10,'weekday',{households:100},'fewer',{requireCommercial:true});return {beforeTop10WithoutNearbyRetail:a.recommendations.slice(0,10).filter(r=>r.commercial[0]===0).length,afterTop10WithoutNearbyRetail:b.recommendations.slice(0,10).filter(r=>r.commercial[0]===0).length,highHouseholdGroupsWithoutCommercialCandidates:a.recommendations.filter(r=>r.percentiles.households>=80&&!censusHeatmap.features.find(f=>f.properties.geoid===r.geoid).properties.commercialCandidateCount).length};})()`);
fs.writeFileSync(process.argv[2]||'/private/tmp/ss-commercial-capacity-analysis.json',JSON.stringify(result,null,2));
console.log(JSON.stringify({areas:result.areas.map(({top5,...r})=>r),householdOnly:result.householdOnly},null,2));

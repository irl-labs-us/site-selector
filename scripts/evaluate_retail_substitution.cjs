const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict'),{execFileSync}=require('child_process');
const base='8bcd6704087a753a8ffc83e7f46d50d39fa32362',c=vm.createContext({});
for(const n of ['component-definitions','discovery-data','land-eligibility','commercial-sites','census-data','composite-model','radius-model','radius-streets','radius-location'])vm.runInContext(execFileSync('git',['show',base+':prototype/'+n+'.js'],{encoding:'utf8',maxBuffer:20e6}),c);
const run=s=>vm.runInContext(s,c), areas=run(`[{name:'Brooklyn',pin:[-73.95,40.65],radius:10},...['Downtown Brooklyn','Williamsburg','Park Slope','Sunset Park','Bay Ridge','Flatbush'].map(name=>({name,pin:brooklynLocationSearch.resolve(name)[0].pin,radius:.5}))]`);
// Independent empirical percentile checks from observed raw values, including ties.
const raw=run('censusHeatmap.features.filter(f=>f.properties.siteEligible!==false).map(f=>f.properties)');
const fits={};
for(const field of ['weekdayTraffic','weekendTraffic','medianIncome','retailSites400m']){
 const values=raw.map(r=>r[field]).filter(Number.isFinite),table=new Map();
 for(const value of new Set(values))table.set(value,100*(values.filter(v=>v<value).length+(values.filter(v=>v===value).length-1)/2)/(values.length-1));
 const ordered=values.map(v=>table.get(v)).sort((a,b)=>a-b);
 const median=(ordered[Math.floor((ordered.length-1)/2)]+ordered[Math.floor(ordered.length/2)])/2;
 fits[field]=new Map(raw.map(r=>[r.geoid,table.get(r[field])??median]));
}
const output={base,policy:'Fixed60 traffic/20 income/20 nearby retail instead of cafes; no retail eligibility filter; same2106-group percentile baseline.',areas:[]};
for(const a of areas)for(const day of ['weekday','weekend']){
 const cafe=run(`rankRadiusBlocks(${JSON.stringify(a.pin)},${a.radius},'${day}',{traffic:60,wealth:20,cafes:20},'more',{requireCommercial:false}).recommendations`);
 const retail=run(`rankRadiusBlocks(${JSON.stringify(a.pin)},${a.radius},'${day}',{traffic:60,wealth:20,retail:20},'more',{requireCommercial:false}).recommendations`);
 assert.deepEqual(cafe.map(r=>r.geoid).sort(),retail.map(r=>r.geoid).sort());
 const before=new Map(cafe.map((r,i)=>[r.geoid,{rank:i+1,score:r.score}]));
 const ranks=retail.map((r,i)=>{const old=before.get(r.geoid);assert(Math.abs(r.score-(.6*r.percentiles.traffic+.2*r.percentiles.wealth+.2*r.percentiles.retail))<1e-9);assert(Math.abs(r.score-old.score-.2*(r.percentiles.retail-r.percentiles.cafes))<1e-9);return {rank:i+1,cafeRank:old.rank,geoid:r.geoid,name:r.name,bounds:r.bounds,score:r.score,cafeScore:old.score,traffic:r.values.traffic,income:r.values.wealth,cafes:r.values.cafes,retail:r.values.retail,imputed:r.imputed};});
 for(const r of ranks){
  const independent=.6*fits[day==='weekday'?'weekdayTraffic':'weekendTraffic'].get(r.geoid)+.2*fits.medianIncome.get(r.geoid)+.2*fits.retailSites400m.get(r.geoid);
  assert(Math.abs(independent-r.score)<1e-9);
 }
 output.areas.push({name:a.name,day,groups:ranks.length,keptCafeTop10:ranks.slice(0,10).filter(r=>r.cafeRank<=10).length,top10:ranks.slice(0,10),checks:ranks.filter(r=>['360470478001','360470009001','360470553001'].includes(r.geoid)),ranks});
}
fs.writeFileSync(process.argv[2]||'docs/coordination/evidence/retail-substitution.json',JSON.stringify(output)+'\n');
console.log(JSON.stringify(output.areas.map(({name,day,groups,keptCafeTop10,top10,checks})=>({name,day,groups,keptCafeTop10,...(name==='Brooklyn'?{top10,checks}:{})})),null,2));

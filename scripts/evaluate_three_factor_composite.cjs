// Read-only policy comparison. No fitting to shop outcomes or runtime changes.
// node scripts/evaluate_three_factor_composite.cjs [output.json]
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const {execFileSync}=require('node:child_process');
const baseline='8bcd6704087a753a8ffc83e7f46d50d39fa32362';
const context=vm.createContext({});
for(const name of ['component-definitions','discovery-data','land-eligibility','commercial-sites','census-data','composite-model','radius-model','radius-streets','radius-location']){
  vm.runInContext(execFileSync('git',['show',baseline+':prototype/'+name+'.js'],{encoding:'utf8',maxBuffer:20e6}),context);
}
const run=code=>vm.runInContext(code,context),prior=run('({...defaultCompositeWeights})');
// Independent empirical-percentile check from raw inputs, including tied café counts.
const raw=JSON.parse(JSON.stringify(run('censusHeatmap.features.filter(f=>f.properties.siteEligible!==false).map(f=>f.properties)')));
const fitTables={};
for(const field of ['weekdayTraffic','weekendTraffic','medianIncome','cafesNearby400m']){
  const observed=raw.map(p=>p[field]).filter(Number.isFinite);
  const fits=new Map();
  for(const value of new Set(observed)){
    const below=observed.filter(v=>v<value).length,equal=observed.filter(v=>v===value).length;
    fits.set(value,100*(below+(equal-1)/2)/(observed.length-1));
  }
  const sorted=observed.map(v=>fits.get(v)).sort((a,b)=>a-b);
  const median=(sorted[Math.floor((sorted.length-1)/2)]+sorted[Math.floor(sorted.length/2)])/2;
  fitTables[field]=new Map(raw.map(p=>[p.geoid,fits.get(p[field])??median]));
}
const weights=traffic=>Object.fromEntries(Object.keys(prior).map(k=>[k,k==='traffic'?traffic:k==='wealth'||k==='cafes'?(100-traffic)/2:0]));
const scenarios=[{name:'current-retail',weights:prior,retail:true},{name:'current-no-retail',weights:prior,retail:false},
  {name:'three-60-retail',weights:weights(60),retail:true},
  ...[50,60,70].map(t=>({name:'three-'+t,weights:weights(t),retail:false}))];
const areas=run(`[{name:'Brooklyn',pin:[-73.95,40.65],radius:10},...['Downtown Brooklyn','Williamsburg','Park Slope','Sunset Park','Bay Ridge','Flatbush'].map(name=>({name,pin:brooklynLocationSearch.resolve(name)[0].pin,radius:.5}))]`);
const output={baseline,unit:'Distinct eligible Census groups with candidate street midpoints inside fixed search circles; percentile baseline remains all 2,106 land-eligible groups.',scenarios,areas:[]};
for(const area of areas)for(const day of ['weekday','weekend'])for(const preference of ['fewer','more']){
  const rankings=scenarios.map(s=>run(`rankRadiusBlocks(${JSON.stringify(area.pin)},${area.radius},${JSON.stringify(day)},${JSON.stringify(s.weights)},${JSON.stringify(preference)},{requireCommercial:${s.retail}}).recommendations`));
  const ranks=rankings.map(rows=>new Map(rows.map((r,i)=>[r.geoid,i+1])));
  const current=rankings[0],revised=rankings[4],before=new Map(current.map(r=>[r.geoid,r]));
  assert.equal(scenarios[4].name,'three-60');
  for(let i=0;i<rankings.length;i++){
    assert.equal(rankings[i].length,new Set(rankings[i].map(r=>r.geoid)).size);
    for(const row of rankings[i]){
      const expected=Object.entries(scenarios[i].weights).reduce((sum,[k,w])=>sum+(row.percentiles[k]??0)*w/100,0);
      assert(Math.abs(expected-row.score)<1e-9);
      assert(row.score>=0&&row.score<=100);
      if(i>=2){
        const t=fitTables[day==='weekday'?'weekdayTraffic':'weekendTraffic'].get(row.geoid);
        const income=fitTables.medianIncome.get(row.geoid),cafe=fitTables.cafesNearby400m.get(row.geoid);
        const independent=(s=>s.traffic*t+s.wealth*income+s.cafes*(preference==='fewer'?100-cafe:cafe))(scenarios[i].weights)/100;
        assert(Math.abs(independent-row.score)<1e-9);
      }
    }
  }
  const noRetail=new Set(rankings[1].map(r=>r.geoid));
  for(const row of current)assert(noRetail.has(row.geoid));
  for(const i of [3,4,5])assert.deepEqual([...ranks[i].keys()].sort(),[...ranks[1].keys()].sort());
  const describe=r=>{
    const old=before.get(r.geoid),delta=Object.fromEntries(Object.keys(prior).map(k=>[k,r.percentiles[k]*(scenarios[4].weights[k]-prior[k])/100]));
    if(old)assert(Math.abs(r.score-old.score-Object.values(delta).reduce((a,b)=>a+b,0))<1e-9);
    return {name:r.name,bounds:r.bounds,geoid:r.geoid,priorRank:ranks[0].get(r.geoid)??null,rank:ranks[4].get(r.geoid),priorScore:old?.score??null,score:r.score,values:r.values,percentiles:r.percentiles,coverage:r.coverage,imputed:r.imputed,delta:old?delta:null};
  };
  output.areas.push({name:area.name,day,preference,top10:revised.slice(0,10).map(describe),
    scenarios:scenarios.map((s,i)=>({name:s.name,groups:rankings[i].length,winner:rankings[i][0]?.geoid,top10:rankings[i].slice(0,10).map(r=>r.geoid),keptCurrentTop10:rankings[i].slice(0,10).filter(r=>ranks[0].get(r.geoid)<=10).length,keptThree60Top10:rankings[i].slice(0,10).filter(r=>ranks[4].get(r.geoid)<=10).length})),
    // [geoid, current rank or null, revised rank, current score or null, revised score]
    ranks:revised.map(r=>[r.geoid,ranks[0].get(r.geoid)??null,ranks[4].get(r.geoid),before.get(r.geoid)?.score??null,r.score])});
}
output.coverage=run(`(()=>{const r=computeComposite('weekday',${JSON.stringify(weights(60))},'fewer');return {groups:r.byId.size,observed:Object.fromEntries(['traffic','wealth','cafes'].map(k=>[k,r.stats[k].count])),imputedIncome:[...r.byId.values()].filter(r=>r.imputed.includes('wealth')).length};})()`);
const path=process.argv[2]||'docs/coordination/evidence/three-factor-composite.json';
fs.writeFileSync(path,JSON.stringify(output,null,0)+'\n');
console.log(JSON.stringify({coverage:output.coverage,areas:output.areas.filter(a=>a.day==='weekday'&&a.preference==='fewer').map(({name,top10,scenarios})=>({name,top10:top10.map(({name,bounds,geoid,priorRank,rank,score})=>({name,bounds,geoid,priorRank,rank,score})),scenarios}))},null,2));

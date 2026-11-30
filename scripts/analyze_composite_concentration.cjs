// Historical concentration diagnostic, pinned to the pre-correction staging inputs.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const {execFileSync}=require('node:child_process');
const baseline='10c501d52c56c06c683aeebe8453c036b0aaacd9';
const root=process.argv[2]||process.cwd(),ctx=vm.createContext({});
for(const file of ['component-definitions','discovery-data','land-eligibility','commercial-sites','census-data','composite-model','radius-model','radius-streets','radius-location','brooklyn-places'])vm.runInContext(execFileSync('git',['show',baseline+':prototype/'+file+'.js'],{cwd:root,encoding:'utf8',maxBuffer:20e6}),ctx);
const result=vm.runInContext(`(()=>{
const keys=Object.keys(compositeLabels),base=computeComposite('weekday',defaultCompositeWeights,'fewer'),rows=[...base.byId.values()];
const mean=a=>a.reduce((s,x)=>s+x,0)/a.length;
const corr=(x,y)=>{const a=mean(x),b=mean(y);return x.reduce((s,v,i)=>s+(v-a)*(y[i]-b),0)/Math.sqrt(x.reduce((s,v)=>s+(v-a)**2,0)*y.reduce((s,v)=>s+(v-b)**2,0));};
const overlap=(a,b)=>b.filter(x=>a.includes(x)).length;
const areas=[{name:'Brooklyn',pin:[-73.95,40.65],radius:10},...['Downtown Brooklyn','Williamsburg','Park Slope','Sunset Park','Bay Ridge','Flatbush'].map(name=>({name,pin:brooklynLocationSearch.resolve(name)[0].pin,radius:.5}))];
const distributions=keys.map(k=>{const observed=rows.filter(r=>!r.imputed.includes(k)),freq=new Map();for(const r of observed)freq.set(r.values[k],(freq.get(r.values[k])||0)+1);return {key:k,observed:observed.length,imputed:rows.length-observed.length,zeros:observed.filter(r=>r.values[k]===0).length,largestTie:Math.max(...freq.values()),fitSD:Math.sqrt(mean(rows.map(r=>(r.scores[k]-mean(rows.map(r=>r.scores[k])))**2)))};});
const correlations=keys.flatMap((a,i)=>keys.slice(i+1).map(b=>({a,b,r:corr(rows.map(r=>r.scores[a]),rows.map(r=>r.scores[b]))}))).sort((a,b)=>Math.abs(b.r)-Math.abs(a.r));
const reports=areas.map(area=>{
 const ranked=w=>rankRadiusBlocks(area.pin,area.radius,'weekday',w,'fewer',{requireCommercial:true}).recommendations;
 const before=ranked(defaultCompositeWeights),ids=before.slice(0,10).map(b=>b.geoid);
 const scenarios=keys.flatMap(key=>[0,10,30,50,70,100].map(share=>{
  let w=changeCompositeShare(defaultCompositeWeights,key,share);
  const after=ranked(w);return {key,share,weights:w,winner:after[0]?.geoid,kept:overlap(ids,after.slice(0,10).map(b=>b.geoid)),maxScoreChange:Math.max(...after.map(b=>Math.abs(b.score-base.byId.get(b.geoid).score))),top10:after.slice(0,10).map(b=>b.geoid)};
 }));
 const top=before.slice(0,10).map(b=>({geoid:b.geoid,name:b.name,pin:b.pin,nearbyMappedCafes:brooklynPlaces.places.filter(p=>p.kind==='cafe'&&p.confidence>.7&&Math.hypot((p.lon-b.pin[0])*111195*Math.cos(b.pin[1]*Math.PI/180),(p.lat-b.pin[1])*111195)<=400).length,score:b.score,values:b.values,fits:b.percentiles,imputed:b.imputed}));
 return {...area,groups:before.length,top,scenarios};
});
return {weights:defaultCompositeWeights,groups:rows.length,distributions,correlations,areas:reports};
})()`,ctx);
// Independent weighted arithmetic against the returned raw component fits.
for(const area of result.areas)for(const row of area.top)assert(Math.abs(row.score-Object.entries(result.weights).reduce((s,[k,w])=>s+row.fits[k]*w/100,0))<1e-9);
fs.writeFileSync(process.argv[3]||'/private/tmp/composite-bias-results.json',JSON.stringify(result,null,2));
console.log(JSON.stringify({groups:result.groups,distributions:result.distributions,correlations:result.correlations.slice(0,12),areas:result.areas.map(a=>({name:a.name,groups:a.groups,top:a.top.slice(0,3).map(b=>({id:b.geoid,name:b.name,score:b.score,fits:b.fits})),changes:a.scenarios.filter(s=>[0,50,100].includes(s.share)).map(s=>({key:s.key,share:s.share,kept:s.kept,winner:s.winner}))}))},null,2));

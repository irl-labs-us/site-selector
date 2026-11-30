// Controlled scenario comparison; no weights are fitted to tenure outcomes.
// Run from checkout root: node scripts/evaluate_coffee_tenure.cjs [output.json]
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const {execFileSync}=require('node:child_process');
const base='10c501d52c56c06c683aeebe8453c036b0aaacd9';
const correctedCommit='579ed6e19c446607cc9d67fa7d4198f1d53cf2a8';
const cases=JSON.parse(fs.readFileSync('docs/research/data/coffee-tenure-cases.json')).cases;
function model(historical){
 const ctx=vm.createContext({});
 for(const name of ['component-definitions','discovery-data','land-eligibility','commercial-sites','census-data','composite-model','radius-model','radius-streets','radius-location']){
  const path='prototype/'+name+'.js';
  vm.runInContext(execFileSync('git',['show',(historical?base:correctedCommit)+':'+path],{encoding:'utf8',maxBuffer:20e6}),ctx);
 }
 return {ctx,run:code=>vm.runInContext(code,ctx)};
}
const old=model(true),corrected=model(false),defaults=corrected.run('({...defaultCompositeWeights})');
const activity=['traffic','jobs','transit','retail'];
function budget(total){return Object.fromEntries(Object.entries(defaults).map(([k,w])=>[k,w*(activity.includes(k)?total/55:(100-total)/45)]));}
const scenarios=[{name:'original',model:old,weights:defaults},{name:'competition-corrected',model:corrected,weights:defaults},
 ...[35,40,45].map(total=>({name:'activity-budget-'+total,model:corrected,weights:budget(total)}))];
const areas=corrected.run(`[{name:'Brooklyn',pin:[-73.95,40.65],radius:10},...['Downtown Brooklyn','Williamsburg','Park Slope','Sunset Park','Bay Ridge','Flatbush'].map(name=>({name,pin:brooklynLocationSearch.resolve(name)[0].pin,radius:.5}))]`);
const mean=a=>a.length?a.reduce((s,x)=>s+x,0)/a.length:null;
function rankValues(a){return a.map(x=>1+a.filter(y=>y<x).length+(a.filter(y=>y===x).length-1)/2);}
function correlation(x,y){const a=mean(x),b=mean(y);const den=Math.sqrt(x.reduce((s,v)=>s+(v-a)**2,0)*y.reduce((s,v)=>s+(v-b)**2,0));return den?x.reduce((s,v,i)=>s+(v-a)*(y[i]-b),0)/den:null;}
function spearman(x,y){return correlation(rankValues(x),rankValues(y));}
const ranking=(scenario,area,day='weekday',direction='fewer')=>scenario.model.run(`rankRadiusBlocks(${JSON.stringify(area.pin)},${area.radius},'${day}',${JSON.stringify(scenario.weights)},'${direction}',{requireCommercial:true}).recommendations`);
const result={baselineCommit:base,asOf:'2026-11-29',scenarioPolicy:'Predeclared budgets, preserve activity ratios and redistribute released share proportionally to other enabled components. No parameter search or outcome training.',scenarios:[],areas:[]};
for(const scenario of scenarios){
 assert(Math.abs(Object.values(scenario.weights).reduce((s,x)=>s+x,0)-100)<1e-9);
 const ranked=ranking(scenario,areas[0]),groupRank=new Map(ranked.map((r,i)=>[r.geoid,i+1]));
 const fits=scenario.model.run(`Array.from(computeComposite('weekday',${JSON.stringify(scenario.weights)},'fewer').byId,([id,row])=>({id,...row}))`);
 const byid=new Map(fits.map(r=>[r.id,r]));
 const fitLookup=new Map(fits.map(r=>[r.values.cafes,r.scores.cafes]));
 function fitAt(raw){
  if(fitLookup.has(raw))return fitLookup.get(raw);
  // Fixed empirical baseline, interpolated only for an unobserved raw count.
  const values=[...fitLookup.keys()].sort((a,b)=>a-b),lo=values.filter(x=>x<raw).at(-1),hi=values.find(x=>x>raw);
  if(lo===undefined)return fitLookup.get(values[0]);if(hi===undefined)return fitLookup.get(values.at(-1));
  return fitLookup.get(lo)+(fitLookup.get(hi)-fitLookup.get(lo))*(raw-lo)/(hi-lo);
 }
 const observations=cases.map(c=>{
  const row=byid.get(c.geoid);assert(row,'Missing benchmark group');
  const local=ranking(scenario,{pin:c.pin,radius:.5});const localRank=local.findIndex(r=>r.geoid===c.geoid)+1;
  const rawSelfExcluded=scenario.name==='original'?null:c.cafesWithoutSelf400m;
  const selfExcludedScore=rawSelfExcluded===null?null:row.score+(fitAt(rawSelfExcluded)-row.scores.cafes)*scenario.weights.cafes/100;
  // Approximate age only at the supported date precision; reported bounds retained.
  const epoch=Date.parse('2026-11-29T12:00:00Z'),years=ms=>ms/(365.2425*86400000);
  return {id:c.id,name:c.name,brand:c.brand,geoid:c.geoid,tenureMinYears:years(epoch-Date.parse(c.openingLatest+'T12:00:00Z')),tenureMaxYears:years(epoch-Date.parse(c.openingEarliest+'T12:00:00Z')),ageOrder:-(Date.parse(c.openingEarliest)+Date.parse(c.openingLatest))/2,score:row.score,cafeCount:row.values.cafes,cafeFit:row.scores.cafes,rank:groupRank.get(c.geoid)||null,rankOutOf:ranked.length,localRank:localRank||null,localGroups:local.length,selfExcludedScore};
 });
 const rho=obs=>spearman(obs.map(r=>r.ageOrder),obs.map(r=>r.score));
 const brands=[...new Set(observations.map(o=>o.brand))].map(brand=>{const rows=observations.filter(r=>r.brand===brand);return {brand,ageOrder:mean(rows.map(r=>r.ageOrder)),score:mean(rows.map(r=>r.score))};});
 const summaries={meanScore:mean(observations.map(r=>r.score)),meanScoreTenPlus:mean(observations.filter(r=>r.tenureMinYears>=10).map(r=>r.score)),meanScoreUnderSix:mean(observations.filter(r=>r.tenureMaxYears<6).map(r=>r.score)),spearmanTenure:rho(observations),spearmanBrandMeans:rho(brands),spearmanWithoutKos:rho(observations.filter(r=>r.id!=='kos-kaffe')),spearmanWithoutIndexedSey:rho(observations.filter(r=>r.id!=='sey')),spearmanWithoutSharedGroup:rho(observations.filter(r=>r.id!=='land-to-sea')),spearmanSelfExcluded:observations.every(r=>r.selfExcludedScore!==null)?spearman(observations.map(r=>r.ageOrder),observations.map(r=>r.selfExcludedScore)):null};
 const leaveOneBrandOut=[...new Set(observations.map(o=>o.brand))].map(brand=>({excluded:brand,rho:rho(observations.filter(r=>r.brand!==brand))}));
 result.scenarios.push({name:scenario.name,weights:scenario.weights,activityBudget:activity.reduce((s,k)=>s+scenario.weights[k],0),observations,summaries,leaveOneBrandOut});
}
for(const area of areas){
 for(const day of ['weekday','weekend'])for(const direction of ['fewer','more']){
  const ranks=scenarios.map(s=>ranking(s,area,day,direction));
  const names=ranks.map(r=>r.slice(0,10).map(b=>b.geoid));
  result.areas.push({name:area.name,day,direction,groups:ranks[0].length,scenarios:scenarios.map((s,i)=>({name:s.name,winner:ranks[i][0]?.geoid,top10:names[i],keptFromOriginal:names[i].filter(id=>names[0].includes(id)).length,keptFromCorrected:names[i].filter(id=>names[1].includes(id)).length,scoreRange:[ranks[i].at(-1)?.score,ranks[i][0]?.score]}))});
 }
}
// Check one consequential score independently from the production reducer.
for(const s of scenarios){const r=s.model.run(`computeComposite('weekday',${JSON.stringify(s.weights)},'fewer').byId.get('360470129014')`);assert(Math.abs(r.score-Object.keys(s.weights).reduce((sum,k)=>sum+r.scores[k]*s.weights[k]/100,0))<1e-9);}
const output=process.argv[2]||'docs/coordination/evidence/coffee-tenure-evaluation.json';
fs.writeFileSync(output,JSON.stringify(result,null,2)+'\n');
console.log(JSON.stringify(result.scenarios.map(s=>({name:s.name,weights:s.weights,...s.summaries,leaveOneBrandOut:s.leaveOneBrandOut})),null,2));

// Fixed policy comparison, never fitted to historical outcomes.
// Run from checkout root: node scripts/evaluate_shared_demand.cjs [output.json]
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const {execFileSync}=require('node:child_process');
const baseline='9013f952294f5f515b9c49a0ddaf40c555957321';
// Archive the evaluated policy so later runtime profiles do not rewrite this evidence.
const evaluated='8bcd6704087a753a8ffc83e7f46d50d39fa32362';
function load(historical){
 const context=vm.createContext({});
 for(const name of ['component-definitions','discovery-data','land-eligibility','commercial-sites','census-data','composite-model','radius-model','radius-streets','radius-location']){
  const file='prototype/'+name+'.js';
  vm.runInContext(execFileSync('git',['show',(historical?baseline:evaluated)+':'+file],{encoding:'utf8',maxBuffer:20e6}),context);
 }
 return code=>vm.runInContext(code,context);
}
const old=load(true),current=load(false),prior=old('({...defaultCompositeWeights})'),revised=current('({...defaultCompositeWeights})');
const demand=['traffic','households','jobs','destinations','transit','retail'];
const budgets=[50,60,70];
const scenarios=[{name:'prior',weights:prior},...budgets.map(b=>({name:'demand-'+b,weights:Object.fromEntries(Object.entries(prior).map(([k,w])=>[k,w*(demand.includes(k)?b/80:(100-b)/20)]))}))];
assert.deepEqual(JSON.parse(JSON.stringify(revised)),scenarios.find(s=>s.name==='demand-60').weights);
const areas=current(`[{name:'Brooklyn',pin:[-73.95,40.65],radius:10},...['Downtown Brooklyn','Williamsburg','Park Slope','Sunset Park','Bay Ridge','Flatbush'].map(name=>({name,pin:brooklynLocationSearch.resolve(name)[0].pin,radius:.5}))]`);
const output={baselineCommit:baseline,unit:'One commercially eligible recommendation per Census block group; all 2,106 eligible groups remain the percentile baseline.',policy:'Fixed 60% default demand budget; preserve original internal proportions; income and cafes split remaining budget equally. Owner edits remain unrestricted. No success-outcome calibration.',scenarios,areas:[]};
for(const area of areas)for(const day of ['weekday','weekend'])for(const preference of ['fewer','more']){
 const ranks=scenarios.map(s=>current(`rankRadiusBlocks(${JSON.stringify(area.pin)},${area.radius},'${day}',${JSON.stringify(s.weights)},'${preference}',{requireCommercial:true}).recommendations`));
 const reference=old(`rankRadiusBlocks(${JSON.stringify(area.pin)},${area.radius},'${day}',${JSON.stringify(prior)},'${preference}',{requireCommercial:true}).recommendations`);
 assert.equal(reference.length,ranks[0].length);
 reference.forEach((r,i)=>{assert.equal(r.geoid,ranks[0][i].geoid);assert(Math.abs(r.score-ranks[0][i].score)<1e-9);});
 const before=new Map(ranks[0].map((r,i)=>[r.geoid,{...r,rank:i+1}]));
 const after=ranks[2],afterRank=new Map(after.map((r,i)=>[r.geoid,i+1]));
 const serialize=r=>{
  const b=before.get(r.geoid),points=Object.fromEntries(Object.keys(revised).map(k=>[k,r.percentiles[k]*(revised[k]-prior[k])/100]));
  assert(Math.abs(r.score-b.score-Object.values(points).reduce((s,v)=>s+v,0))<1e-9);
  return {geoid:r.geoid,name:r.name,pin:r.pin,priorRank:b.rank,rank:afterRank.get(r.geoid),priorScore:b.score,score:r.score,rankGain:b.rank-afterRank.get(r.geoid),points};
 };
 output.areas.push({name:area.name,day,preference,groups:before.size,top10:after.slice(0,10).map(serialize),formerTop10:ranks[0].slice(0,10).map(r=>serialize(after[afterRank.get(r.geoid)-1])),biggestGains:[...after].sort((a,b)=>(before.get(b.geoid).rank-afterRank.get(b.geoid))-(before.get(a.geoid).rank-afterRank.get(a.geoid))).slice(0,5).map(serialize),sensitivity:ranks.slice(1).map((rows,i)=>({budget:budgets[i],winner:rows[0]?.geoid,keptPriorTop10:rows.slice(0,10).filter(r=>ranks[0].slice(0,10).some(b=>b.geoid===r.geoid)).length,top10:rows.slice(0,10).map(r=>r.geoid)})),ranks:after.map(r=>[r.geoid,before.get(r.geoid).rank,afterRank.get(r.geoid),before.get(r.geoid).score,r.score])});
}
const path=process.argv[2]||'docs/coordination/evidence/shared-demand-budget.json';
// One area per line keeps the full rank ledger inspectable without a sprawling diff.
fs.writeFileSync(path,'{\n"baselineCommit":'+JSON.stringify(output.baselineCommit)+',\n"unit":'+JSON.stringify(output.unit)+',\n"policy":'+JSON.stringify(output.policy)+',\n"scenarios":'+JSON.stringify(scenarios)+',\n"areas":[\n'+output.areas.map(a=>JSON.stringify(a)).join(',\n')+'\n]}\n');
console.log(JSON.stringify(output.areas.filter(a=>a.day==='weekday'&&a.preference==='fewer').map(({name,groups,top10,sensitivity})=>({name,groups,top10:top10.map(({name,geoid,rank,priorRank,priorScore,score})=>({name,geoid,rank,priorRank,priorScore,score})),sensitivity})),null,2));

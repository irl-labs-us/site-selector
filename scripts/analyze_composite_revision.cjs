// Run from repository root. Output is reproducible from tracked inputs and the prior model commit.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),{execFileSync}=require('node:child_process');
const prior='9b702487fff89666af9c2c0defdea0a766c2b519';
const evaluated='78574588eceb29192575000ded1743c8c43d702c'; // Historical fixed-share/subway revision, before retail screening.
function model(historical=false){
 const context=vm.createContext({console});
 for(const name of ['component-definitions','discovery-data','land-eligibility','census-data','composite-model','radius-model','radius-streets','radius-location']){
  const path='prototype/'+name+'.js';
  vm.runInContext(execFileSync('git',['show',(historical?prior:evaluated)+':'+path],{encoding:'utf8',maxBuffer:20e6}),context);
 }
 return {context,weights:vm.runInContext('({...defaultCompositeWeights})',context)};
}
const old=model(true),next=model();
function invoke(m,code){return vm.runInContext(code,m.context);}
const areas=invoke(next,`[{name:'Brooklyn',pin:[-73.95,40.65],radius:10},...['Downtown Brooklyn','Williamsburg','Park Slope','Sunset Park','Bay Ridge','Flatbush'].map(name=>({name,pin:brooklynLocationSearch.resolve(name)[0].pin,radius:.5}))]`);
function ranking(m,area,w=m.weights){return invoke(m,`rankRadiusBlocks(${JSON.stringify(area.pin)},${area.radius},'weekday',${JSON.stringify(w)},'fewer').blocks`);}
function unique(rows){return [...new Set(rows.map(r=>r.geoid))];}
function overlap(a,b){return b.filter(x=>a.includes(x)).length;}
const result={priorCommit:prior,weights:next.weights,areas:[]};
for(const area of areas){
 const before=ranking(old,area),after=ranking(next,area),scenarios=[];
 for(const [key,share] of Object.entries(next.weights).filter(([,w])=>w>0)){
  for(const change of [-1,1]){
   const weights=invoke(next,`changeCompositeShare(defaultCompositeWeights,'${key}',${share+change})`);
   const rank=ranking(next,area,weights),byId=new Map(after.map(b=>[b.id,b]));
   const maxChange=Math.max(...rank.map(b=>Math.abs(b.score-byId.get(b.id).score)));
   assert(maxChange<=1+1e-9);
   scenarios.push({key,change,maxScoreChange:maxChange,top10GroupKept:overlap(unique(after).slice(0,10),unique(rank).slice(0,10)),winnerChanged:after[0].geoid!==rank[0].geoid});
  }
 }
 result.areas.push({...area,streets:after.length,top10GroupKeptFromPrior:overlap(unique(before).slice(0,10),unique(after).slice(0,10)),priorWinner:before[0].geoid,newWinner:after[0].geoid,scenarios});
}
result.coverage=invoke(next,`(()=>{const rows=[...computeComposite('weekday',defaultCompositeWeights,'fewer').byId.values()];return Object.fromEntries(['transit','wealth','rent'].map(key=>[key,{observed:rows.filter(r=>!r.imputed.includes(key)).length,imputed:rows.filter(r=>r.imputed.includes(key)).length,median:computeComposite('weekday',defaultCompositeWeights,'fewer').stats[key].median}]));})()`);
result.oldStress=invoke(old,`(()=>{const a=computeComposite('weekday',{traffic:.1,rent:.1},'fewer'),b=computeComposite('weekday',{traffic:.2,rent:.1},'fewer');return Math.max(...[...a.byId].map(([id,row])=>Math.abs(row.score-b.byId.get(id).score)));})()`);
result.newStress=invoke(next,`(()=>{const w=normalizedCompositeWeights({traffic:.1,rent:.1}),a=computeComposite('weekday',w,'fewer'),b=computeComposite('weekday',changeCompositeShare(w,'traffic',51),'fewer');return Math.max(...[...a.byId].map(([id,row])=>Math.abs(row.score-b.byId.get(id).score)));})()`);
fs.writeFileSync(process.argv[2]||'/private/tmp/ss-composite-revision.json',JSON.stringify(result,null,2));
console.log(JSON.stringify({coverage:result.coverage,oldStress:result.oldStress,newStress:result.newStress,areas:result.areas.map(a=>({name:a.name,top10GroupKeptFromPrior:a.top10GroupKeptFromPrior,winnerChanged:a.priorWinner!==a.newWinner,maxOnePointChange:Math.max(...a.scenarios.map(s=>s.maxScoreChange)),minTop10GroupKept:Math.min(...a.scenarios.map(s=>s.top10GroupKept)),onePointWinnerChanges:a.scenarios.filter(s=>s.winnerChanged).length}))},null,2));

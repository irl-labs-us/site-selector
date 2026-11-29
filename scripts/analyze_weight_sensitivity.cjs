// Run from repository root: node scripts/analyze_weight_sensitivity.cjs [output.json]
const fs=require('node:fs'),vm=require('node:vm');
// Historical vote-control analysis. Use analyze_composite_revision.cjs for the current share controls.
const {execFileSync}=require('node:child_process');
const ctx=vm.createContext({console});
for(const file of ['component-definitions','discovery-data','land-eligibility','census-data','composite-model','radius-model','radius-streets','radius-location']){
 vm.runInContext(execFileSync('git',['show','9b702487fff89666af9c2c0defdea0a766c2b519:prototype/'+file+'.js'],{encoding:'utf8',maxBuffer:20e6}),ctx,{filename:file});
}
const result=vm.runInContext(`(()=>{
 const weights={...defaultCompositeWeights},keys=Object.keys(compositeLabels);
 const baseline=computeComposite('weekday',weights,'fewer');
 const records=[...baseline.byId].map(([id,row])=>({id,...row}));
 const matrix=new Map(records.map(row=>[row.id,row.scores]));
 const calc=(id,w)=>{const total=Object.values(w).reduce((s,x)=>s+x,0);return total?keys.reduce((s,k)=>s+matrix.get(id)[k]*(w[k]||0)/total,0):null;};
 const quant=(values,q)=>{const s=values.slice().sort((a,b)=>a-b);return s[Math.floor(q*(s.length-1))];};
 const mean=values=>values.reduce((s,v)=>s+v,0)/values.length;
 const overlap=(a,b)=>{const ids=new Set(a);return b.filter(id=>ids.has(id)).length;};
 const point=(name)=>brooklynLocationSearch.resolve(name)[0].pin;
 const areas=[{name:'Brooklyn',pin:[-73.95,40.65],radius:10},...['Downtown Brooklyn','Williamsburg','Park Slope','Sunset Park','Bay Ridge','Flatbush'].map(name=>({name,pin:point(name),radius:.5}))];
 function ranked(streets,w){return streets.map(b=>({...b,score:calc(b.geoid,w)})).sort((a,b)=>b.score-a.score||a.distanceMiles-b.distanceMiles||a.id.localeCompare(b.id));}
 function unique(streets){const seen=new Set();return streets.filter(b=>!seen.has(b.geoid)&&seen.add(b.geoid));}
 function pins(streets,zoom){const selected=[];const lonToX=lon=>256*2**zoom*(lon+180)/360;const latToY=lat=>256*2**zoom*(1-Math.asinh(Math.tan(lat*Math.PI/180))/Math.PI)/2;for(const row of streets){const xy=[lonToX(row.pin[0]),latToY(row.pin[1])];if(selected.some(p=>Math.hypot(p.xy[0]-xy[0],p.xy[1]-xy[1])<55))continue;selected.push({id:row.id,xy});if(selected.length===20)break;}return selected.map(p=>p.id);}
 const dataAreas=areas.map(area=>{
   const streets=rankRadiusBlocks(area.pin,area.radius,'weekday',weights,'fewer').blocks;
   const zoom=area.radius===10?12:15;
   const groups=unique(streets),basePins=pins(streets,zoom);
   const oneStep=[];
   for(const key of keys)for(const direction of [-1,1]){
     const step=+(weights[key]+direction*.1).toFixed(1);
     if(step<0||step>3)continue;
     const next={...weights,[key]:step},after=ranked(streets,next),nextGroups=unique(after);
     const deltas=after.map(b=>Math.abs(b.score-calc(b.geoid,weights)));
     const colors=after.filter(b=>Math.min(4,Math.floor(b.score/20))!==Math.min(4,Math.floor(calc(b.geoid,weights)/20))).length;
     oneStep.push({key,step,delta:direction*.1,maxScoreChange:Math.max(...deltas),meanScoreChange:mean(deltas),top10StreetKept:overlap(streets.slice(0,10).map(b=>b.id),after.slice(0,10).map(b=>b.id)),top10GroupKept:overlap(groups.slice(0,10).map(b=>b.geoid),nextGroups.slice(0,10).map(b=>b.geoid)),top1Changed:streets[0].geoid!==after[0].geoid,changedColorShare:colors/streets.length,pinsKept:overlap(basePins,pins(after,zoom))});
   }
   const sweeps=keys.map(key=>{
     const outcomes=[];
     for(let step=0;step<=30;step++){
       const next={...weights,[key]:step/10},rank=ranked(streets,next);
       outcomes.push({weight:step/10,winner:rank[0].geoid,top10:unique(rank).slice(0,10).map(b=>b.geoid)});
     }
     const fits=streets.map(b=>matrix.get(b.geoid)[key]);
     const totalUnique=new Set(fits).size;
     return {key,distinctFits:totalUnique,fitRange:[Math.min(...fits),Math.max(...fits)],top1Winners:new Set(outcomes.map(o=>o.winner)).size,outcomes};
   });
   const margin=groups.length>1?groups[0].score-groups[1].score:null;
   return {...area,streetCount:streets.length,groupCount:groups.length,top10UniqueGroups:new Set(streets.slice(0,10).map(b=>b.geoid)).size,winner:groups[0].geoid,runnerUp:groups[1]?.geoid,topGroupMargin:margin,mapPinCount:basePins.length,zoom,oneStep,sweeps};
 });
 const distributions=keys.map(key=>{
   const raw=records.filter(r=>!r.imputed.includes(key)).map(r=>r.values[key]);
   const fits=records.map(r=>r.scores[key]),freq=new Map();
   for(const x of fits)freq.set(x,(freq.get(x)||0)+1);
   return {key,label:compositeLabels[key],weight:weights[key],share:weights[key]/11,observed:raw.length,imputed:records.length-raw.length,zeroShare:raw.filter(x=>x===0).length/raw.length,distinctRaw:new Set(raw).size,fitSD:Math.sqrt(mean(fits.map(x=>(x-mean(fits))**2))),largestFitTie:Math.max(...freq.values())/records.length,fitP10:quant(fits,.1),fitP90:quant(fits,.9)};
 });
 // Confirm the optimized sweep is numerically identical to the production scorer.
 for(const key of keys){
   const test={...weights,[key]:Math.min(3,weights[key]+.1)},actual=computeComposite('weekday',test,'fewer');
   for(const [id,row] of actual.byId)if(Math.abs(calc(id,test)-row.score)>1e-10)throw Error('Sweep differs from production model');
 }
 const comparisons=keys.map(a=>({key:a,with:keys.map(b=>{
   const x=records.map(r=>r.scores[a]),y=records.map(r=>r.scores[b]),mx=mean(x),my=mean(y);
   const numerator=x.reduce((s,v,i)=>s+(v-mx)*(y[i]-my),0);
   return {key:b,correlation:numerator/Math.sqrt(x.reduce((s,v)=>s+(v-mx)**2,0)*y.reduce((s,v)=>s+(v-my)**2,0))};
 })}));
 const stressWeights=Object.fromEntries(keys.map(k=>[k,0]));
 stressWeights.traffic=.1;stressWeights.rent=.1;
 const stressNext={...stressWeights,traffic:.2};
 const stressDelta=records.map(r=>Math.abs(calc(r.id,stressNext)-calc(r.id,stressWeights)));
 const sensitivity=keys.map(key=>{
   const off={...weights,[key]:0},high={...weights,[key]:3};
   const deltas=records.map(r=>Math.abs(calc(r.id,high)-calc(r.id,off)));
   return {key,meanFullSweepScoreChange:mean(deltas),maxFullSweepScoreChange:Math.max(...deltas),minTop10GroupKeptAcrossSweep:Math.min(...dataAreas.flatMap(a=>{const base=unique(rankRadiusBlocks(a.pin,a.radius,'weekday',weights,'fewer').blocks).slice(0,10).map(b=>b.geoid);return a.sweeps.find(s=>s.key===key).outcomes.map(o=>overlap(base,o.top10));}))};
 });
 return {weights,groupCount:records.length,areas:dataAreas,distributions,correlations:comparisons,sensitivity,lowTotalStress:{before:stressWeights,after:stressNext,maxScoreChange:Math.max(...stressDelta),meanScoreChange:mean(stressDelta)}};
})()`,ctx);
fs.writeFileSync(process.argv[2]||'/private/tmp/ss-sensitivity-results.json',JSON.stringify(result,null,2));
console.log('Sensitivity analysis written for',result.groupCount,'eligible groups to',process.argv[2]||'/private/tmp/ss-sensitivity-results.json');

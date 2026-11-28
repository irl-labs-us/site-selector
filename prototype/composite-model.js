// Agent-selected pilot weights, adjustable in Filters. These are hypotheses for field review.
const defaultCompositeWeights={traffic:3,households:2,jobs:1.5,wealth:1,destinations:1,transit:.5,cafes:1};
const compositeLabels={
  traffic:'Morning foot traffic',households:'Household density',jobs:'Workplace density',
  wealth:'Resident income context',destinations:'Schools and libraries',transit:'Transit stations',cafes:'Café competition'
};
let compositeCache=null;
function percentileValues(rows,key,inverse=false){
  const ordered=rows.filter(p=>Number.isFinite(p[key])).sort((a,b)=>a[key]-b[key]);
  const ranks=new Map(),count=ordered.length;
  for(let i=0;i<count;){
    let end=i+1;
    while(end<count&&ordered[end][key]===ordered[i][key])end++;
    const raw=count>1?100*((i+end-1)/2)/(count-1):50;
    for(let j=i;j<end;j++)ranks.set(ordered[j].geoid,inverse?100-raw:raw);
    i=end;
  }
  return ranks;
}
function computeComposite(day,weights,cafePreference){
  const signature=JSON.stringify([day,weights,cafePreference]);
  if(compositeCache?.signature===signature)return compositeCache;
  const rows=censusHeatmap.features.map(f=>f.properties);
  const metricKeys={traffic:day==='weekend'?'weekendTraffic':'weekdayTraffic',households:'householdDensity',jobs:'jobsDensity',
    destinations:'destinationsDensity',transit:'transitDensity',cafes:'cafesDensity'};
  const normalized=Object.fromEntries(Object.entries(metricKeys).map(([metric,key])=>[metric,percentileValues(rows,key,metric==='cafes'&&cafePreference==='fewer')]));
  const income=percentileValues(rows,'medianIncome'),high=percentileValues(rows,'highIncomeShare'),burden=percentileValues(rows,'rentBurdenShare',true);
  const active=Object.keys(compositeLabels).filter(k=>Number.isFinite(weights[k])&&weights[k]>0);
  const total=active.reduce((s,k)=>s+weights[k],0);
  const byId=new Map();
  for(const p of rows){
    const scores=Object.fromEntries(Object.keys(metricKeys).map(k=>[k,normalized[k].get(p.geoid)??null]));
    scores.wealth=[income,high,burden].every(m=>m.has(p.geoid))?(income.get(p.geoid)+high.get(p.geoid)+burden.get(p.geoid))/3:null;
    const values=Object.fromEntries(Object.entries(metricKeys).map(([k,v])=>[k,p[v]]));
    values.wealth=scores.wealth;
    const known=active.filter(k=>Number.isFinite(scores[k]));
    const coverage=total?100*known.reduce((s,k)=>s+weights[k],0)/total:0;
    const score=total&&known.length===active.length?active.reduce((s,k)=>s+scores[k]*weights[k]/total,0):null;
    byId.set(p.geoid,{values,scores,score,coverage,active,total});
    p.compositeScore=score;
    p.incomeContext=scores.wealth;
  }
  const stats=Object.fromEntries(Object.keys(compositeLabels).map(k=>{
    const sorted=[...byId.values()].map(row=>row.values[k]).filter(Number.isFinite).sort((a,b)=>a-b);
    return [k,{count:sorted.length,median:sorted.length?(sorted[Math.floor((sorted.length-1)/2)]+sorted[Math.floor(sorted.length/2)])/2:null}];
  }));
  compositeCache={signature,byId,stats};return compositeCache;
}
function compositeBreakdown(p){
  const row=computeComposite(radiusSearch.day,radiusSearch.weights,radiusSearch.cafePreference).byId.get(p.geoid);
  const units={traffic:'pedestrians/hour per segment',households:'households/km²',jobs:'primary jobs/km²',wealth:'income-context index/100',destinations:'destinations/km²',transit:'stations/km²',cafes:'cafés/km²'};
  return '<p><strong>Area opportunity score '+(row.score===null?'unavailable':num(row.score,1)+'/100')+'</strong><br>Evidence coverage '+num(row.coverage)+'% of enabled weight</p><ul>'+
    row.active.map(k=>'<li>'+compositeLabels[k]+' · '+num(row.values[k],1)+' '+units[k]+' · '+num(100*radiusSearch.weights[k]/row.total,1)+'% weight · '+
      (row.scores[k]===null?'missing':'fit '+num(row.scores[k],1)+'/100; contributes '+num(row.scores[k]*radiusSearch.weights[k]/row.total,1)+' points')+'</li>').join('')+'</ul>'+
    '<p>Compared with measured Brooklyn block groups. The map and street recommendations use this same score. Nearby stretches in one group share its score.</p>'+
    '<details><summary>What still needs a storefront check?</summary><p>Current asking rent and extra charges, confirmed vacancy, usable indoor area and seating, plumbing and build-out costs, permitted use, outdoor rights, ownership and 311/DOB issues need unit-specific verification. Park entrance access and competitor hours/seating also need better coverage.</p></details>';
}

// Agent-selected pilot weights, adjustable in Filters. These are hypotheses for field review.
const defaultCompositeWeights={traffic:3,households:2,jobs:1.5,wealth:1,destinations:1,transit:.5,cafes:1,trend:0,rent:1};
const compositeLabels={
  traffic:'Morning foot traffic',households:'Household density',jobs:'Workplace density',
  wealth:'Resident income context',destinations:'Schools and libraries',transit:'Transit stations',cafes:'Café competition',trend:'Resident income trend',rent:'Estimated commercial rent'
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
  const rows=censusHeatmap.features.map(f=>f.properties).filter(p=>p.siteEligible!==false);
  const metricKeys={traffic:day==='weekend'?'weekendTraffic':'weekdayTraffic',households:'householdDensity',jobs:'jobsDensity',
    destinations:'destinationsDensity',transit:'transitDensity',cafes:'cafesDensity',trend:'incomeTrend',rent:'commercialRent'};
  const normalized=Object.fromEntries(Object.entries(metricKeys).map(([metric,key])=>[metric,percentileValues(rows,key,metric==='rent'||metric==='cafes'&&cafePreference==='fewer')]));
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
    byId.set(p.geoid,{values,scores,score:null,coverage,active,total,imputed:[]});
    p.incomeContext=scores.wealth;
  }
  const stats=Object.fromEntries(Object.keys(compositeLabels).map(k=>{
    const sorted=[...byId.values()].map(row=>row.values[k]).filter(Number.isFinite).sort((a,b)=>a-b);
    return [k,{count:sorted.length,median:sorted.length?(sorted[Math.floor((sorted.length-1)/2)]+sorted[Math.floor(sorted.length/2)])/2:null}];
  }));
  for(const k of Object.keys(compositeLabels)){
    const observed=[...byId.values()].filter(row=>Number.isFinite(row.values[k]));
    const fits=observed.map(row=>row.scores[k]).filter(Number.isFinite).sort((a,b)=>a-b);
    stats[k].medianFit=fits.length?(fits[Math.floor((fits.length-1)/2)]+fits[Math.floor(fits.length/2)])/2:null;
  }
  for(const p of rows){
    const row=byId.get(p.geoid);
    for(const k of Object.keys(compositeLabels)){
      if(!Number.isFinite(row.values[k])&&Number.isFinite(stats[k].median)){
        row.values[k]=stats[k].median;
        row.scores[k]=stats[k].medianFit;
        row.imputed.push(k);
      }
    }
    row.score=total&&active.every(k=>Number.isFinite(row.scores[k]))?active.reduce((s,k)=>s+row.scores[k]*weights[k]/total,0):null;
    p.compositeScore=row.score;
  }
  compositeCache={signature,byId,stats};return compositeCache;
}
function compositeBreakdown(p){
  const row=computeComposite(radiusSearch.day,radiusSearch.weights,radiusSearch.cafePreference).byId.get(p.geoid);
  const strongest=row.active.filter(k=>Number.isFinite(row.scores[k])&&!row.imputed.includes(k)).sort((a,b)=>row.scores[b]-row.scores[a]).slice(0,2);
  const missing=row.active.filter(k=>row.scores[k]===null);
  const substituted=row.active.filter(k=>row.imputed.includes(k));
  return '<div class="composite-summary"><strong class="composite-score">'+(row.score===null?'Score unavailable':num(row.score,1)+'<small> / 100</small>')+'</strong><p>'+(
    missing.length?'Missing '+missing.map(k=>compositeLabels[k]).join(', '):
    row.active.length&&!strongest.length?'Median baseline used':row.active.length?'Strongest signals: '+strongest.map(k=>compositeLabels[k].toLowerCase()).join(' and '):'Turn on components to calculate a score.'
  )+'</p>'+(substituted.length?'<p class="meta">Median used for '+substituted.map(k=>compositeLabels[k].toLowerCase()).join(', ')+'.</p>':'')+'<details><summary>Show calculation</summary><div class="calculation-detail"><p>Evidence coverage '+num(row.coverage)+'% of enabled weight</p><ul>'+
    row.active.map(k=>'<li>'+compositeLabels[k]+': '+componentComparison(row.values[k],computeComposite(radiusSearch.day,radiusSearch.weights,radiusSearch.cafePreference).stats[k].median,k)+(row.imputed.includes(k)?' (median used)':'')+' · '+
      (row.scores[k]===null?'missing':num(row.scores[k]*radiusSearch.weights[k]/row.total,1)+' points · '+num(100*radiusSearch.weights[k]/row.total,1)+'% weight')+'</li>').join('')+'</ul>'+
    '<p>Compared with measured Brooklyn block groups. Nearby stretches in one group share its score. Rent, vacancy and build-out require storefront verification.</p></div></details></div>';
}

function componentComparison(value,median,key){
  if(!Number.isFinite(value)||!Number.isFinite(median))return 'Unavailable';
  const difference=value-median;
  if(Math.abs(difference)<.000001)return 'At median';
  const direction=difference>0?'above':'below';
  if(key==='rent'&&median!==0)return num(Math.abs(100*difference/Math.abs(median)),1)+'% '+(difference>0?'higher':'lower')+' rent';
  if(median===0&&key!=='wealth'&&key!=='trend')return num(Math.abs(difference),1)+' more than median (0)';
  if(key==='wealth'||key==='trend')return num(Math.abs(difference),1)+' '+(key==='trend'?'percentage points':'points')+' '+direction+' median';
  return num(Math.abs(100*difference/Math.abs(median)),1)+'% '+direction+' median';
}

// Owner-approved area-fit profile; not a survival-fitted model.
const compositeScoringKeys=['traffic','wealth','retail'];
const compositeContextKeys=['transit','rent','cafes'];
const compositeProfileVersion=3;
const compositeDemandKeys=['traffic'];
const defaultCompositeWeights={traffic:60,households:0,jobs:0,wealth:20,destinations:0,transit:0,cafes:0,trend:0,rent:0,retail:20};
function compositeDemandShare(weights){
  const normalized=normalizedCompositeWeights(weights);
  return compositeDemandKeys.reduce((sum,key)=>sum+normalized[key],0);
}
function compositeBudgetSummary(weights){
  return 'Modeled traffic: '+num(compositeDemandShare(weights),1)+'% of the score. Subway access, rent and café counts are context only.';
}
function restoredCompositeSettings(saved={}){
  const updated=saved.compositeProfileVersion!==compositeProfileVersion;
  return {compositeProfileVersion,compositeUpdated:updated,
    weights:updated?{...defaultCompositeWeights}:normalizedCompositeWeights(saved.weights||defaultCompositeWeights),
    rememberedWeights:updated?{}:Object.fromEntries(compositeScoringKeys.filter(k=>Number.isFinite(saved.rememberedWeights?.[k])&&saved.rememberedWeights[k]>0).map(k=>[k,saved.rememberedWeights[k]])),
    // Legacy navigation field only; café direction cannot affect the score.
    cafePreference:'more',requireCommercial:false};
}
function compositeProfileNotice(){
  return radiusSearch.compositeUpdated?'<p class="meta" role="status">Your previous scoring settings were replaced with the new 60% traffic, 20% income, 20% retail-property profile. Café counts no longer affect the score; the retail-site requirement is off.</p>':'';
}
// UI weights share a fixed 100% budget. Scoring also accepts other positive weights.
function normalizedCompositeWeights(weights){
  const clean=Object.fromEntries(Object.keys(defaultCompositeWeights).map(k=>[k,compositeScoringKeys.includes(k)&&Number.isFinite(weights[k])?Math.max(0,weights[k]):0]));
  const total=Object.values(clean).reduce((s,w)=>s+w,0);
  return Object.fromEntries(Object.entries(clean).map(([k,w])=>[k,total?w*100/total:0]));
}
function changeCompositeShare(weights,key,share){
  const next=normalizedCompositeWeights(weights);
  if(!compositeScoringKeys.includes(key)||!Number.isFinite(share))return next;
  const target=Math.max(0,Math.min(100,share));
  const others=Object.keys(next).filter(k=>k!==key&&next[k]>0);
  const remainder=others.reduce((s,k)=>s+next[k],0);
  if(!remainder){next[key]=target>0?100:0;return next;}
  for(const k of others)next[k]=next[k]*(100-target)/remainder;
  next[key]=target;
  return next;
}
function toggleCompositeComponent(weights,key,on,remembered={}){
  if(!on)return changeCompositeShare(weights,key,0);
  const restore=remembered[key]>0&&remembered[key]<100?remembered[key]:(defaultCompositeWeights[key]||10);
  return changeCompositeShare(weights,key,restore);
}
function weightControlsLocked(weights,key){
  return !(weights[key]>0)||Object.values(weights).filter(w=>w>0).length===1;
}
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
    destinations:'destinationsDensity',transit:'transitWalkMinutes',cafes:'cafesNearby400m',trend:'incomeTrend',rent:'commercialRent',retail:'retailSites400m'};
  const normalized=Object.fromEntries(Object.entries(metricKeys).map(([metric,key])=>[metric,percentileValues(rows,key,metric==='rent'||metric==='transit'||metric==='cafes'&&cafePreference==='fewer')]));
  const income=percentileValues(rows,'medianIncome');
  const active=compositeScoringKeys.filter(k=>Number.isFinite(weights[k])&&weights[k]>0);
  const total=active.reduce((s,k)=>s+weights[k],0);
  const byId=new Map();
  for(const p of rows){
    const scores=Object.fromEntries(Object.keys(metricKeys).map(k=>[k,normalized[k].get(p.geoid)??null]));
    scores.wealth=income.get(p.geoid)??null;
    const values=Object.fromEntries(Object.entries(metricKeys).map(([k,v])=>[k,p[v]]));
    values.wealth=p.medianIncome;
    const known=active.filter(k=>Number.isFinite(scores[k]));
    const coverage=total?100*known.reduce((s,k)=>s+weights[k],0)/total:0;
    byId.set(p.geoid,{values,scores,score:null,coverage,active,total,imputed:[]});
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
    row.active.length&&!strongest.length?'Median baseline used':row.active.length?'Strongest signals: '+strongest.map(k=>compositeLabels[k]).join(' and '):'Turn on components to calculate a score.'
  )+'</p>'+(substituted.length?'<p class="meta">Median used for '+substituted.map(k=>compositeLabels[k]).join(', ')+'.</p>':'')+'<details><summary>Show calculation</summary><div class="calculation-detail"><p>Evidence coverage '+num(row.coverage)+'% of enabled weight</p><ul>'+
    row.active.map(k=>'<li>'+componentName(k)+': '+componentValueAndChange(row.values[k],computeComposite(radiusSearch.day,radiusSearch.weights,radiusSearch.cafePreference).stats[k].median,k,row.imputed.includes(k))+' · '+
      (row.scores[k]===null?'missing':num(row.scores[k]*radiusSearch.weights[k]/row.total,1)+' points · '+num(100*radiusSearch.weights[k]/row.total,1)+'% weight')+'</li>').join('')+'</ul>'+
    '<p>Compared with measured Brooklyn block groups. Nearby stretches in one group share its score. Rent, vacancy and build-out require storefront verification.</p></div></details></div>';
}

function componentComparison(value,median,key){
  if(!Number.isFinite(value)||!Number.isFinite(median))return 'Unavailable';
  const difference=value-median;
  if(Math.abs(difference)<.000001)return 'At median';
  const direction=difference>0?'above':'below';
  if(key==='rent'&&median!==0)return num(Math.abs(100*difference/Math.abs(median)),1)+'% '+(difference>0?'higher':'lower')+' rent';
  if(median===0&&key!=='trend')return num(Math.abs(difference),1)+' above a median of zero';
  if(key==='trend')return num(Math.abs(difference),1)+' percentage points '+direction+' median';
  return num(Math.abs(100*difference/Math.abs(median)),1)+'% '+direction+' median';
}

function componentValueAndChange(value,median,key,imputed=false){
  if(!Number.isFinite(value))return '<strong class="metric-value">Unavailable</strong>';
  const units={traffic:'/hr/segment',households:'/km²',jobs:'/km²',wealth:'/yr',destinations:'/km²',transit:' min walk',cafes:' cafés/400 m',trend:'%',rent:'/sq ft/yr',retail:' properties/400 m'};
  const actual=key==='wealth'&&value===250001?'$250,000+/yr':(key==='rent'||key==='wealth'?'$':'')+num(value,key==='wealth'?0:1)+units[key];
  let delta='';
  if(Number.isFinite(median)){
    const difference=value-median;
    if(Math.abs(difference)<.000001)delta='<span class="metric-delta unchanged">— At median</span>';
    else{
      const pointMeasure=key==='trend';
      const amount=pointMeasure||median===0?Math.abs(difference):Math.abs(100*difference/Math.abs(median));
      const unit=key==='trend'?' pp':median===0?units[key]:'%';
      const up=difference>0;
      const description=componentComparison(value,median,key);
      delta='<span class="metric-delta '+(up?'increase':'decrease')+'" title="'+esc(description+' · median '+num(median,1)+units[key])+'" aria-label="'+esc(description)+'">'+(up?'↑ +':'↓ −')+num(amount,1)+unit+'</span>';
    }
  }
  return '<strong class="metric-value">'+esc(actual)+'</strong> '+delta+(imputed?' <small class="metric-estimate">median used</small>':'');
}

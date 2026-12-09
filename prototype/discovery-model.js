// The 9,700 candidates are the same connected three-edge stretches used in the
// MIT traffic-only screen. Each signal is percentile-ranked against that set.
const discoveryEvidence = (() => {
  const candidates = discoveryCorridors.map(([name,start,end,lon,lat,am,weekend,n,households,jobs,geoid]) => {
    const [medianIncome,incomeMoe,highIncomeShare,rentBurdenShare] = discoveryGroups[geoid] || [];
    return {id:[name,start,end,lon,lat].join('|'),name,bounds:[start,end],pin:[lon,lat],am,weekend,n,
      signals:{households,jobs,medianIncome:medianIncome??null,incomeMoe:incomeMoe??null,
        highIncomeShare:highIncomeShare??null,rentBurdenShare:rentBurdenShare??null,geoid}};
  });
  const byId=new Map(candidates.map(c=>[c.id,c]));
  const metrics = {am:c=>c.am,weekend:c=>c.weekend,households:c=>c.signals.households,
    jobs:c=>c.signals.jobs,highIncomeShare:c=>c.signals.highIncomeShare,
    housingHeadroom:c=>c.signals.rentBurdenShare===null?null:100-c.signals.rentBurdenShare};
  // Average-rank tied values. Missing evidence gets the neutral midpoint and
  // stays null in the displayed evidence to distinguish missing data from zero.
  for (const [name,get] of Object.entries(metrics)) {
    const ordered = candidates.map(get).filter(Number.isFinite).sort((a,b)=>a-b);
    const ranks = new Map();
    for (let lo=0;lo<ordered.length;) {
      let hi=lo+1;
      while (hi<ordered.length && ordered[hi]===ordered[lo]) hi++;
      ranks.set(ordered[lo], 100*(lo+hi-1)/(2*Math.max(1,ordered.length-1)));
      lo=hi;
    }
    for (const c of candidates) (c.ranks??={})[name] = ranks.get(get(c))??50;
  }
  const bounded=(v,defaultValue)=>Number.isFinite(v)?Math.max(0,Math.min(100,v)):defaultValue;
  function evaluate(c,{day='weekday',rush=55,purchasing=10}={}) {
    // Inputs express independent choices: purchasing reserves its share first,
    // then rush allocates the remaining weight between traffic and regulars.
    const priceWeight=bounded(purchasing,10)/100;
    const trafficWeight=(1-priceWeight)*bounded(rush,55)/100;
    const weights={traffic:trafficWeight,regulars:1-priceWeight-trafficWeight,purchasing:priceWeight};
    const weekend=day==='weekend';
    const components={
      traffic:c.ranks[weekend?'weekend':'am'],
      regulars:weekend?c.ranks.households:(c.ranks.households+c.ranks.jobs)/2,
      purchasing:(c.ranks.highIncomeShare+c.ranks.housingHeadroom)/2
    };
    const score=Object.keys(weights).reduce((s,k)=>s+weights[k]*components[k],0);
    return {...c,components,weights,score};
  }
  const distance=(a,b)=>Math.hypot((a[0]-b[0])*84500,(a[1]-b[1])*111100);
  function rank(options={}) {
    const limit=Number.isInteger(options.limit)?Math.max(0,Math.min(100,options.limit)):3;
    if (!limit)return [];
    const scored=candidates.map(c=>evaluate(c,options)).sort((a,b)=>
      b.score-a.score || a.name.localeCompare(b.name) || a.bounds.join(' ').localeCompare(b.bounds.join(' ')));
    const chosen=[];
    for (const c of scored) {
      if(chosen.some(p=>c.name===p.name||distance(c.pin,p.pin)<600))continue;
      chosen.push(c);
      if(chosen.length===limit)break;
    }
    return chosen;
  }
  function nearest(pin,options={}) {
    if(!Array.isArray(pin)||pin.length!==2||!pin.every(Number.isFinite))return null;
    let best=null,meters=300;
    for(const c of candidates){
      if(!eligibleBlockIds.has(c.id))continue;
      const d=distance(pin,c.pin);
      if(d<meters){meters=d;best=c;}
    }
    return best?{...evaluate(best,options),meters:Math.round(meters)}:null;
  }
  return {rank,nearest,lookup:(id,options)=>byId.has(id)?evaluate(byId.get(id),options):null,size:candidates.length};
})();
function rankBrooklynBlocks(options){return discoveryEvidence.rank(options)}
function nearestBrooklynBlock(pin,options){return discoveryEvidence.nearest(pin,options)}
// Café-model block faces (SS-BK-17) are looked up by their stretch ID; MIT stretches as before.
function lookupBrooklynBlock(id,options){
  if(typeof cafeModel!=='undefined'&&cafeModel.isId(id))return cafeModel.block(id,radiusSearch.cafeWeights,radiusSearch.day);
  return eligibleBlockIds.has(id)?discoveryEvidence.lookup(id,options):null;
}

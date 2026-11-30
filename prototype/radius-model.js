// The recommendation and choropleth share one block-group composite and borough-wide baseline.
// Legacy options.requireCommercial is ignored: the retail eligibility screen has been retired.
function rankRadiusBlocks(center,radiusMiles,day='weekday',weights=defaultCompositeWeights,cafePreference='more',options={}){
  const composite=computeComposite(day,weights,cafePreference);
  const blocks=[];
  if(!Array.isArray(center)||center.length!==2||!center.every(Number.isFinite)||Math.abs(center[0])>180||Math.abs(center[1])>90||!Number.isFinite(radiusMiles)||radiusMiles<=0){
    return {blocks,recommendations:[],stats:composite.stats,count:0};
  }
  const radians=Math.PI/180;
  for(const [index,row] of discoveryCorridors.entries()){
    if(!eligibleCorridors[index])continue;
    const commercial=commercialSiteData.metrics[index];
    const [name,start,end,lon,lat]=row;
    const h=Math.sin((lat-center[1])*radians/2)**2+Math.cos(center[1]*radians)*Math.cos(lat*radians)*Math.sin((lon-center[0])*radians/2)**2;
    const distanceMiles=2*3958.7613*Math.asin(Math.min(1,Math.sqrt(h)));
    if(distanceMiles>radiusMiles)continue;
    const data=composite.byId.get(row[10]);
    if(!data)continue;
    blocks.push({id:row.slice(0,5).join('|'),geoid:row[10],name,bounds:[start,end],pin:[lon,lat],distanceMiles,commercial,
      values:data?.values||{},percentiles:data?.scores||{},score:data?.score??null,coverage:data?.coverage??0,imputed:data?.imputed||[]});
  }
  blocks.sort((a,b)=>(b.score??-1)-(a.score??-1)||a.distanceMiles-b.distanceMiles||a.id.localeCompare(b.id));
  const seen=new Set();
  const recommendations=blocks.filter(block=>!seen.has(block.geoid)&&seen.add(block.geoid));
  return {blocks,recommendations,stats:composite.stats,count:blocks.length};
}

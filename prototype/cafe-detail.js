// SS-BK-17 block detail for a café-model block face: rank, café status with the catalogue cafés
// behind it, and every model input with its percentile among the 9,463 ranked block faces.
const cafeInputDisplay={
  restaurants_bakeries:[['restaurantsOnStretch','Restaurants on the block','count'],['bakeriesOnStretch','Bakeries on the block','count'],
    ['restaurants400m','Restaurants within 400 m','count'],['bakeries400m','Bakeries within 400 m','count']],
  income:[['incomeMedianD5','Median household income','money'],['incomeShare100kD5','Households over $100k','percent']],
  foot_traffic:[['weekdayTrafficContext','Weekday, per hour','count'],['weekendTrafficContext','Weekend, per hour','count']],
  density_access:[['householdDensityContext','Households per km²','count'],['jobsDensityContext','Jobs per km²','count'],
    ['destinationsDensityContext','Schools and libraries per km²','decimal'],['transitWalkMinutesContext','Walk to the subway','minutes']],
  retail:[['retailProperties400m','Retail properties within 400 m','count']]
};
const cafeGroupHeadings={restaurants_bakeries:'Restaurants and bakeries',income:'Household income',foot_traffic:'Foot traffic, modeled · 8–9 a.m.',
  density_access:'Households, jobs and subway access',retail:'Nearby retail'};
function cafeInputValue(v,kind){
  if(v===null||v===undefined)return 'Missing';
  if(kind==='money')return '$'+num(Math.round(v));
  if(kind==='percent')return num(v,0)+'%';
  if(kind==='minutes')return num(v,1)+' min';
  if(kind==='decimal')return num(v,1);
  return num(v);
}
function cafeInputRows(b){
  const at=name=>cafeModel.input[name];
  return cafeModel.groups.map(g=>'<h4 class="cafe-input-group">'+esc(cafeGroupHeadings[g])+'</h4>'+cafeInputDisplay[g].map(([name,label,kind])=>{
    const v=b.cafe.inputs[at(name)],p=b.cafe.inputPercentiles[at(name)];
    return '<div class="cafe-input"><span>'+esc(label)+'</span><strong>'+cafeInputValue(v,kind)+'</strong>'+
      (p===null||p===undefined?'<span class="cafe-bar cafe-bar-missing" role="img" aria-label="No value; the model used the typical value"></span>':
      '<span class="cafe-bar" role="img" aria-label="Percentile '+p+' among ranked blocks"><i style="width:'+Math.max(2,p)+'%"></i></span>')+'</div>';
  }).join('')).join('');
}
function cafeWhyUnclear(c){
  const reasons=[];
  if(c.class==='chain')reasons.push('a chain');
  if(c.class==='review')reasons.push('the type is unclear from the name');
  if(c.class==='unreviewed')reasons.push('the name has not been reviewed');
  if(c.kind==='ambiguous')reasons.push('it sits near a corner or the next block, so it may belong to another street');
  if(c.stale)reasons.push('its record is old');
  return reasons;
}
function cafeListHTML(b){
  if(!b.cafe.cafes.length)return '';
  const source=c=>c.source==='dohmh'?'city inspection records':'Overture places';
  const labelled=b.cafe.status==='cafe';
  return '<section class="card cafe-places"><h3>'+(labelled?'Café on this block':b.cafe.status==='confirmed'?'Cafés and source records':'Places that may be cafés')+'</h3><ul>'+b.cafe.cafes.map(c=>{
    const why=labelled?[]:cafeWhyUnclear(c);
    return '<li><strong>'+esc(c.name)+'</strong><small>'+esc(source(c))+(c.latest_inspection?' · inspected '+esc(c.latest_inspection):'')+
      (why.length?' · unclear: '+esc(why.join('; ')):labelled?' · checked by hand for the training data':c.class==='independent'?' · independent café':'')+'</small>'+(window.cafeConfirmations?.controls(b,c)||'')+'</li>';
  }).join('')+'</ul><p class="meta">Names appear as the source records them. A listing is not proof the café is open today.</p></section>';
}
// The same actions as the block overview before SS-BK-17. Rent needs a linked MIT stretch.
function cafeBlockActions(b){
  const savedId=savedBlockId(b),watched=!!savedId,linked=b.cafe.link,owner=!!window.cafeSetup?.snapshot().address;
  const count=window.areaExplorer?areaExplorer.matchingListings([b],{blockScope:true}).length:0;
  return '<div class="workspace-actions">'+(owner?'<button data-owner-scenario="'+esc(b.id)+'">Compare with my café worksheet</button>':'')+'<button class="primary" data-listings-block="'+esc(b.id)+'">View listing leads</button>'+
    (linked&&!owner?'<button data-rent-block="'+esc(b.id)+'">Estimate rent here</button>':'')+
    '<button type="button" data-investigate-block="'+esc(b.id)+'">Investigate a location</button>'+
    '<button data-watch="'+esc(savedId||b.id)+'" aria-pressed="'+watched+'">'+(watched?'Remove from saved blocks':'Save this block')+'</button></div>'+
    '<p class="meta">'+(count?count+' recorded listing '+(count===1?'lead':'leads')+' near this block.':'No storefront leads recorded near this block. Check for lease signs when you walk it.')+
    (linked?'':owner?' No linked morning-traffic evidence; your financial what-if can still use your own sales assumptions.':' Rent estimates need a modeled foot-traffic stretch on the same street; none is close to this block.')+'</p>'+
    (window.visitPlanner?.blockStep(b)||'');
}
function cafeBlockPage(b){
  const overview='<section class="card block-overview cafe-overview"><h2 tabindex="-1" id="cafe-block-title">'+esc(corridorLabel(b))+'</h2>'+
    '<p class="meta">Community district '+esc(b.cafe.cd)+' · '+num(b.cafe.lengthM)+' m block face</p>'+
    '<p class="cafe-badges"><span class="cafe-rank cafe-rank-'+b.cafe.band+'">'+esc(cafeRankLine(b))+'</span>'+cafeStatusChip(b)+'</p>'+
    (radiusSearch.result?.adjusted?'<p class="meta">The café model alone ranks this block '+num(b.cafe.modelRank)+' of '+num(cafeModel.count)+'.</p>':'')+
    '<p>'+cafeSentence(b)+'</p>'+cafeBlockActions(b)+'</section>';
  const inputs='<section class="card cafe-inputs"><div class="cafe-inputs-heading"><h3>What the model sees</h3><small>bar = percentile among the '+num(cafeModel.count)+' ranked blocks</small></div>'+
    cafeInputRows(b)+'<p class="meta">Block face length: '+num(b.cafe.lengthM)+' m. The model weighs these together; no single value explains the rank. A longer subway bar means a longer walk.</p></section>';
  const group=b.geoid?censusHeatmap.features.find(f=>f.properties.geoid===b.geoid):null;
  const census=group?'<details class="card"><summary>Census block group '+esc(group.properties.geoid)+'</summary>'+censusPopup(group.properties,radiusSearch.heatmap==='off'?'householdDensity':radiusSearch.heatmap)+'</details>':'';
  // The overview comes before the map, as on the block page before SS-BK-17, so the actions stay in the first screen.
  return '<div class="area-search block-exploration cafe-block-detail">'+overview+'<div class="browse-layout"><section class="block-list">'+cafeListHTML(b)+inputs+
    '<section class="card">'+commercialSiteDetails(b)+'</section>'+census+
    '<p class="meta cafe-footnote">The rank says how much this block resembles blocks with an independent café, not how a new café would do.</p></section>'+blockMapPanel()+'</div></div>';
}

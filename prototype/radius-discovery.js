// Search settings live in memory on this device. Only explicitly saved catalog IDs sync.
const radiusSearch = {
  heatmap:'compositeScore', heatOpacity:.6, center:null, miles:0.5, day:'weekday', weights:{...defaultCompositeWeights},
  cafePreference:'fewer', requireCommercial:true, showPlaces:false, moveCenter:false, limit:5, result:null, choices:[], request:0
};
const radiusLabels = compositeLabels;
let radiusPlaceGrid;
let filterWeightDraft=null;
let filterRememberedWeights={};
const radiusCafeCache = new Map();
function placesAtBlock(pin) {
  if(typeof brooklynPlaces==='undefined')return [];
  if(!radiusPlaceGrid){
    radiusPlaceGrid=new Map();
    for(const p of brooklynPlaces.places){
      if(!(typeof p.confidence==='number' && p.confidence>0.70))continue;
      const cell=Math.floor(p.lon*100)+','+Math.floor(p.lat*100);
      if(!radiusPlaceGrid.has(cell))radiusPlaceGrid.set(cell,[]);
      radiusPlaceGrid.get(cell).push(p);
    }
  }
  const x=Math.floor(pin[0]*100), y=Math.floor(pin[1]*100);
  const near=[];
  for(let i=x-1;i<=x+1;i++)for(let j=y-1;j<=y+1;j++){
    for(const p of radiusPlaceGrid.get(i+','+j)||[]){
      const m=Math.hypot((p.lon-pin[0])*111195*Math.cos(pin[1]*Math.PI/180),(p.lat-pin[1])*111195);
      if(m<=400)near.push({place:p,meters:m});
    }
  }
  return near.sort((a,b)=>a.meters-b.meters);
}
function radiusCafeCount(pin) {
  if(typeof brooklynPlaces==='undefined')return null;
  const key=pin.join(',');
  if(!radiusCafeCache.has(key))radiusCafeCache.set(key,placesAtBlock(pin).filter(p=>p.place.kind==='cafe').length);
  return radiusCafeCache.get(key);
}
function radiusOptions(values,current) {
  return values.map(([value,label])=>'<option value="'+esc(value)+'" '+(String(value)===String(current)?'selected':'')+'>'+esc(label)+'</option>').join('');
}
function radiusRanking(){
  const a=radiusSearch;
  a.result=rankRadiusBlocks(a.center?.pin||[-73.95,40.65],a.center?a.miles:10,a.day,a.weights,a.cafePreference,{requireCommercial:a.requireCommercial});
  if(window.areaExplorer)a.result=areaExplorer.filterRanking(a.result);
  return a.result;
}
function radiusEvidence(block,result) {
  const active=Object.keys(radiusLabels).filter(k=>radiusSearch.weights[k]>0 && Number.isFinite(block.percentiles[k]));
  const impact=k=>(block.percentiles[k]-50)*radiusSearch.weights[k];
  active.sort((a,b)=>impact(b)-impact(a));
  const total=Object.values(radiusSearch.weights).reduce((sum,value)=>sum+value,0);
  const comparison=k=>componentName(k)+': '+componentValueAndChange(block.values[k],result.stats[k].median,k,(block.imputed||[]).includes(k))+
    (total&&radiusSearch.weights[k]>0?' · '+num(block.percentiles[k]*radiusSearch.weights[k]/total,1)+' points · '+num(radiusSearch.weights[k]*100/total,1)+'% weight':'');
  const lines=active.map(comparison);
  if(!lines.length)for(const k of ['traffic','households','jobs'])lines.push(comparison(k));
  return '<ul class="radius-reasons">'+lines.map(l=>'<li>'+l+'</li>').join('')+'</ul>';
}
function radiusDetailEvidence(b) {
  const result=radiusSearch.result;
  const local=result?.blocks.find(row=>row.id===b.id);
  let html=local?radiusEvidence(local,result):corridorSignals(b);
  if(local)html+='<p class="meta">Street stretches in one Census block group share its composite. Nearby café counts use the typical 400 m straight-line area around candidate streets; individual streets can differ. Other values describe the block group or its typical surroundings.</p>';
  html+=commercialSiteDetails(b);
  const places=placesAtBlock(b.pin);
  if(typeof brooklynPlaces!=='undefined'){
    html+='<details><summary>Places within 400 m ('+places.length+')</summary><ul>'+places.slice(0,30).map(({place,meters})=>'<li>'+esc(place.name)+' · '+esc(place.category.replaceAll('_',' '))+' · '+Math.round(meters)+' m</li>').join('')+'</ul>'+(places.length>30?'<p>Showing the nearest 30.</p>':'')+'</details>';
  }
  return html;
}
function displayedRadiusRecommendations(result){
  const listed=result.recommendations.slice(0,radiusSearch.limit);
  const selected=result.recommendations.find(b=>b.id===mapSelectedBlockId);
  if(selected&&!listed.some(b=>b.id===selected.id))listed.push(selected);
  return listed;
}
function radiusCards(result) {
  return displayedRadiusRecommendations(result).map(b=>{
    const i=result.recommendations.indexOf(b);
    const active=Object.keys(radiusLabels).filter(k=>radiusSearch.weights[k]>0 && Number.isFinite(b.percentiles[k]));
    active.sort((a,c)=>(b.percentiles[c]-50)*radiusSearch.weights[c]-(b.percentiles[a]-50)*radiusSearch.weights[a]);
    const strongest=active[0];
    const reason=b.score===null?'Listed by distance.':strongest && b.percentiles[strongest]>50?
      'Leading area signal · '+(strongest==='cafes'&&radiusSearch.cafePreference==='fewer'?'fewer nearby cafés':radiusLabels[strongest])+'.':'No active signal is above the Brooklyn block-group midpoint for your preferences.';
    return '<article class="radius-card" tabindex="0" data-block-id="'+esc(b.id)+'" data-group-id="'+esc(b.geoid)+'"><small>'+ (b.score===null?'Unranked':'Rank '+(i+1)+' · '+num(b.score,1)+'/100')+(radiusSearch.center?' · '+num(b.distanceMiles,2)+' mi from '+esc(radiusSearch.center.label):'')+'</small><h4><button class="block-title" data-open-block="'+esc(b.id)+'">'+esc(corridorLabel(b))+'</button></h4><p>'+reason+'</p>'+commercialSiteSummary(b)+'<details><summary>Why this block?</summary>'+radiusEvidence(b,result)+'</details>'+blockActions(b)+'</article>';
  }).join('');
}
function recommendedAreas(){
  const names=['Greenpoint','Williamsburg','Bushwick','Bedford-Stuyvesant','Downtown Brooklyn','Fort Greene','Park Slope','Sunset Park','Bay Ridge','Crown Heights','Flatbush','Brighton Beach'];
  return names.map(name=>{
    const location=brooklynLocationSearch.resolve(name)[0];
    if(!location)return null;
    const result=rankRadiusBlocks(location.pin,0.5,radiusSearch.day,radiusSearch.weights,radiusSearch.cafePreference,{requireCommercial:radiusSearch.requireCommercial});
    const top=result.blocks[0];
    return top?{...location,name,top}:null;
  }).filter(Boolean).sort((a,b)=>(b.top.score??-1)-(a.top.score??-1)).slice(0,4);
}
function radiusResults(){
  const a=radiusSearch, r=radiusRanking();
  return '<div class="browse-layout"><section class="block-list"><div class="list-heading"><h3>'+(a.center?'Blocks near your search':'Blocks to explore')+'</h3><p>'+num(r.recommendations.length)+' block groups · '+num(r.count)+' measured stretches'+(a.center?' within '+num(a.miles,2)+' miles':' across Brooklyn')+'</p></div>'+
    (!r.count?'<p>'+(a.requireCommercial?'No stretches with recorded retail sites within 100 m. Widen the radius or turn off the retail-site filter.':'No measured stretches here. Try a wider radius or another location.')+'</p>':'')+
    (r.count&&!r.blocks.some(b=>b.score!==null)?'<p>Showing nearby blocks. Enable a priority to rank them; missing components use their Brooklyn median.</p>':'')+
    radiusCards(r)+(r.recommendations.length>a.limit?'<button id="more-blocks">Show more blocks</button>':'')+'</section>'+
    blockMapPanel()+'</div>';
}
function discoveryPage(){
  return '<div class="area-search">'+
    '<section id="area-results">'+radiusResults()+'</section>'+
    '<dialog id="location-dialog" class="search-dialog" aria-labelledby="area-title"><div class="dialog-heading"><h3 id="area-title">Where would you open?</h3><button type="button" data-close-dialog="location-dialog" aria-label="Close location search">×</button></div>'+
    '<form id="location-search"><label for="area-query">Address, intersection or neighborhood</label><div class="address-row"><input id="area-query" autocomplete="off" placeholder="Search Brooklyn" required><button class="primary">Search</button></div></form>'+
    '<button id="detect-area" class="nearby-choice"><strong>Nearby</strong><span>Find blocks around your current location</span></button><p id="area-feedback" role="status"></p><div id="area-choices"></div>'+
    '<h4>Recommended Areas to Explore</h4><p class="meta">Strong measured blocks within ½ mile of each area’s named intersection.</p><div id="suggested-areas"></div></dialog>'+
    '<dialog id="filter-dialog" class="search-dialog" aria-labelledby="filter-title"><div class="dialog-heading"><h3 id="filter-title">Filters and priorities</h3><button type="button" data-close-dialog="filter-dialog" aria-label="Close filters">×</button></div><form id="filter-form"><div id="filter-fields"></div><div class="filter-footer"><button type="button" id="reset-filters">Reset</button><button class="primary">Show blocks</button></div></form></dialog></div>';
}
function filterFields(){
  const a=radiusSearch;
  const weights=filterWeightDraft||a.weights;
  return '<label for="area-radius">Search radius <output id="radius-value">'+num(a.miles,2)+' miles</output></label><input id="area-radius" type="range" min=".1" max="5" step=".1" value="'+a.miles+'"><div class="range-ends"><span>0.1 mi</span><span>5 mi</span></div>'+
    '<fieldset><legend>Morning traffic · 8–9 a.m.</legend><div class="segmented">'+['weekday','weekend'].map(day=>'<label><input type="radio" name="day" value="'+day+'" '+(a.day===day?'checked':'')+'>'+day[0].toUpperCase()+day.slice(1)+'</label>').join('')+'</div></fieldset>'+
    '<fieldset><legend>Commercial sites</legend><label class="places-toggle"><input id="require-commercial" type="checkbox" '+(a.requireCommercial?'checked':'')+'> Near a recorded retail/storefront property (100 m)</label><p class="meta">Requires recorded commercial-site evidence near the midpoint. Turn off to include stretches without it. This does not confirm a current vacancy.</p></fieldset>'+
    '<fieldset><legend>What matters for your business?</legend><p class="meta">Weights total 100%; adjusting one redistributes the rest.</p><p class="meta" data-demand-budget>'+compositeBudgetSummary(weights)+'</p>'+Object.entries(radiusLabels).map(([k,label])=>'<div class="priority-slider"><div class="priority-heading"><label for="weight-'+k+'"><input type="checkbox" data-filter-component="'+k+'" '+(weights[k]>0?'checked':'')+' aria-label="Enable '+label+'"> '+componentControlName(k)+'<output id="weight-value-'+k+'">'+(weights[k]===0?'Off':num(weights[k],1)+'%')+'</output></label><button type="button" class="component-info" data-component-info="'+k+'" aria-label="About '+label+'">i</button></div><input id="weight-'+k+'" data-weight="'+k+'" type="range" min="0" max="100" step=".1" '+(weightControlsLocked(weights,k)?'disabled ':'')+'value="'+weights[k]+'"><div class="range-ends"><span>0%</span><span>100%</span></div></div>').join('')+'</fieldset>'+
    '<fieldset><legend>Café preference</legend><div class="segmented">'+[['fewer','Fewer competitors'],['more','Café clusters']].map(([v,label])=>'<label><input type="radio" name="cafes" value="'+v+'" '+(a.cafePreference===v?'checked':'')+'>'+label+'</label>').join('')+'</div></fieldset>'+
    '<label class="places-toggle"><input id="show-places" type="checkbox" '+(a.showPlaces?'checked':'')+'> Show cafés and destinations on the map</label>'+
    '<details><summary>Sources and comparison method</summary><p>Weights are shares of a 100% budget. Adjusting one redistributes the rest proportionally. One percentage-point movement changes a score by at most one point when another component is enabled; near ties may still reorder. Disabled components stay off. A sole component holds 100% until another is enabled. Missing evidence uses the observed Brooklyn median and is labeled.</p><p>Household income is the ACS 2020–24 median in 2024 dollars. Foot traffic is modeled using homes, jobs, transit and amenities, including 2020 Census homes and 2019 business inputs; it was calibrated against 2018–19 pedestrian counts. The shared default demand budget reduces repeated emphasis on this context. Households use ACS 2020–24; jobs use LODES 2023. Household, job, café and destination densities use block-group land area. Walk to subway uses MTA 2024 entry-enabled entrances and the Census 2025 street network at 80 meters/minute, summarized across candidate midpoints. Buses, service frequency and live closures are excluded.</p><p>Rent is optional and off by default; the 2024 existing-lease benchmark remains visible in comparisons. Overture Places '+esc(brooklynPlaces.release)+' records have confidence above 0.70. <a href="licenses/NOTICE.txt">Sources and licenses</a></p></details>';

}
function refreshRadius(){
  if(!isScoutView()||!$('area-results'))return;
  window.areaExplorer?.captureViewport();
  disposeBrowseMap();
  $('area-results').innerHTML=radiusResults();
  initBrowseMap();
  bindCensusControls();
  if(view==='Locations')renderScoutLocations($('area-results').querySelector('.block-list'));
  rentScenario.refreshRecommendations();
  $('choose-area').querySelector('strong').textContent=radiusSearch.center?.label||'Explore Brooklyn';
  $('open-filters').textContent=filterButtonLabel();
  window.areaExplorer?.afterRender();
}
function setAreaCenter(center){
  if(!isScoutView()||!$('area-results'))return;
  ++radiusSearch.request;
  window.areaExplorer?.resetArea();
  radiusSearch.center=center;radiusSearch.limit=5;
  $('location-dialog').close();
  if(window.areaExplorer)window.areaExplorer.refresh();else refreshRadius();
}
function bindRadiusSearch(){
  const a=radiusSearch,feedback=$('area-feedback');
  async function search(q){
    const id=++a.request;
    const choices=await resolveBrooklynLocation(q);
    if(id!==a.request||!feedback.isConnected)return;
    a.choices=choices;
    if(choices.length===1)return setAreaCenter(choices[0]);
    feedback.textContent=choices.length?'Choose the intended location.':'No match. Try an intersection or neighborhood in Brooklyn.';
    $('area-choices').innerHTML=choices.map((c,i)=>'<button data-location-choice="'+i+'">'+esc(c.label)+'</button>').join('');
  }
  $('choose-area').onclick=()=>{
    $('area-feedback').textContent='';
    a.suggested=recommendedAreas();
    $('suggested-areas').innerHTML=a.suggested.map((c,i)=>'<button data-suggested="'+i+'"><strong>'+esc(c.name)+'</strong><span>'+esc(c.top.name)+' leads this area · '+num(c.top.values.traffic)+' modeled morning pedestrians</span></button>').join('');
    $('location-dialog').showModal();
  };
  $('location-search').onsubmit=e=>{e.preventDefault();search($('area-query').value.trim());};
  $('area-choices').onclick=e=>{const b=e.target.closest('[data-location-choice]');if(b)setAreaCenter(a.choices[Number(b.dataset.locationChoice)]);};
  $('suggested-areas').onclick=e=>{const b=e.target.closest('[data-suggested]');if(b)setAreaCenter(a.suggested[Number(b.dataset.suggested)]);};
  $('detect-area').onclick=()=>{
    const id=++a.request;
    const current=()=>id===a.request&&feedback.isConnected&&$('location-dialog').open;
    function showLocationError(message){
      if(current())feedback.textContent=message+' You can also enter a Brooklyn address or intersection above.';
    }
    if(!window.isSecureContext)return showLocationError('Open this page over HTTPS to use Nearby.');
    const policy=document.permissionsPolicy||document.featurePolicy;
    if(policy?.allowsFeature?.('geolocation')===false){
      return showLocationError('This page blocks location access. If you are in a preview, open the site directly in your browser.');
    }
    if(!navigator.geolocation)return showLocationError('This browser does not provide device location. Try opening the site in another browser.');
    feedback.textContent='Waiting for your location…';
    navigator.geolocation.getCurrentPosition(p=>{
      if(current())setAreaCenter({label:'Near you (±'+Math.round(p.coords.accuracy)+' m)',pin:[p.coords.longitude,p.coords.latitude]});
    },error=>{
      if(error.code===1)return showLocationError('Location access was blocked. Check the location permission for this site and your browser, then try Nearby again.');
      if(error.code===3)return showLocationError('Finding your location took too long. Try Nearby again.');
      showLocationError('Your device could not determine its location. Check that location services are on, then try Nearby again.');
    },{timeout:20000,maximumAge:60000,enableHighAccuracy:false});
  };
  document.querySelectorAll('[data-close-dialog]').forEach(b=>b.onclick=()=>$ (b.dataset.closeDialog).close());
  $('location-dialog').addEventListener('close',()=>{++a.request;});
  $('open-filters').onclick=()=>{filterWeightDraft={...a.weights};filterRememberedWeights={...a.rememberedWeights};$('filter-fields').innerHTML=filterFields();$('filter-dialog').showModal();};
  $('filter-fields').onclick=e=>{
    const button=e.target.closest('[data-component-info]');
    if(button)showComponentInfo(button.dataset.componentInfo,$('filter-fields').querySelector('[name="cafes"]:checked').value);
  };
  $('filter-fields').oninput=e=>{
    if(e.target.name==='cafes'){const arrow=$('filter-fields').querySelector('[data-direction="cafes"]');arrow.textContent=componentDirection('cafes',e.target.value).slice(0,1);arrow.setAttribute('aria-label',componentDirection('cafes',e.target.value));}
    if(e.target.id==='area-radius')$('radius-value').textContent=num(Number(e.target.value),2)+' miles';
    if(e.target.dataset.weight){
      const key=e.target.dataset.weight;
      if(Number(e.target.value)>0)filterRememberedWeights[key]=Number(e.target.value);
      filterWeightDraft=changeCompositeShare(filterWeightDraft,key,Number(e.target.value));
      syncFilterWeights();
    }
  };
  $('filter-fields').onchange=e=>{
    const key=e.target.dataset.filterComponent;
    if(!key)return;
    if(!e.target.checked)filterRememberedWeights[key]=filterWeightDraft[key];
    filterWeightDraft=toggleCompositeComponent(filterWeightDraft,key,e.target.checked,filterRememberedWeights);
    syncFilterWeights();
  };
  $('reset-filters').onclick=()=>{
    filterWeightDraft={...defaultCompositeWeights};filterRememberedWeights={};
    const draft={...a,weights:a.weights};
    Object.assign(a,{miles:.5,day:'weekday',weights:{...defaultCompositeWeights},cafePreference:'fewer',requireCommercial:true,showPlaces:false});
    $('filter-fields').innerHTML=filterFields();
    Object.assign(a,draft);
  };
  $('filter-form').onsubmit=e=>{
    e.preventDefault();
    a.miles=Number($('area-radius').value);
    a.day=document.querySelector('[name="day"]:checked').value;
    a.cafePreference=document.querySelector('[name="cafes"]:checked').value;
    a.weights={...filterWeightDraft};a.rememberedWeights={...filterRememberedWeights};
    a.requireCommercial=$('require-commercial').checked;
    a.showPlaces=$('show-places').checked;a.limit=5;

    $('filter-dialog').close();refreshRadius();
  };
  $('area-results').onclick=e=>{if(e.target.closest('#more-blocks')){a.limit+=10;refreshRadius();}};
  $('area-results').onpointerover=e=>{
    const card=e.target.closest('.radius-card');
    if(card&&!card.contains(e.relatedTarget))setMapRecommendationHover(card.dataset.blockId);
  };
  $('area-results').onpointerout=e=>{
    const card=e.target.closest('.radius-card');
    if(card&&!card.contains(e.relatedTarget))setMapRecommendationHover(null);
  };
  $('area-results').addEventListener('focusin',e=>{const card=e.target.closest('.radius-card');if(card)setMapRecommendationFocus(card.dataset.blockId);});
  $('area-results').addEventListener('focusout',e=>{const card=e.target.closest('.radius-card');if(card&&!card.contains(e.relatedTarget))setMapRecommendationFocus(null);});
  initBrowseMap();
  bindCensusControls();
  window.areaExplorer?.bindFilters();
}

function blockMapPanel(){
  const a=radiusSearch;
  return '<section class="browse-map"><div class="heat-controls"><label for="heatmap-layer">Map layer</label><select id="heatmap-layer">'+radiusOptions([['off','Off'],...Object.entries(censusLayers).map(([key,v])=>[key,v.label])],a.heatmap)+'</select><label for="heatmap-opacity">Opacity</label><input id="heatmap-opacity" aria-label="Heat map opacity" type="range" min=".1" max=".85" step=".05" value="'+a.heatOpacity+'"></div>'+componentSwitches()+comparisonControl()+'<div id="browse-map"  aria-label="Map of recommended Brooklyn blocks"></div><button id="search-map-area" class="map-search" hidden>Search this area</button><div id="census-legend" class="census-legend" hidden></div><p class="map-legend">One recommendation per block group · area clusters zoom in to nearby recommendations</p></section>';
}

function blockExplorePage(block){
  const group=censusHeatmap.features.find(f=>f.properties.geoid===block.signals.geoid);
  const census=group?'<details class="card"><summary>Census block group '+esc(group.properties.geoid)+'</summary>'+censusPopup(group.properties,radiusSearch.heatmap==='off'?'householdDensity':radiusSearch.heatmap)+'</details>':'';
  return '<div class="area-search block-exploration">'+blockOverview(block)+'<div class="browse-layout"><section class="block-list">'+blockPage(block)+census+'</section>'+blockMapPanel()+'</div></div>';
}

function syncFilterWeights(){
  document.querySelectorAll('#filter-fields [data-demand-budget]').forEach(el=>{el.textContent=compositeBudgetSummary(filterWeightDraft);});
  document.querySelectorAll('#filter-fields [data-weight]').forEach(slider=>{
    const key=slider.dataset.weight,weight=filterWeightDraft[key];
    slider.value=weight;slider.disabled=weightControlsLocked(filterWeightDraft,key);
    $('weight-value-'+key).textContent=weight>0?num(weight,1)+'%':'Off';
    document.querySelector('[data-filter-component="'+key+'"]').checked=weight>0;
  });
}

function filterButtonLabel(){return 'Filters'+(radiusSearch.center?' · '+num(radiusSearch.miles,2)+' mi':'')+(radiusSearch.requireCommercial?' · Retail':'');}
function commercialMetricsForBlock(block){
  if(block.commercial)return block.commercial;
  const index=discoveryCorridors.findIndex(row=>row.slice(0,5).join('|')===block.id);
  return commercialSiteData.metrics[index]||null;
}
function commercialSiteSummary(block){
  const values=commercialMetricsForBlock(block);
  if(!values)return '';
  return '<p class="commercial-context">Retail sites within 100 m: <strong>'+num(values[0])+'</strong> · Reported vacant within 400 m: <strong>'+num(values[2])+'</strong> <small>(Dec 2025)</small></p>';
}
function commercialSiteDetails(block){
  const nearby=commercialSiteData.vacancies.map(row=>({row,meters:Math.hypot((row[2]-block.pin[0])*84500,(row[3]-block.pin[1])*111100)})).filter(item=>item.meters<=400).sort((a,b)=>a.meters-b.meters);
  return '<details class="commercial-site-details"><summary>Commercial sites and reported vacancies</summary>'+commercialSiteSummary(block)+'<p>Sites are distinct tax properties with recorded retail floor area or a registered storefront. Nearby means straight-line distance. Zero recorded sites does not prove no commercial use is possible.</p>'+(nearby.length?'<ul>'+nearby.slice(0,5).map(({row,meters})=>'<li>'+esc(row[1]||row[0])+' · '+num(meters)+' m</li>').join('')+'</ul>':'')+'<p>Vacancy means at least one storefront on the property was reported vacant on December 31, 2025. It is not a live listing; confirm current availability and permitted use.</p><small>PLUTO 26v3 · November 2026; NYC DOF 2025 registrations. <a href="https://data.cityofnewyork.us/d/92iy-9c3n">View vacancy source</a></small></details>';
}

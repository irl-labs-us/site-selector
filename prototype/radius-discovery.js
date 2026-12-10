// Search settings live in memory on this device. Only explicitly saved catalog IDs sync.
const radiusSearch = {
  heatmap:'off', heatOpacity:.6, center:null, miles:0.5, day:'weekday', weights:{...defaultCompositeWeights},
  cafeWeights:cafeModel.defaults(), cafeStatus:'all', cafeResetNotice:false,
  cafePreference:'more', compositeProfileVersion, rememberedWeights:{}, requireCommercial:false, showPlaces:false, moveCenter:false, limit:5, result:null, choices:[], request:0
};
const radiusLabels = Object.fromEntries(compositeScoringKeys.map(k=>[k,compositeLabels[k]]));
let radiusPlaceGrid;
let filterWeightDraft=null;
let cafeWeightDraft=null;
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
  // SS-BK-17: the café model ranks block faces; the area composite no longer orders Blocks.
  a.result=cafeModel.search({center:a.center?.pin||null,miles:a.miles,day:a.day,weights:a.cafeWeights,status:a.cafeStatus});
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
  if(!lines.length)for(const k of compositeScoringKeys)lines.push(comparison(k));
  for(const k of compositeContextKeys)lines.push(componentName(k)+': '+componentValueAndChange(block.values[k],result.stats[k].median,k,(block.imputed||[]).includes(k))+' · Context only');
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
function cafeBandLabel(b){return b.cafe.band===1?'Top 10%':b.cafe.band===2?'Top 20%':'Below the top 20%'}
function cafeRankLine(b){
  return (radiusSearch.result?.adjusted?'Adjusted rank ':'Rank ')+num(b.cafe.rank)+' of '+num(cafeModel.count)+' · '+cafeBandLabel(b);
}
function cafeStatusChip(b){
  return '<span class="cafe-status cafe-status-'+esc(b.cafe.status)+'">'+esc(cafeModel.statusLabels[b.cafe.status])+'</span>';
}
// For a listed or labelled block, name the cafés on the block itself; chains and places near a corner
// are explained in the block detail. Unclear blocks name what makes them unclear.
function cafeNames(b,limit=2){
  const onBlock=b.cafe.cafes.filter(c=>c.kind==='assigned'&&c.class!=='chain');
  const names=(['listed','cafe','confirmed'].includes(b.cafe.status)&&onBlock.length?onBlock:b.cafe.cafes).map(c=>c.name);
  return names.slice(0,limit).map(esc).join(', ')+(names.length>limit?' and '+(names.length-limit)+' more':'');
}
// One sentence: resemblance first, then what the catalogues say. Never a forecast.
function cafeSentence(b){
  const lead=b.cafe.band===1?'Looks like a café street: it is in the top 10% for resembling blocks with an independent café.':
    b.cafe.band===2?'Looks like a café street: it is in the top 20% for resembling blocks with an independent café.':
    'Below the top 20% for resembling blocks with an independent café.';
  const status={
    confirmed:'A user confirmed a café on this block. See its dated observation in the block records.',
    none:'Neither Overture places nor city inspection records list a café on it.',
    no_cafe:'Checked by hand for the model’s training data: no independent café.',
    cafe:'Checked by hand for the model’s training data: an independent café is here'+(b.cafe.cafes.length?' ('+cafeNames(b)+')':'')+'.',
    listed:'A café is listed here: '+cafeNames(b)+'.',
    unclear:'A listed place may be a café: '+cafeNames(b)+'. See the block for why it is unclear.'
  }[b.cafe.status];
  return lead+' '+status;
}
function radiusCards(result) {
  if(window.mapExperience)return mapExperience.cards(result);
  return displayedRadiusRecommendations(result).map(b=>{
    const i=result.recommendations.indexOf(b);
    return '<article class="radius-card cafe-card" tabindex="0" data-block-id="'+esc(b.id)+'" data-group-id="'+esc(b.geoid||'')+'"><small>'+(i+1)+' in this search · '+cafeRankLine(b)+
      (radiusSearch.center?' · '+num(b.distanceMiles,2)+' mi':'')+'</small><h4><button class="block-title" data-open-block="'+esc(b.id)+'">'+esc(corridorLabel(b))+'</button></h4>'+
      '<p class="cafe-card-meta">CD '+esc(b.cafe.cd)+' · '+num(b.cafe.lengthM)+' m block face '+cafeStatusChip(b)+'</p><p>'+cafeSentence(b)+'</p>'+cafeCardActions(b)+'</article>';
  }).join('');
}
// A café block counts as saved when it, or the MIT stretch it links to (saved before SS-BK-17), is saved.
// Returns the saved ID, so the Save button removes what was actually saved.
function savedBlockId(b){
  const saved=s.watchedBlocks||[];
  if(saved.includes(b.id))return b.id;
  const mit=b.cafe?.link?.mit.id;
  return mit&&saved.includes(mit)?mit:null;
}
// Decided December 8: cards keep Save and listing leads, as before SS-BK-17; the rest is in the detail.
function cafeCardActions(b){
  const savedId=savedBlockId(b),watched=!!savedId;
  const count=window.areaExplorer?areaExplorer.matchingListings([b],{blockScope:true}).length:0;
  return '<div class="cafe-card-actions"><button type="button" '+(count?'class="primary" ':'')+'data-listings-block="'+esc(b.id)+'">'+(count?'View listing leads ('+count+')':'View block results')+'</button>'+
    '<button type="button" class="secondary-save" aria-pressed="'+watched+'" data-watch="'+esc(savedId||b.id)+'">'+(watched?'Remove from saved blocks':'Save this block')+'</button></div>';
}
function cafeChips(){
  if(window.mapExperience)return '';
  return '<div class="cafe-chips" role="group" aria-label="Café status">'+cafeModel.chips.map(([key,label])=>
    '<button type="button" data-cafe-chip="'+key+'" aria-pressed="'+(radiusSearch.cafeStatus===key)+'">'+esc(label)+'</button>').join('')+'</div>';
}
function cafeNotices(r){
  if(window.mapExperience)return '';
  const a=radiusSearch;
  return (a.cafeResetNotice?'<div class="cafe-notice" role="status"><strong>Blocks now ranks by the café model</strong><span>Your earlier custom priorities were reset. Saved places, area, day and listing filters are unchanged.</span><button type="button" data-dismiss-cafe-notice>Dismiss</button></div>':'')+
    (r.adjusted?'<div class="cafe-notice cafe-adjusted" role="status"><strong>Adjusted ranking</strong><span>'+esc(cafeModel.adjustedSummary(a.cafeWeights))+'</span><button type="button" data-restore-cafe-order>Restore the café model’s order</button></div>':'');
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
  const empty=!r.count?(a.center&&!r.covered?'<div class="cafe-empty"><p><strong>No commercial blocks are ranked here.</strong> The café model covers commercial block faces in Brooklyn community districts 301–318.</p>'+(a.miles<5?'<button type="button" data-widen-area>Widen the area to '+num(Math.min(5,a.miles*2),2)+' miles</button>':'')+'</div>':
    '<p class="cafe-empty">No blocks match this café status and these filters here.</p>'):'';
  return '<div class="browse-layout"><section class="block-list"><div class="list-heading"><h3>'+(a.center?'Blocks near your search':'Blocks ranked by the café model')+'</h3><p>'+num(r.count)+' commercial block faces'+(a.center?' within '+num(a.miles,2)+' miles':' across Brooklyn')+' · ranked by resemblance to blocks with an independent café</p></div>'+
    cafeNotices(r)+cafeChips()+empty+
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
    cafeSliderFields(cafeWeightDraft||a.cafeWeights)+
    '<label class="places-toggle"><input id="show-places" type="checkbox" '+(a.showPlaces?'checked':'')+'> Show cafés and destinations on the map</label>'+
    '<details><summary>Sources and method</summary><p>Blocks are ranked by the café model validated in CAFE_AUTOFIT_VALIDATION_PLAN.md (Phases 10–13). It scores how much each of 9,463 commercial block faces in community districts 301–318 resembles blocks with an independent café. It is not a forecast of how a new café would do. Blocks the model was trained on show their cross-validated scores.</p><p>The sliders shift the model\u2019s score by each input group\u2019s share of a logistic regression fitted to the same blocks. At 1× the order is exactly the model\u2019s. Café status comes from Overture places and NYC DOHMH inspection records. Overture Places '+esc(brooklynPlaces.release)+' records shown on the map have confidence above 0.70. <a href="licenses/NOTICE.txt">Sources and licenses</a></p></details>';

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
  $('open-filters').onclick=()=>{filterWeightDraft={...a.weights};filterRememberedWeights={...a.rememberedWeights};cafeWeightDraft={...a.cafeWeights};$('filter-fields').innerHTML=filterFields();$('filter-dialog').showModal();};
  $('filter-fields').onclick=e=>{
    const button=e.target.closest('[data-component-info]');
    if(button)showComponentInfo(button.dataset.componentInfo);
    if(e.target.closest('[data-restore-cafe-draft]')){cafeWeightDraft=cafeModel.defaults();syncCafeSliders();}
  };
  $('filter-fields').oninput=e=>{
    if(e.target.id==='area-radius')$('radius-value').textContent=num(Number(e.target.value),2)+' miles';
    if(e.target.dataset.cafeWeight){cafeWeightDraft={...cafeWeightDraft,[e.target.dataset.cafeWeight]:Number(e.target.value)};syncCafeSliders();}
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
    filterWeightDraft={...defaultCompositeWeights};filterRememberedWeights={};cafeWeightDraft=cafeModel.defaults();
    const draft={...a,weights:a.weights};
    Object.assign(a,{miles:.5,day:'weekday',weights:{...defaultCompositeWeights},cafePreference:'more',requireCommercial:false,showPlaces:false});
    $('filter-fields').innerHTML=filterFields();
    Object.assign(a,draft);
  };
  $('filter-form').onsubmit=e=>{
    e.preventDefault();
    a.miles=Number($('area-radius').value);
    a.day=document.querySelector('[name="day"]:checked').value;
    a.cafePreference='more';
    a.weights={...filterWeightDraft};a.rememberedWeights={...filterRememberedWeights};a.cafeWeights=cafeModel.cleanWeights(cafeWeightDraft);
    a.requireCommercial=false;
    a.showPlaces=$('show-places').checked;a.limit=5;

    $('filter-dialog').close();refreshRadius();
  };
  $('area-results').onclick=e=>{
    const block=e.target.closest('[data-open-block]');
    if(block)mapSelectedBlockId=block.dataset.openBlock;
    if(e.target.closest('#more-blocks')){a.limit+=10;refreshRadius();}
    const chip=e.target.closest('[data-cafe-chip]');
    if(chip){a.cafeStatus=chip.dataset.cafeChip;a.limit=5;refreshRadius();window.areaExplorer?.save();document.querySelector('[data-cafe-chip="'+a.cafeStatus+'"]')?.focus();}
    if(e.target.closest('[data-restore-cafe-order]')){a.cafeWeights=cafeModel.defaults();a.limit=5;refreshRadius();window.areaExplorer?.save();$('status').textContent='The café model\u2019s order is restored.';}
    if(e.target.closest('[data-dismiss-cafe-notice]')){a.cafeResetNotice=false;refreshRadius();window.areaExplorer?.save();}
    if(e.target.closest('[data-widen-area]')){a.miles=Math.min(5,a.miles*2);a.limit=5;refreshRadius();window.areaExplorer?.save();}
  };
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
  return '<section class="browse-map"><div class="heat-controls"><label for="heatmap-layer">Map layer</label><select id="heatmap-layer">'+radiusOptions([['off','Off'],...Object.entries(censusLayers).filter(([key])=>key!=='compositeScore').map(([key,v])=>[key,v.label])],a.heatmap)+'</select><label for="heatmap-opacity">Opacity</label><input id="heatmap-opacity" aria-label="Heat map opacity" type="range" min=".1" max=".85" step=".05" value="'+a.heatOpacity+'"></div>'+comparisonControl()+'<div id="browse-map"  aria-label="Map of block faces ranked by the café model"></div><button id="search-map-area" class="map-search" hidden>Search this area</button><div id="census-legend" class="census-legend" hidden></div><p class="map-legend"><span class="cafe-line cafe-line-1"></span>Top 10% <span class="cafe-line cafe-line-2"></span>Top 20% <span class="cafe-line cafe-line-0"></span>Other ranked blocks (zoom in) · numbers follow the list</p></section>';
}

function blockExplorePage(block){
  if(block.cafe)return cafeBlockPage(block);
  const group=censusHeatmap.features.find(f=>f.properties.geoid===block.signals.geoid);
  const census=group?'<details class="card"><summary>Census block group '+esc(group.properties.geoid)+'</summary>'+censusPopup(group.properties,radiusSearch.heatmap==='off'?'householdDensity':radiusSearch.heatmap)+'</details>':'';
  return '<div class="area-search block-exploration">'+blockOverview(block)+'<div class="browse-layout"><section class="block-list">'+blockPage(block)+census+'</section>'+blockMapPanel()+'</div></div>';
}

function cafeSliderFields(w){
  return '<fieldset class="cafe-sliders"><legend>What the ranking weighs</legend><p class="meta">1× = the café model. Moving a slider changes the order, which then becomes yours, not the model\u2019s.</p>'+
    '<div class="cafe-adjust-note" role="status">'+(cafeModel.adjusted(w)?'<strong>Adjusted ranking</strong> '+esc(cafeModel.adjustedSummary(w)):'')+'</div>'+
    cafeModel.groups.map(g=>'<label class="cafe-slider" for="cafe-weight-'+g+'"><span>'+esc(cafeModel.groupLabels[g])+'<output id="cafe-weight-value-'+g+'">'+num(w[g],2)+'×</output></span>'+
      '<input id="cafe-weight-'+g+'" data-cafe-weight="'+g+'" type="range" min="0" max="2" step=".25" value="'+w[g]+'"></label>').join('')+
    '<button type="button" data-restore-cafe-draft>Restore the café model\u2019s order</button></fieldset>';
}
function syncCafeSliders(){
  const w=cafeWeightDraft;
  for(const g of cafeModel.groups){
    const out=$('cafe-weight-value-'+g);if(out)out.textContent=num(w[g],2)+'×';
    const input=$('cafe-weight-'+g);if(input)input.value=w[g];
  }
  const note=document.querySelector('#filter-fields .cafe-adjust-note');
  if(note)note.innerHTML=cafeModel.adjusted(w)?'<strong>Adjusted ranking</strong> '+esc(cafeModel.adjustedSummary(w)):'';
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

function filterButtonLabel(){return 'Filters'+(radiusSearch.center?' · '+num(radiusSearch.miles,2)+' mi':'');}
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

// Search settings live in memory on this device. Only explicitly saved catalog IDs sync.
const radiusSearch = {
  heatmap:'compositeScore', heatOpacity:.6, center:null, miles:0.5, day:'weekday', weights:{traffic:3,households:2,jobs:1.5,wealth:1,destinations:1,transit:.5,cafes:1,trend:0},
  cafePreference:'fewer', showPlaces:false, moveCenter:false, limit:5, result:null, choices:[], request:0
};
const radiusLabels = {traffic:'Morning foot traffic',households:'Household density',jobs:'Workplace density',wealth:'Resident income context',destinations:'Schools and libraries',transit:'Transit stations',cafes:'Café competition',trend:'Resident income trend'};
let radiusPlaceGrid;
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
  a.result=rankRadiusBlocks(a.center?.pin||[-73.95,40.65],a.center?a.miles:10,a.day,a.weights,a.cafePreference);
  return a.result;
}
function radiusEvidence(block,result) {
  const active=Object.keys(radiusLabels).filter(k=>radiusSearch.weights[k]>0 && Number.isFinite(block.percentiles[k]));
  const impact=k=>(block.percentiles[k]-50)*radiusSearch.weights[k];
  active.sort((a,b)=>impact(b)-impact(a));
  const comparison=k=>radiusLabels[k]+': <strong>'+num(block.values[k])+'</strong> here, '+num(result.stats[k].median)+' Brooklyn block-group median ('+num(result.stats[k].count)+' groups measured).';
  const lines=active.map(comparison);
  for(const k of Object.keys(radiusLabels)){
    if(radiusSearch.weights[k]>0 && !Number.isFinite(block.values[k]))lines.push(radiusLabels[k]+': missing here. Score withheld.');
  }
  if(!lines.length)for(const k of ['traffic','households','jobs'])lines.push(comparison(k));
  if(active.length>1){
    const weakest=active.reduce((a,k)=>block.percentiles[k]<block.percentiles[a]?k:a);
    if(block.percentiles[weakest]<50)lines.push('Tradeoff: '+radiusLabels[weakest].toLowerCase()+' is a weaker fit than the Brooklyn block-group midpoint.');
  }
  return '<ul class="radius-reasons">'+lines.map(l=>'<li>'+l+'</li>').join('')+'</ul>';
}
function radiusDetailEvidence(b) {
  const result=radiusSearch.result;
  const local=result?.blocks.find(row=>row.id===b.id);
  let html=local?radiusEvidence(local,result):corridorSignals(b);
  if(local)html+='<p class="meta">Ranking uses the containing Census block group. Street stretches in the same group share its composite. Values above are block-group traffic or density measures.</p>';
  const places=placesAtBlock(b.pin);
  if(typeof brooklynPlaces!=='undefined'){
    html+='<details><summary>Places within 400 m ('+places.length+')</summary><ul>'+places.slice(0,30).map(({place,meters})=>'<li>'+esc(place.name)+' · '+esc(place.category.replaceAll('_',' '))+' · '+Math.round(meters)+' m</li>').join('')+'</ul>'+(places.length>30?'<p>Showing the nearest 30.</p>':'')+'</details>';
  }
  return html;
}
function radiusCards(result) {
  return result.blocks.slice(0,radiusSearch.limit).map((b,i)=>{
    const active=Object.keys(radiusLabels).filter(k=>radiusSearch.weights[k]>0 && Number.isFinite(b.percentiles[k]));
    active.sort((a,c)=>(b.percentiles[c]-50)*radiusSearch.weights[c]-(b.percentiles[a]-50)*radiusSearch.weights[a]);
    const strongest=active[0];
    const reason=b.score===null?'Listed by distance.':strongest && b.percentiles[strongest]>50?
      'Strongest block-group signal: '+(strongest==='cafes'&&radiusSearch.cafePreference==='fewer'?'fewer nearby cafés':radiusLabels[strongest].toLowerCase())+'.':'No active signal is above the Brooklyn block-group midpoint for your preferences.';
    return '<article class="radius-card"><small>'+ (b.score===null?'Unranked':'Rank '+(i+1)+' · '+num(b.score,1)+'/100')+' · '+num(b.distanceMiles,2)+' mi from center</small><h4>'+esc(corridorLabel(b))+'</h4><p>'+reason+'</p><details><summary>Why this block?</summary>'+radiusEvidence(b,result)+'</details>'+blockActions(b)+'</article>';
  }).join('');
}
function recommendedAreas(){
  const names=['Greenpoint','Williamsburg','Bushwick','Bedford-Stuyvesant','Downtown Brooklyn','Fort Greene','Park Slope','Sunset Park','Bay Ridge','Crown Heights','Flatbush','Brighton Beach'];
  return names.map(name=>{
    const location=brooklynLocationSearch.resolve(name)[0];
    if(!location)return null;
    const result=rankRadiusBlocks(location.pin,0.5,radiusSearch.day,radiusSearch.weights,radiusSearch.cafePreference);
    const top=result.blocks[0];
    return top?{...location,name,top}:null;
  }).filter(Boolean).sort((a,b)=>(b.top.score??-1)-(a.top.score??-1)).slice(0,4);
}
function radiusResults(){
  const a=radiusSearch, r=radiusRanking();
  return '<div class="browse-layout"><section class="block-list"><div class="list-heading"><h3>'+(a.center?'Top blocks in your area':'Recommended blocks in Brooklyn')+'</h3><p>'+num(r.count)+' measured stretches'+(a.center?' within '+num(a.miles,2)+' miles':' across Brooklyn')+'</p></div>'+
    (!r.count?'<p>No measured stretches here. Try a wider radius or another location.</p>':'')+
    (r.count&&!r.blocks.some(b=>b.score!==null)?'<p>Showing nearby blocks. Enable a priority to rank them; all enabled components need evidence.</p>':'')+
    radiusCards(r)+(r.count>a.limit?'<button id="more-blocks">Show more blocks</button>':'')+'</section>'+
    blockMapPanel()+'</div>';
}
function discoveryPage(){
  return '<div class="area-search"><div class="search-toolbar"><button id="choose-area" class="location-pill"><span>Where would you open?</span><strong>'+esc(radiusSearch.center?.label||'Explore Brooklyn')+'</strong></button><button id="open-filters">Filters'+(radiusSearch.center?' · '+num(radiusSearch.miles,2)+' mi':'')+'</button></div>'+
    '<section id="area-results">'+radiusResults()+'</section>'+
    '<dialog id="location-dialog" class="search-dialog"><div class="dialog-heading"><h3>Where would you open?</h3><button type="button" data-close-dialog="location-dialog" aria-label="Close location search">×</button></div>'+
    '<form id="location-search"><label for="area-query">Address, intersection or neighborhood</label><div class="address-row"><input id="area-query" autocomplete="off" placeholder="Search Brooklyn" required><button class="primary">Search</button></div></form>'+
    '<button id="detect-area" class="nearby-choice"><strong>Nearby</strong><span>Find blocks around your current location</span></button><p id="area-feedback" role="status"></p><div id="area-choices"></div>'+
    '<h4>Areas to explore</h4><p class="meta">Strong measured blocks within ½ mile of each area’s named intersection.</p><div id="suggested-areas"></div></dialog>'+
    '<dialog id="filter-dialog" class="search-dialog"><div class="dialog-heading"><h3>Filters and priorities</h3><button type="button" data-close-dialog="filter-dialog" aria-label="Close filters">×</button></div><form id="filter-form"><div id="filter-fields"></div><div class="filter-footer"><button type="button" id="reset-filters">Reset</button><button class="primary">Show blocks</button></div></form></dialog></div>';
}
function filterFields(){
  const a=radiusSearch;
  return '<label for="area-radius">Search radius <output id="radius-value">'+num(a.miles,2)+' miles</output></label><input id="area-radius" type="range" min=".1" max="5" step=".1" value="'+a.miles+'"><div class="range-ends"><span>0.1 mi</span><span>5 mi</span></div>'+
    '<fieldset><legend>Morning traffic · 8–9 a.m.</legend><div class="segmented">'+['weekday','weekend'].map(day=>'<label><input type="radio" name="day" value="'+day+'" '+(a.day===day?'checked':'')+'>'+day[0].toUpperCase()+day.slice(1)+'</label>').join('')+'</div></fieldset>'+
    '<fieldset><legend>What matters for your business?</legend><p class="meta">Adjust each priority independently. Slide to zero to turn it off.</p>'+Object.entries(radiusLabels).map(([k,label])=>'<div class="priority-slider"><label for="weight-'+k+'">'+label+'<output id="weight-value-'+k+'">'+(a.weights[k]===0?'Off':num(a.weights[k],1)+' votes')+'</output></label><input id="weight-'+k+'" data-weight="'+k+'" type="range" min="0" max="3" step=".5" value="'+a.weights[k]+'"><div class="range-ends"><span>Off</span><span>Highest</span></div></div>').join('')+'</fieldset>'+
    '<fieldset><legend>Café preference</legend><div class="segmented">'+[['fewer','Fewer competitors'],['more','Café clusters']].map(([v,label])=>'<label><input type="radio" name="cafes" value="'+v+'" '+(a.cafePreference===v?'checked':'')+'>'+label+'</label>').join('')+'</div></fieldset>'+
    '<label class="places-toggle"><input id="show-places" type="checkbox" '+(a.showPlaces?'checked':'')+'> Show cafés and destinations on the map</label>'+
    '<details><summary>Sources and comparison method</summary><p>Each slider sets votes for a component’s percentile among measured Brooklyn block groups. The default votes are pilot assumptions. Income context averages median income, the $100k+ household share and the inverse renter housing-cost-burden percentile. Traffic is modeled for 2018–19; households use 2020–24 estimates; jobs use 2023 data. Households, jobs, cafés, transit stations, schools and libraries are densities per km² of block-group land. Missing active evidence withholds the composite; gray polygons have no score. Rental burden describes household housing costs.</p><p>Overture Places '+esc(brooklynPlaces.release)+' records have confidence above 0.70. Open and unknown operating status are included. Coverage ends at Brooklyn’s boundary. <a href="licenses/NOTICE.txt">Sources and licenses</a></p></details>';
}
function refreshRadius(){
  if(view!=='Discovery'||!$('area-results'))return;
  disposeBrowseMap();
  $('area-results').innerHTML=radiusResults();
  initBrowseMap();
  bindCensusControls();
  $('choose-area').querySelector('strong').textContent=radiusSearch.center?.label||'Explore Brooklyn';
  $('open-filters').textContent='Filters'+(radiusSearch.center?' · '+num(radiusSearch.miles,2)+' mi':'');
}
function setAreaCenter(center){
  if(view!=='Discovery'||!$('area-results'))return;
  ++radiusSearch.request;
  radiusSearch.center=center;radiusSearch.limit=5;
  $('location-dialog').close();
  refreshRadius();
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
    if(!navigator.geolocation){feedback.textContent='Device location is unavailable. Enter an address above.';return;}
    feedback.textContent='Waiting for your location…';
    navigator.geolocation.getCurrentPosition(p=>{
      if(current())setAreaCenter({label:'Near you (±'+Math.round(p.coords.accuracy)+' m)',pin:[p.coords.longitude,p.coords.latitude]});
    },()=>{if(current()){feedback.textContent='Location is unavailable. Enter an address or intersection above.';$('area-query').focus();}},{timeout:10000,enableHighAccuracy:true});
  };
  document.querySelectorAll('[data-close-dialog]').forEach(b=>b.onclick=()=>$ (b.dataset.closeDialog).close());
  $('location-dialog').addEventListener('close',()=>{++a.request;});
  $('open-filters').onclick=()=>{$('filter-fields').innerHTML=filterFields();$('filter-dialog').showModal();};
  $('filter-fields').oninput=e=>{
    if(e.target.id==='area-radius')$('radius-value').textContent=num(Number(e.target.value),2)+' miles';
    if(e.target.dataset.weight)$('weight-value-'+e.target.dataset.weight).textContent=(Number(e.target.value)===0?'Off':num(Number(e.target.value),1)+' votes');
  };
  $('reset-filters').onclick=()=>{
    const draft={...a,weights:a.weights};
    Object.assign(a,{miles:.5,day:'weekday',weights:{traffic:3,households:2,jobs:1.5,wealth:1,destinations:1,transit:.5,cafes:1,trend:0},cafePreference:'fewer',showPlaces:false});
    $('filter-fields').innerHTML=filterFields();
    Object.assign(a,draft);
  };
  $('filter-form').onsubmit=e=>{
    e.preventDefault();
    a.miles=Number($('area-radius').value);
    a.day=document.querySelector('[name="day"]:checked').value;
    a.cafePreference=document.querySelector('[name="cafes"]:checked').value;
    document.querySelectorAll('[data-weight]').forEach(el=>a.weights[el.dataset.weight]=Number(el.value));
    a.showPlaces=$('show-places').checked;a.limit=5;

    $('filter-dialog').close();refreshRadius();
  };
  $('area-results').onclick=e=>{if(e.target.closest('#more-blocks')){a.limit+=10;refreshRadius();}};
  initBrowseMap();
  bindCensusControls();
}

function blockMapPanel(){
  const a=radiusSearch;
  return '<section class="browse-map"><div class="heat-controls"><label for="heatmap-layer">Map layer</label><select id="heatmap-layer">'+radiusOptions([['off','Off'],...Object.entries(censusLayers).map(([key,v])=>[key,v.label])],a.heatmap)+'</select><label for="heatmap-opacity">Opacity</label><input id="heatmap-opacity" aria-label="Heat map opacity" type="range" min=".1" max=".85" step=".05" value="'+a.heatOpacity+'"></div>'+componentSwitches()+'<div id="browse-map"  aria-label="Map of recommended Brooklyn blocks"></div><button id="search-map-area" class="map-search" hidden>Search this area</button><div id="census-legend" class="census-legend" hidden></div><p class="map-legend">Numbers link to recommended blocks · rust dots are mapped cafés</p></section>';
}

function blockExplorePage(block){
  const group=censusHeatmap.features.find(f=>f.properties.geoid===block.signals.geoid);
  const census=group?'<details class="card"><summary>Census block group '+esc(group.properties.geoid)+'</summary>'+censusPopup(group.properties,radiusSearch.heatmap==='off'?'householdDensity':radiusSearch.heatmap)+'</details>':'';
  return '<div class="area-search block-exploration"><div class="browse-layout"><section class="block-list">'+blockPage(block)+census+'</section>'+blockMapPanel()+'</div></div>';
}

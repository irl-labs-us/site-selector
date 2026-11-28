// Search settings live in memory on this device. Only explicitly saved catalog IDs sync.
const radiusSearch = {
  center:null, miles:0.5, day:'weekday', weights:{traffic:1,households:1,jobs:1,cafes:0},
  cafePreference:'fewer', showPlaces:true, moveCenter:false, limit:5, result:null, choices:[], request:0
};
const radiusLabels = {traffic:'Morning foot traffic', households:'Households', jobs:'Jobs', cafes:'Cafés'};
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
  a.result=rankRadiusBlocks(a.center?.pin,a.miles,a.day,a.weights,a.cafePreference);
  return a.result;
}
function radiusEvidence(block,result) {
  const active=Object.keys(radiusLabels).filter(k=>radiusSearch.weights[k]>0 && Number.isFinite(block.percentiles[k]));
  const impact=k=>(block.percentiles[k]-50)*radiusSearch.weights[k];
  active.sort((a,b)=>impact(b)-impact(a));
  const comparison=k=>radiusLabels[k]+': <strong>'+num(block.values[k])+'</strong> here, '+num(result.stats[k].median)+' area median ('+num(result.stats[k].count)+' measured).';
  const lines=active.map(comparison);
  for(const k of Object.keys(radiusLabels)){
    if(radiusSearch.weights[k]>0 && !Number.isFinite(block.values[k]))lines.push(radiusLabels[k]+': missing here. Score withheld.');
  }
  if(!lines.length)for(const k of ['traffic','households','jobs'])lines.push(comparison(k));
  if(active.length>1){
    const weakest=active.reduce((a,k)=>block.percentiles[k]<block.percentiles[a]?k:a);
    if(block.percentiles[weakest]<50)lines.push('Tradeoff: '+radiusLabels[weakest].toLowerCase()+' is a weaker fit than the area midpoint.');
  }
  return '<ul class="radius-reasons">'+lines.map(l=>'<li>'+l+'</li>').join('')+'</ul>';
}
function radiusDetailEvidence(b) {
  const result=radiusSearch.result;
  const local=result?.blocks.find(row=>row.id===b.id);
  let html=local?radiusEvidence(local,result):corridorSignals(b);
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
      'Largest advantage: '+(strongest==='cafes'&&radiusSearch.cafePreference==='fewer'?'fewer nearby cafés':radiusLabels[strongest].toLowerCase())+'.':'No active signal is above the area midpoint for your preferences.';
    return '<article class="radius-card"><small>'+ (b.score===null?'Unranked':'Rank '+(i+1)+' · '+num(b.score,1)+'/100')+' · '+num(b.distanceMiles,2)+' mi from center</small><h4>'+esc(corridorLabel(b))+'</h4><p>'+reason+'</p><details '+(i===0?'open':'')+'><summary>Why this block?</summary>'+radiusEvidence(b,result)+'</details>'+blockActions(b)+'</article>';
  }).join('');
}
function radiusResults() {
  const a=radiusSearch,r=radiusRanking();
  const ranked=r.blocks.some(b=>b.score!==null);
  return '<h3>'+esc(a.center.label)+'</h3><p class="meta">'+num(r.count)+' Brooklyn street stretches within '+num(a.miles,2)+' straight-line miles. Eligibility uses the stretch midpoint. Coverage ends at Brooklyn’s boundary.</p>'+
    '<div class="radius-layout"><div><figure>'+radiusMap(r)+'<figcaption>Numbers show the leading blocks. Green dots mark eligible midpoints. The cross marks your center. Streets: U.S. Census TIGER/Line 2025.</figcaption></figure>'+
    '<div class="choices"><button id="move-radius" aria-pressed="'+a.moveCenter+'">'+(a.moveCenter?'Cancel moving center':'Choose center on map')+'</button></div>'+
    (a.moveCenter?'<p>Tap the map to set your new center.</p>':'')+
    (typeof brooklynPlaces!=='undefined'?'<label class="places-toggle"><input type="checkbox" id="show-places" '+(a.showPlaces?'checked':'')+'> Show cafés and destinations</label><small>Rust dots are cafés. Purple dots are other destinations. <a href="https://overturemaps.org/">Overture Maps</a> · '+esc(brooklynPlaces.release)+' · confidence &gt; 0.70. <a href="licenses/NOTICE.txt">Sources and licenses</a></small>':'')+
    '<p id="map-place-info" aria-live="polite"></p></div><section><h3 class="results-title">'+(ranked?'Highest-potential blocks':'Blocks in this area')+'</h3>'+
    (!r.count?'<p>No measured Brooklyn stretches in this circle. Increase the radius or choose another location.</p>':
    (!ranked?'<p>Ranking needs an enabled metric and at least five measured stretches for each active metric. Showing nearby blocks first.</p>':'')+radiusCards(r))+
    (r.count>a.limit?'<button id="more-blocks">Show more blocks</button>':'')+'</section></div>';
}
function discoveryPage(){
  const a=radiusSearch;
  const radiusValues=[[0.25,'¼ mile'],[0.5,'½ mile'],[1,'1 mile'],[2,'2 miles'],['custom','Custom']];
  const custom=!radiusValues.slice(0,4).some(([v])=>v===a.miles);
  const choices=Object.entries(radiusLabels).filter(([k])=>k!=='cafes'||typeof brooklynPlaces!=='undefined');
  return '<div class="area-search"><section class="search-fields"><form id="location-search"><label>Brooklyn address, intersection or neighborhood<input id="area-query" autocomplete="off" placeholder="e.g. Bedford Ave &amp; N 7th St" required></label><button class="primary">Find location</button></form>'+
    '<div class="choices"><button id="detect-area">Use my location</button><button data-example="Downtown Brooklyn">Downtown Brooklyn</button><button data-example="Williamsburg">Williamsburg</button></div><div id="area-feedback" role="status"></div><div id="area-choices"></div>'+
    '<div class="weights"><label>Search radius<select id="area-radius">'+radiusOptions(radiusValues,custom?'custom':a.miles)+'</select></label><label id="custom-label" '+(custom?'':'hidden')+'>Radius in miles<input id="custom-radius" type="number" min=".05" max="10" step="any" value="'+a.miles+'"></label><label>8–9 a.m. traffic<select id="area-day">'+radiusOptions([['weekday','Weekday'],['weekend','Weekend']],a.day)+'</select></label></div>'+
    '<fieldset><legend>What matters for this search?</legend><div class="weights">'+choices.map(([k,label])=>'<label>'+label+'<select data-weight="'+k+'">'+radiusOptions([[0,'Off'],[1,'Standard'],[2,'High'],[3,'Highest']],a.weights[k])+'</select></label>').join('')+
    (typeof brooklynPlaces!=='undefined'?'<label>Café preference<select id="cafe-preference">'+radiusOptions([['fewer','Fewer competitors'],['more','Café clusters']],a.cafePreference)+'</select></label>':'')+'</div></fieldset>'+
    '<details><summary>How blocks are compared</summary><p>Each active measure is ranked against the stretches in your circle. Standard, High and Highest give it one, two or three votes in the weighted average. Ties go to the nearer midpoint. With fewer than five measured stretches we withhold a score.</p><p>Traffic is modeled pedestrians from 8–9 a.m. (2018–19). Households (2020–24), jobs (2023) and mapped cafés use a fixed 400 m catchment around each stretch. Mapped cafés include open and unverified-status listings. Coverage stops at Brooklyn’s boundary. Confirm competitors and count pedestrians at the actual entrance before comparing a storefront’s rent.</p></details></section>'+
    '<section id="area-results">'+(a.center?radiusResults():'<p>Choose a location to compare the blocks around it.</p>')+'</section><p>'+routeButton('Manage other blocks on your radar','Blocks')+'</p></div>';
}
function refreshRadius(){
  if(view==='Discovery'&&$('area-results'))$('area-results').innerHTML=radiusResults();
}
function setAreaCenter(center){
  if(view!=='Discovery'||!$('area-results'))return;
  radiusSearch.center=center;radiusSearch.limit=5;radiusSearch.moveCenter=false;
  $('area-feedback').textContent='';$('area-choices').replaceChildren();refreshRadius();
}
function bindRadiusSearch(){
  const a=radiusSearch;
  const feedback=$('area-feedback');
  async function search(q){
    const id=++a.request;
    const choices=await resolveBrooklynLocation(q);
    if(id!==a.request||!feedback.isConnected)return;
    a.choices=choices;
    if(choices.length===1)return setAreaCenter(choices[0]);
    feedback.textContent=choices.length?'Choose the intended location.':'No match in the Brooklyn street index. Try two cross streets or a neighborhood.';
    $('area-choices').innerHTML=choices.map((c,i)=>'<button data-location-choice="'+i+'">'+esc(c.label)+'</button>').join(' ');
  }
  $('location-search').onsubmit=e=>{e.preventDefault();search($('area-query').value.trim());};
  document.querySelectorAll('[data-example]').forEach(b=>b.onclick=()=>{ $('area-query').value=b.dataset.example;search(b.dataset.example); });
  $('area-choices').onclick=e=>{const b=e.target.closest('[data-location-choice]');if(b)setAreaCenter(a.choices[Number(b.dataset.locationChoice)]);};
  $('detect-area').onclick=()=>{
    const id=++a.request;
    const current=()=>id===a.request&&feedback.isConnected;
    if(!navigator.geolocation){feedback.textContent='Device location is unavailable. Enter a location above.';return;}
    feedback.textContent='Locating this device…';
    navigator.geolocation.getCurrentPosition(p=>{
      if(current())setAreaCenter({label:'Current location (±'+Math.round(p.coords.accuracy)+' m)',pin:[p.coords.longitude,p.coords.latitude]});
    },()=>{if(current())feedback.textContent='Could not get your location. Enter an address or intersection above.';},{timeout:10000,enableHighAccuracy:true});
  };
  function changed(){a.limit=5;if(a.center)refreshRadius();}
  $('area-radius').onchange=e=>{
    const custom=e.target.value==='custom';$('custom-label').hidden=!custom;
    if(custom){$('custom-radius').focus();return;}
    a.miles=Number(e.target.value);$('custom-radius').value=a.miles;changed();
  };
  $('custom-radius').onchange=e=>{
    const v=e.target.valueAsNumber;
    if(!Number.isFinite(v)||v<0.05||v>10){feedback.textContent='Choose a radius from 0.05 to 10 miles.';return;}
    feedback.textContent='';a.miles=v;changed();
  };
  $('area-day').onchange=e=>{a.day=e.target.value;changed();};
  document.querySelectorAll('[data-weight]').forEach(el=>el.onchange=()=>{a.weights[el.dataset.weight]=Number(el.value);changed();});
  if($('cafe-preference'))$('cafe-preference').onchange=e=>{a.cafePreference=e.target.value;changed();};
  $('area-results').onclick=e=>{
    if(e.target.closest('#more-blocks')){a.limit+=10;refreshRadius();return;}
    if(e.target.closest('#move-radius')){a.moveCenter=!a.moveCenter;refreshRadius();return;}
    if(e.target.id==='show-places'){a.showPlaces=e.target.checked;refreshRadius();return;}
    const map=e.target.closest('#radius-map');
    if(!map)return;
    if(a.moveCenter){
      const point=new DOMPoint(e.clientX,e.clientY).matrixTransform(map.getScreenCTM().inverse());
      const [lon,lat]=a.center.pin;
      ++a.request;
      setAreaCenter({label:'Selected map location',pin:[lon+(point.x-230)*a.miles/(195*69.093*Math.cos(lat*Math.PI/180)),lat-(point.y-212)*a.miles/(195*69.093)]});return;
    }
    const placeMarker=e.target.closest('[data-map-place]');
    if(placeMarker){
      const p=brooklynPlaces.places[Number(placeMarker.dataset.mapPlace)];
      $('map-place-info').textContent=p.name+' · '+p.category.replaceAll('_',' ')+' · source confidence '+p.confidence.toFixed(3);return;
    }
    const marker=e.target.closest('[data-map-block]');
    if(marker){activeBlockId=a.result.blocks[Number(marker.dataset.mapBlock)].id;navigate('Block detail');}
  };
}

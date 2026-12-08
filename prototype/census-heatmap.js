const censusLayers = {
  retailSites400m:{label:'Retail sites nearby',unit:'typical distinct retail/storefront properties within 400 m',breaks:[5,20,50,100],source:'PLUTO 26v3 · DOF 2025 registrations · straight-line distance'},
  reportedVacantProperties400m:{label:'Reported vacant properties · Dec 2025',unit:'typical properties with a reported vacant storefront within 400 m',breaks:[1,3,6,12],source:'NYC DOF · December 31, 2025 · not current listings'},
  commercialRent:{label:'Commercial rent · 2024 benchmark',unit:'annual dollars / sq ft',breaks:[30,45,60,90],source:'NYC DOF 2024 · tract median rent received × 12'},

  incomeTrend:{label:'Income trend · real change',unit:'percent change in inflation-adjusted median',breaks:[-20,-5,5,20],source:'ACS B19013 · 2015–19 vs 2020–24 · BLS CPI-U'},
  incomeTrendEvidence:{label:'Income trend · conservative evidence',unit:'lower bound of real change / prior income (%)',breaks:[-20,-5,5,20],source:'ACS B19013 · approximate 90% dollar-difference uncertainty'},

  compositeScore:{label:'Area opportunity · composite',unit:'relative fit / 100',breaks:[20,40,60,80],source:'Pilot composite · adjustable weights'},
  jobsDensity:{label:'Jobs · density',unit:'primary jobs / km² of land',breaks:[1000,5000,15000,40000],source:'Census LODES 2023 · primary jobs'},
  cafesNearby400m:{label:'Cafés · nearby',unit:'mapped cafés within 400 m · group median',breaks:[2,5,10,20],source:'Overture 2026-11-18.0 · confidence > 0.70 · straight-line distance'},
  destinationsDensity:{label:'Schools & libraries · density',unit:'mapped destinations / km² of land',breaks:[5,10,20,40],source:'Overture 2026-11-18.0 · selected education/library categories'},
  transitWalkMinutes:{label:'Walk to subway · modeled minutes',unit:'minutes walking · shorter is closer',breaks:[5,10,15,20],source:'MTA entrances 2024 · Census street network 2025'},
  highIncomeShare:{label:'Households earning $100k+',unit:'percent of households',breaks:[20,40,60,80],source:'ACS 2020–24 · B19001'},
  rentBurdenShare:{label:'Renter housing-cost burden',unit:'percent paying 30%+ of income in rent',breaks:[20,40,60,80],source:'ACS 2020–24 · B25070'},

  householdDensity:{label:'Households · density',unit:'households / km² of land',breaks:[5000,10000,15000,25000],source:'ACS 2020–24 · B25003'},
  medianIncome:{label:'Household income · median',unit:'2024 dollars',breaks:[40000,75000,100000,150000],source:'ACS 2020–24 · B19013'},
  weekdayTraffic:{label:'Foot traffic · weekday morning',unit:'modeled pedestrians/hour per segment',breaks:[50,150,300,600],source:'NYCWalks 2026 model · 2018–19 calibration · 8–9 a.m.'},
  weekendTraffic:{label:'Foot traffic · weekend morning',unit:'modeled pedestrians/hour per segment',breaks:[50,150,300,600],source:'NYCWalks 2026 model · 2018–19 calibration · 8–9 a.m.'}
};
const censusColors=['#fff3bf','#fed97a','#fca44d','#e65c35','#a72330'];
const opportunityColors=['#edf3dc','#c5dfae','#8ac38c','#4b9977','#155747'];
const incomeTrendColors=['#b14f55','#e1a197','#eee9dc','#a0c7a9','#34765a'];
let censusOverlay=null;
const heatmapMedians=new Map();
function heatmapValue(p,key){
  if(Number.isFinite(p[key])||key==='compositeScore')return {value:p[key],imputed:false};
  if(!heatmapMedians.has(key)){
    const values=censusHeatmap.features.map(f=>f.properties.siteEligible===false?null:f.properties[key]).filter(Number.isFinite).sort((a,b)=>a-b);
    heatmapMedians.set(key,values.length?(values[Math.floor((values.length-1)/2)]+values[Math.floor(values.length/2)])/2:null);
  }
  return {value:heatmapMedians.get(key),imputed:true};
}
function censusColor(value,config){
  if(!Number.isFinite(value))return '#b8bdc1';
  return (config===censusLayers.compositeScore?opportunityColors:config===censusLayers.incomeTrend||config===censusLayers.incomeTrendEvidence?incomeTrendColors:censusColors)[config.breaks.filter(b=>value>=b).length];
}
function censusLayerPopup(p,key){
  const config=censusLayers[key],{value,imputed}=heatmapValue(p,key);
  if(key==='commercialRent')return commercialRentPopup(p);
  if(key==='transitWalkMinutes')return transitWalkPopup(p);
  if(key.startsWith('incomeTrend'))return incomeTrendPopup(p);
  if(key==='compositeScore')return '<strong>Block group '+esc(p.geoid)+'</strong>'+compositeBreakdown(p);
  let measured=Number.isFinite(value)?num(value,key==='medianIncome'?0:1):'No data';
  if(key==='medianIncome'&&value===250001)measured='$250,000 or more';
  else if(key==='medianIncome'&&Number.isFinite(value))measured='$'+measured;
  const period=key.startsWith('weekend')?'weekend':'weekday';
  return '<strong>Block group '+esc(p.geoid)+'</strong><p>'+config.label+': <strong>'+measured+'</strong><br>'+config.unit+(imputed?' · median used':'')+'</p>'+
    (key==='medianIncome'?'<p>90% margin of error: '+(p.incomeMoe===null?'unavailable':'± $'+num(p.incomeMoe))+'</p>':
    key==='householdDensity'?'<p>'+num(p.households)+' occupied households · '+num(p.landSqKm,3)+' km² land<br>Household estimate 90% margin of error: '+(p.householdsMoe===null?'unavailable':'± '+num(p.householdsMoe))+'</p>':
    key.includes('Traffic')?'<p>Length-weighted mean of lines intersecting this polygon.<br>'+num(p[period+'Meters']/1000,2)+' km of measured network · '+num(p.segments)+' intersecting segment IDs</p>':key.endsWith('Density')?'<p>Raw group total: '+num(p[key.replace('Density','')])+'</p>':'')+
    '<small>'+config.source+' · TIGER/Line 2024 boundaries</small>';
}
function censusPopup(p,key){
  const detail=censusLayerPopup(p,key);
  // SS-BK-17: name the group's best café-model block in this search; the area composite is no longer shown.
  const best=radiusSearch.result?.recommendations.find(b=>b.geoid===p.geoid);
  const summary='<p class="selected-block-ranking">'+(best?.cafe?'Highest café-model block here: '+esc(corridorLabel(best))+' · rank '+num(best.cafe.rank)+' of '+num(cafeModel.count):'No café-model block from this group in this search')+'</p>';
  return detail.replace('</strong>','</strong>'+summary);
}
function prepareMapNotes(legend) {
  const panel=legend.parentElement;
  let notes=panel.querySelector('.map-layer-notes');
  if(notes)return notes;
  const accordion=document.createElement('details');
  accordion.className='map-notes';
  const summary=document.createElement('summary');
  summary.textContent='About this map';
  notes=document.createElement('div');
  notes.className='map-layer-notes';
  const recommendationNote=panel.querySelector('.map-legend');
  recommendationNote.before(accordion);
  accordion.append(summary,notes,recommendationNote);
  return notes;
}
function updateCensusOverlay(){
  if(!browseMap)return;
  const selected=censusOverlay?.getLayers().find(layer=>layer.isPopupOpen())?.feature.properties.geoid;
  if(censusOverlay){browseMap.removeLayer(censusOverlay);censusOverlay=null;}
  computeComposite(radiusSearch.day,radiusSearch.weights,radiusSearch.cafePreference);
  const key=radiusSearch.heatmap,config=censusLayers[key];
  const legend=$('census-legend');
  const notes=legend && prepareMapNotes(legend);
  if(!config){if(legend){legend.hidden=true;notes.replaceChildren();}return;}
  if(!browseMap.getPane('census'))browseMap.createPane('census').style.zIndex=350;
  censusOverlay=L.geoJSON(censusHeatmap,{
    pane:'census',
    filter:feature=>feature.properties.siteEligible!==false&&
      (!window.areaExplorer||areaExplorer.showGroup(feature.properties.geoid)),
    style:feature=>({color:'#fff',weight:.7,fillColor:censusColor(heatmapValue(feature.properties,key).value,config),fillOpacity:radiusSearch.heatOpacity}),
    onEachFeature:(feature,layer)=>{
      layer.on('click',()=>{
        const block=radiusSearch.result?.recommendations.find(b=>b.geoid===feature.properties.geoid);
        if(block)selectRecommendationFromMap(block);
      });
      layer.bindPopup(()=>{
        const content=document.createElement('div');
        content.innerHTML=censusPopup(feature.properties,key);
        const button=document.createElement('button');
        const id='group:'+feature.properties.geoid;
        button.textContent=blockComparison.selections.some(s=>s.id===id)?'Remove from comparison':'Add area to comparison';
        button.onclick=()=>{
          addGroupToComparison(feature.properties,layer.getPopup().getLatLng()||layer.getBounds().getCenter());
          button.textContent=blockComparison.selections.some(s=>s.id===id)?'Remove from comparison':'Add area to comparison';
        };
        content.append(button);
        const street=rentScenario.groupStreet(feature.properties.geoid);
        if(street){
          const rent=document.createElement('button');
          rent.textContent='Compare '+street.label+' with my figures';
          rent.onclick=()=>rentScenario.openMapBlock(street.id);
          content.append(rent);
        }
        return content;
      },{keepInView:true,autoPanPaddingTopLeft:[16,90],autoPanPaddingBottomRight:[16,16]});
    }
  }).addTo(browseMap);
  syncRecommendationHighlights();
  if(selected)censusOverlay.getLayers().find(layer=>layer.feature.properties.geoid===selected)?.openPopup();
  if(!legend)return;
  legend.hidden=false;
  legend.innerHTML='<strong>'+config.label+'</strong><small>'+config.unit+'</small><div class="heat-scale">'+(key==='compositeScore'?opportunityColors:key.startsWith('incomeTrend')?incomeTrendColors:censusColors).map((color,i)=>{
    const low=i?config.breaks[i-1]:0,high=config.breaks[i];
    const label=i===0?'Under '+num(high):high?num(low)+'–'+num(high):num(low)+'+';
    return '<span><i style="background:'+color+'"></i>'+label+'</span>';
  }).join('')+'<span><i style="background:#b8bdc1"></i>No data</span></div>';
  notes.innerHTML='<small>'+config.source+' · block groups · fixed scale across Brooklyn</small><small>Missing components use their Brooklyn median.</small>'+
    (key==='compositeScore'?'<small>Higher = stronger relative fit. Rent, availability and build-out need a storefront check.</small>':'')+
    (key.startsWith('incomeTrend')?'<small>2019 income adjusted into 2024 dollars. Changed boundaries and top-coded estimates show gray. Income trend starts off in the composite.</small>':'')+
    (key.includes('Traffic')?'<small>Weighted by intersecting line length. Counts are network estimates; shared boundary lines can contribute to both neighbors.</small>':'');
}
let weightFrame=null;
function scheduleLiveWeights(){
  document.querySelectorAll('#component-switches [data-demand-budget]').forEach(el=>{el.textContent=compositeBudgetSummary(radiusSearch.weights);});
  radiusSearch.heatmap='compositeScore';$('heatmap-layer').value='compositeScore';
  document.querySelectorAll('[data-map-weight]').forEach(slider=>{
    const key=slider.dataset.mapWeight,weight=radiusSearch.weights[key];
    $('component-weight-'+key).textContent=weight>0?num(weight,1)+'%':'Off';
    slider.value=weight;
    slider.disabled=weightControlsLocked(radiusSearch.weights,key);
    document.querySelector('[data-component="'+key+'"]').checked=weight>0;
  });
  if(weightFrame!==null)cancelAnimationFrame(weightFrame);
  weightFrame=requestAnimationFrame(()=>{weightFrame=null;applyLiveComponents();});
}
function bindCensusControls(){
  // SS-BK-17 removed the area-composite weight controls from the Blocks map; bind them only if present.
  if($('component-switches'))bindComponentSwitches();
  bindMapLayerControls();
}
function bindComponentSwitches(){
  $('component-switches').onclick=e=>{
    const button=e.target.closest('[data-component-info]');
    if(button)showComponentInfo(button.dataset.componentInfo);
  };
  document.querySelector('.map-weight-accordion').ontoggle=()=>{if(browseMap)browseMap.invalidateSize();};
  $('component-switches').oninput=e=>{
    const key=e.target.dataset.mapWeight;
    if(!key)return;
    const share=Number(e.target.value);
    radiusSearch.rememberedWeights??={};
    if(share>0)radiusSearch.rememberedWeights[key]=share;
    radiusSearch.weights=changeCompositeShare(radiusSearch.weights,key,share);
    scheduleLiveWeights();
  };
  $('component-switches').onchange=e=>{
    const key=e.target.dataset.component;
    if(!key)return;
    radiusSearch.rememberedWeights??={};
    if(!e.target.checked)radiusSearch.rememberedWeights[key]=radiusSearch.weights[key];
    radiusSearch.weights=toggleCompositeComponent(radiusSearch.weights,key,e.target.checked,radiusSearch.rememberedWeights);
    scheduleLiveWeights();
  };
}
function bindMapLayerControls(){
  $('heatmap-layer').onchange=e=>{
    radiusSearch.heatmap=e.target.value;
    updateCensusOverlay();
    window.areaExplorer?.refreshMapKey();
  };
  $('heatmap-opacity').oninput=e=>{
    radiusSearch.heatOpacity=Number(e.target.value);
    if(censusOverlay)censusOverlay.setStyle({fillOpacity:radiusSearch.heatOpacity});
  };
}
function componentSwitches(){
  return '<details class="map-weight-accordion"><summary>Component weights <small>Adjust importance</small></summary><fieldset id="component-switches" class="component-switches"><legend class="sr">Component weights</legend><p class="component-weight-hint">Weights total 100%; adjusting one redistributes the rest.</p><p class="component-weight-hint" data-demand-budget>'+compositeBudgetSummary(radiusSearch.weights)+'</p>'+
    compositeScoringKeys.map(key=>{
      const weight=radiusSearch.weights[key];
      return '<div class="map-weight-control"><label><input type="checkbox" data-component="'+key+'" aria-label="'+compositeLabels[key]+'" '+(weight>0?'checked':'')+'>'+componentControlName(key)+'<output id="component-weight-'+key+'">'+(weight>0?num(weight,1)+'%':'Off')+'</output></label><button type="button" class="component-info" data-component-info="'+key+'" aria-label="About '+compositeLabels[key]+'">i</button><input type="range" min="0" max="100" step=".1" '+(weightControlsLocked(radiusSearch.weights,key)?'disabled ':'')+'value="'+weight+'" data-map-weight="'+key+'" aria-label="'+compositeLabels[key]+' weight"></div>';
    }).join('')+'</fieldset></details>';
}
function applyLiveComponents(){
  radiusRanking();
  if(view==='Discovery'){
    const template=document.createElement('template');
    template.innerHTML=radiusResults();
    document.querySelector('.block-list').replaceWith(template.content.querySelector('.block-list'));
    updateRecommendationMarkers();
  }else if(view==='Block detail'){
    const block=lookupBrooklynBlock(activeBlockId,journeyOptions());
    if(block){
      const template=document.createElement('template');
      template.innerHTML=blockExplorePage(block);
      document.querySelector('.block-list').replaceWith(template.content.querySelector('.block-list'));
    }
  }
  updateCensusOverlay();
  updateBlockComparison();
  window.areaExplorer?.afterRender();
  window.areaExplorer?.save();
}

function incomeTrendPopup(p){
  const {value:change,imputed}=heatmapValue(p,'incomeTrend');
  return '<strong>Block group '+esc(p.geoid)+'</strong><div class="composite-summary"><strong class="composite-score">'+(change===null?'No comparable trend':(change>=0?'+':'')+num(change,1)+'%')+'</strong><p>'+(imputed?'Median used · '+esc(p.incomeTrendStatus):esc(p.incomeTrendStatus))+'</p>'+
    '<details><summary>Compare periods</summary><div class="calculation-detail">'+
    (!imputed&&change!==null?'<p>2015–2019 median: $'+num(p.income2019)+'<br>In 2024 dollars: $'+num(p.income2019Real)+'<br>2020–2024 median: $'+num(p.medianIncome)+'</p><p>Conservative change lower bound: '+num(p.incomeTrendEvidence,1)+'%.</p>':'')+
    '<p>ACS B19013, non-overlapping five-year periods. BLS annual CPI-U adjusts 2019 income by '+num(313.689/255.657,4)+'. We compare matching GEOIDs with at least 98% polygon overlap. Approximate 90% uncertainty combines the two income margins of error.</p><p>Area income can change with resident turnover. Check how that change relates to customers and rents on the ground.</p></div></details></div>';
}

function commercialRentPopup(p){
  const {value,imputed}=heatmapValue(p,'commercialRent');
  return '<strong>Block group '+esc(p.geoid)+'</strong><div class="composite-summary"><strong class="composite-score">$'+num(value,1)+'<small> / sq ft / year</small></strong><p>'+(imputed?'Brooklyn median used':'2024 tract-level benchmark')+'</p><details><summary>Rent estimate details</summary><div class="calculation-detail"><p>NYC DOF median monthly rent received for leased storefronts, multiplied by 12. '+(p.rentTract?'Census tract '+esc(p.rentTract)+'. ':'')+'At 750 sq ft, this benchmark implies approximately $'+num(value*750/12)+'/month.</p><p>Reported rent describes existing leases in 2024. Verify the current ask, extra charges and usable area with the leasing contact.</p><a href="https://data.cityofnewyork.us/d/dxru-eun8">NYC DOF storefront statistics</a></div></details></div>';
}

function transitWalkPopup(p){
  const {value,imputed}=heatmapValue(p,'transitWalkMinutes');
  return '<strong>Block group '+esc(p.geoid)+'</strong><p>Walk to subway: <strong>'+num(value,1)+' min</strong>'+(imputed?' · median used':'')+'</p><details><summary>Walking estimate</summary><p>Typical shortest street-network walk to an entry-enabled MTA subway entrance, at 80 meters/minute. Entrances across group boundaries count. '+num(p.transitWalkRoutedCount)+' of '+num(p.transitWalkOriginCount)+' origins routed ('+esc(p.transitWalkOriginMethod)+').</p><p>MTA entrances 2024 · Census TIGER streets 2025. Network and entrance connectors are modeled. Excludes buses, service frequency and live closures. This is not an accessible-route check.</p></details>';
}

const censusLayers = {
  incomeTrend:{label:'Real income change · 2015–19 to 2020–24',unit:'percent change in inflation-adjusted median',breaks:[-20,-5,5,20],source:'ACS B19013 · 2015–19 vs 2020–24 · BLS CPI-U'},
  incomeTrendEvidence:{label:'Income trend · conservative evidence',unit:'lower bound of real change / prior income (%)',breaks:[-20,-5,5,20],source:'ACS B19013 · approximate 90% dollar-difference uncertainty'},

  compositeScore:{label:'Area opportunity · composite',unit:'relative fit / 100',breaks:[20,40,60,80],source:'Pilot composite · adjustable weights'},
  incomeContext:{label:'Resident income context',unit:'three ACS percentile measures / 100',breaks:[20,40,60,80],source:'ACS 2020–24 · B19013, B19001, B25070'},
  jobsDensity:{label:'Workplace density',unit:'primary jobs / km² of land',breaks:[1000,5000,15000,40000],source:'Census LODES 2023 · primary jobs'},
  cafesDensity:{label:'Café density',unit:'mapped cafés / km² of land',breaks:[5,15,30,60],source:'Overture 2026-11-18.0 · confidence > 0.70'},
  destinationsDensity:{label:'Schools and libraries',unit:'mapped destinations / km² of land',breaks:[5,10,20,40],source:'Overture 2026-11-18.0 · selected education/library categories'},
  transitDensity:{label:'Transit station density',unit:'mapped stations / km² of land',breaks:[2,5,10,20],source:'Overture 2026-11-18.0 · station records'},
  highIncomeShare:{label:'Households earning $100k+',unit:'percent of households',breaks:[20,40,60,80],source:'ACS 2020–24 · B19001'},
  rentBurdenShare:{label:'Renter housing-cost burden',unit:'percent paying 30%+ of income in rent',breaks:[20,40,60,80],source:'ACS 2020–24 · B25070'},

  householdDensity:{label:'Household density',unit:'households / km² of land',breaks:[5000,10000,15000,25000],source:'ACS 2020–24 · B25003'},
  medianIncome:{label:'Median household income',unit:'2024 dollars',breaks:[40000,75000,100000,150000],source:'ACS 2020–24 · B19013'},
  weekdayTraffic:{label:'Weekday morning foot traffic',unit:'modeled pedestrians/hour per segment',breaks:[50,150,300,600],source:'NYCWalks 2018–19 · 8–9 a.m.'},
  weekendTraffic:{label:'Weekend morning foot traffic',unit:'modeled pedestrians/hour per segment',breaks:[50,150,300,600],source:'NYCWalks 2018–19 · 8–9 a.m.'}
};
const censusColors=['#fff3bf','#fed97a','#fca44d','#e65c35','#a72330'];
const opportunityColors=['#edf3dc','#c5dfae','#8ac38c','#4b9977','#155747'];
const incomeTrendColors=['#b14f55','#e1a197','#eee9dc','#a0c7a9','#34765a'];
let censusOverlay=null;
function censusColor(value,config){
  if(!Number.isFinite(value))return '#b8bdc1';
  return (config===censusLayers.compositeScore?opportunityColors:config===censusLayers.incomeTrend||config===censusLayers.incomeTrendEvidence?incomeTrendColors:censusColors)[config.breaks.filter(b=>value>=b).length];
}
function censusPopup(p,key){
  const config=censusLayers[key],value=p[key];
  if(key.startsWith('incomeTrend'))return incomeTrendPopup(p);
  if(key==='compositeScore')return '<strong>Block group '+esc(p.geoid)+'</strong>'+compositeBreakdown(p);
  let measured=Number.isFinite(value)?num(value,key==='medianIncome'?0:1):'No data';
  if(key==='medianIncome'&&value===250001)measured='$250,000 or more';
  else if(key==='medianIncome'&&Number.isFinite(value))measured='$'+measured;
  const period=key.startsWith('weekend')?'weekend':'weekday';
  return '<strong>Block group '+esc(p.geoid)+'</strong><p>'+config.label+': <strong>'+measured+'</strong><br>'+config.unit+'</p>'+
    (key==='medianIncome'?'<p>90% margin of error: '+(p.incomeMoe===null?'unavailable':'± $'+num(p.incomeMoe))+'</p>':
    key==='householdDensity'?'<p>'+num(p.households)+' occupied households · '+num(p.landSqKm,3)+' km² land<br>Household estimate 90% margin of error: '+(p.householdsMoe===null?'unavailable':'± '+num(p.householdsMoe))+'</p>':
    key.includes('Traffic')?'<p>Length-weighted mean of lines intersecting this polygon.<br>'+num(p[period+'Meters']/1000,2)+' km of measured network · '+num(p.segments)+' intersecting segment IDs</p>':key==='incomeContext'?'<p>Equal average of the median-income percentile, $100k+ household-share percentile and inverse renter-burden percentile. These describe resident context.</p>':key.endsWith('Density')?'<p>Raw group total: '+num(p[key.replace('Density','')])+'</p>':'')+
    '<small>'+config.source+' · TIGER/Line 2024 boundaries</small>';
}
function updateCensusOverlay(){
  if(!browseMap)return;
  const selected=censusOverlay?.getLayers().find(layer=>layer.isPopupOpen())?.feature.properties.geoid;
  if(censusOverlay){browseMap.removeLayer(censusOverlay);censusOverlay=null;}
  computeComposite(radiusSearch.day,radiusSearch.weights,radiusSearch.cafePreference);
  const key=radiusSearch.heatmap,config=censusLayers[key];
  const legend=$('census-legend');
  if(!config){if(legend)legend.hidden=true;return;}
  if(!browseMap.getPane('census'))browseMap.createPane('census').style.zIndex=350;
  censusOverlay=L.geoJSON(censusHeatmap,{
    pane:'census',
    style:feature=>({color:'#fff',weight:.7,fillColor:censusColor(feature.properties[key],config),fillOpacity:radiusSearch.heatOpacity}),
    onEachFeature:(feature,layer)=>layer.bindPopup(censusPopup(feature.properties,key))
  }).addTo(browseMap);
  if(selected)censusOverlay.getLayers().find(layer=>layer.feature.properties.geoid===selected)?.openPopup();
  if(!legend)return;
  legend.hidden=false;
  legend.innerHTML='<strong>'+config.label+'</strong><small>'+config.unit+'</small><div class="heat-scale">'+(key==='compositeScore'?opportunityColors:key.startsWith('incomeTrend')?incomeTrendColors:censusColors).map((color,i)=>{
    const low=i?config.breaks[i-1]:0,high=config.breaks[i];
    const label=i===0?'Under '+num(high):high?num(low)+'–'+num(high):num(low)+'+';
    return '<span><i style="background:'+color+'"></i>'+label+'</span>';
  }).join('')+'<span><i style="background:#b8bdc1"></i>No data</span></div><small>'+config.source+' · block groups · fixed scale across Brooklyn</small>'+
    (key==='compositeScore'?'<small>Higher = stronger relative fit. Gray = missing enabled evidence. Rent, availability and build-out need a storefront check.</small>':'')+
    (key.startsWith('incomeTrend')?'<small>2019 income adjusted into 2024 dollars. Changed boundaries and top-coded estimates show gray. Income trend starts off in the composite.</small>':'')+
    (key.includes('Traffic')?'<small>Weighted by intersecting line length. Counts are network estimates; shared boundary lines can contribute to both neighbors.</small>':'');
}
function bindCensusControls(){
  $('component-switches').onchange=e=>{
    const key=e.target.dataset.component;
    if(!key)return;
    radiusSearch.rememberedWeights??={};
    if(e.target.checked)radiusSearch.weights[key]=radiusSearch.rememberedWeights[key]||defaultCompositeWeights[key]||1;
    else {radiusSearch.rememberedWeights[key]=radiusSearch.weights[key];radiusSearch.weights[key]=0;}
    radiusSearch.heatmap='compositeScore';$('heatmap-layer').value='compositeScore';
    applyLiveComponents();
  };
  $('heatmap-layer').onchange=e=>{
    radiusSearch.heatmap=e.target.value;
    updateCensusOverlay();
  };
  $('heatmap-opacity').oninput=e=>{
    radiusSearch.heatOpacity=Number(e.target.value);
    if(censusOverlay)censusOverlay.setStyle({fillOpacity:radiusSearch.heatOpacity});
  };
}

function componentSwitches(){
  const short={traffic:'Foot traffic',households:'Households',jobs:'Jobs',wealth:'Income',destinations:'Destinations',transit:'Transit',cafes:'Cafés',trend:'Income trend'};
  return '<fieldset id="component-switches" class="component-switches"><legend>Score components <small>Updates live</small></legend>'+
    Object.keys(compositeLabels).map(key=>'<label><input type="checkbox" data-component="'+key+'" aria-label="'+compositeLabels[key]+'" '+(radiusSearch.weights[key]>0?'checked':'')+'>'+short[key]+'</label>').join('')+'</fieldset>';
}
function applyLiveComponents(){
  const result=radiusRanking();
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
}

function incomeTrendPopup(p){
  const change=p.incomeTrend;
  return '<strong>Block group '+esc(p.geoid)+'</strong><div class="composite-summary"><strong class="composite-score">'+(change===null?'No comparable trend':(change>=0?'+':'')+num(change,1)+'%')+'</strong><p>'+esc(p.incomeTrendStatus)+'</p>'+
    '<details><summary>Compare periods</summary><div class="calculation-detail">'+
    (change!==null?'<p>2015–2019 median: $'+num(p.income2019)+'<br>In 2024 dollars: $'+num(p.income2019Real)+'<br>2020–2024 median: $'+num(p.medianIncome)+'</p><p>Conservative change lower bound: '+num(p.incomeTrendEvidence,1)+'%.</p>':'')+
    '<p>ACS B19013, non-overlapping five-year periods. BLS annual CPI-U adjusts 2019 income by '+num(313.689/255.657,4)+'. We compare matching GEOIDs with at least 98% polygon overlap. Approximate 90% uncertainty combines the two income margins of error.</p><p>Area income can change with resident turnover. Check how that change relates to customers and rents on the ground.</p></div></details></div>';
}

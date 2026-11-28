const censusLayers = {
  householdDensity:{label:'Household density',unit:'households / km² of land',breaks:[5000,10000,15000,25000],source:'ACS 2020–24 · B25003'},
  medianIncome:{label:'Median household income',unit:'2024 dollars',breaks:[40000,75000,100000,150000],source:'ACS 2020–24 · B19013'},
  weekdayTraffic:{label:'Weekday morning foot traffic',unit:'modeled pedestrians/hour per segment',breaks:[50,150,300,600],source:'NYCWalks 2018–19 · 8–9 a.m.'},
  weekendTraffic:{label:'Weekend morning foot traffic',unit:'modeled pedestrians/hour per segment',breaks:[50,150,300,600],source:'NYCWalks 2018–19 · 8–9 a.m.'}
};
const censusColors=['#fff3bf','#fed97a','#fca44d','#e65c35','#a72330'];
let censusOverlay=null;
function censusColor(value,config){
  if(!Number.isFinite(value))return '#b8bdc1';
  return censusColors[config.breaks.filter(b=>value>=b).length];
}
function censusPopup(p,key){
  const config=censusLayers[key],value=p[key];
  let measured=Number.isFinite(value)?num(value,key==='medianIncome'?0:1):'No data';
  if(key==='medianIncome'&&value===250001)measured='$250,000 or more';
  else if(key==='medianIncome'&&Number.isFinite(value))measured='$'+measured;
  const period=key.startsWith('weekend')?'weekend':'weekday';
  return '<strong>Block group '+esc(p.geoid)+'</strong><p>'+config.label+': <strong>'+measured+'</strong><br>'+config.unit+'</p>'+
    (key==='medianIncome'?'<p>90% margin of error: '+(p.incomeMoe===null?'unavailable':'± $'+num(p.incomeMoe))+'</p>':
    key==='householdDensity'?'<p>'+num(p.households)+' occupied households · '+num(p.landSqKm,3)+' km² land<br>Household estimate 90% margin of error: '+(p.householdsMoe===null?'unavailable':'± '+num(p.householdsMoe))+'</p>':
    '<p>Length-weighted mean of lines intersecting this polygon.<br>'+num(p[period+'Meters']/1000,2)+' km of measured network · '+num(p.segments)+' intersecting segment IDs</p>')+
    '<small>'+config.source+' · TIGER/Line 2024 boundaries</small>';
}
function updateCensusOverlay(){
  if(!browseMap)return;
  if(censusOverlay){browseMap.removeLayer(censusOverlay);censusOverlay=null;}
  const key=radiusSearch.heatmap,config=censusLayers[key];
  const legend=$('census-legend');
  if(!config){if(legend)legend.hidden=true;return;}
  if(!browseMap.getPane('census'))browseMap.createPane('census').style.zIndex=350;
  censusOverlay=L.geoJSON(censusHeatmap,{
    pane:'census',
    style:feature=>({color:'#fff',weight:.7,fillColor:censusColor(feature.properties[key],config),fillOpacity:radiusSearch.heatOpacity}),
    onEachFeature:(feature,layer)=>layer.bindPopup(censusPopup(feature.properties,key))
  }).addTo(browseMap);
  if(!legend)return;
  legend.hidden=false;
  legend.innerHTML='<strong>'+config.label+'</strong><small>'+config.unit+'</small><div class="heat-scale">'+censusColors.map((color,i)=>{
    const low=i?config.breaks[i-1]:0,high=config.breaks[i];
    const label=i===0?'Under '+num(high):high?num(low)+'–'+num(high):num(low)+'+';
    return '<span><i style="background:'+color+'"></i>'+label+'</span>';
  }).join('')+'<span><i style="background:#b8bdc1"></i>No data</span></div><small>'+config.source+' · block groups · fixed scale across Brooklyn</small>'+
    (key.includes('Traffic')?'<small>Weighted by intersecting line length. Counts are network estimates; shared boundary lines can contribute to both neighbors.</small>':'');
}
function bindCensusControls(){
  $('heatmap-layer').onchange=e=>{
    radiusSearch.heatmap=e.target.value;
    updateCensusOverlay();
  };
  $('heatmap-opacity').oninput=e=>{
    radiusSearch.heatOpacity=Number(e.target.value);
    if(censusOverlay)censusOverlay.setStyle({fillOpacity:radiusSearch.heatOpacity});
  };
}

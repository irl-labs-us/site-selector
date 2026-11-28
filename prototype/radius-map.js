let browseMap=null;
let recommendationMarkers=null;
let focusedMapBlock=null;
function disposeBrowseMap(){if(browseMap){browseMap.remove();browseMap=null;}}
function initBrowseMap(focusBlock=null){
  disposeBrowseMap();
  focusedMapBlock=focusBlock;
  const target=$('browse-map');
  if(!target)return;
  const a=radiusSearch,r=a.result||radiusRanking();
  browseMap=L.map(target,{scrollWheelZoom:true}).setView([40.65,-73.95],12);
  const map=browseMap;
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{
    maxZoom:19,attribution:'© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
    referrerPolicy:'strict-origin-when-cross-origin'
  }).addTo(map).on('tileerror',()=>{target.setAttribute('aria-label','Map tiles unavailable. Block markers and the results list remain available.');});
  if(a.center){
    const [lon,lat]=a.center.pin;
    const bounds=L.latLng(lat,lon).toBounds(a.miles*1609.344*2);
    L.circleMarker([lat,lon],{radius:6,color:'#fff',weight:2,fillColor:'#2563eb',fillOpacity:1}).addTo(map);
    map.fitBounds(bounds,{padding:[28,28],animate:false});
  }
  const renderer=L.canvas({padding:.5});
  if(focusBlock)map.setView([focusBlock.pin[1],focusBlock.pin[0]],17,{animate:false});
  updateRecommendationMarkers();
  if(a.showPlaces&&typeof brooklynPlaces!=='undefined'){
    const bounds=map.getBounds();
    for(const p of brooklynPlaces.places){
      if(!(p.confidence>.70)||!bounds.contains([p.lat,p.lon]))continue;
      L.circleMarker([p.lat,p.lon],{radius:3,color:p.kind==='cafe'?'#b85a39':'#716491',weight:1,fillOpacity:.85,renderer})
        .bindPopup('<strong>'+esc(p.name)+'</strong><br>'+esc(p.category.replaceAll('_',' '))).addTo(map);
    }
  }
  updateCensusOverlay();
  if(focusBlock){
    L.marker([focusBlock.pin[1],focusBlock.pin[0]],{
      icon:L.divIcon({className:'selected-block-pin',html:'<span aria-label="Selected block">◆</span>',iconSize:[30,36],iconAnchor:[15,26]})
    }).addTo(map).bindTooltip(esc(corridorLabel(focusBlock)),{direction:'top'});
  }
  const action=$('search-map-area');
  map.on('dragend zoomend',()=>{if(!focusBlock&&action?.isConnected)action.hidden=false;});
  map.on('zoomend',updateRecommendationMarkers);
  action.onclick=()=>{
    const c=map.getCenter();
    setAreaCenter({label:'Selected map area',pin:[c.lng,c.lat]});
  };
  updateBlockComparison();
  requestAnimationFrame(()=>{if(browseMap===map)map.invalidateSize();});
}
function selectMapBlock(block,index){
  const content=document.createElement('div');
  const title=document.createElement('strong');
  title.textContent=corridorLabel(block);
  const explanation=document.createElement('p');
  explanation.textContent=(block.score===null?'Unranked':'#'+(index+1)+' · '+num(block.score,1)+'/100')+' · '+num(block.values.traffic)+' modeled pedestrians/hour per segment in the block group';
  const inspect=document.createElement('button');
  inspect.textContent='Explore this block';
  inspect.onclick=()=>{activeBlockId=block.id;navigate('Block detail');};
  const compare=document.createElement('button');
  compare.textContent=blockComparison.selections.some(s=>s.id===block.id)?'Remove from comparison':'Add to comparison';
  compare.onclick=()=>{
    toggleBlockComparison({id:block.id,geoid:block.geoid,label:corridorLabel(block),pin:block.pin});
    compare.textContent=blockComparison.selections.some(s=>s.id===block.id)?'Remove from comparison':'Add to comparison';
  };
  const actions=document.createElement('div');actions.className='popup-block-actions';actions.append(inspect,compare);
  content.append(title,explanation,actions);
  L.popup().setLatLng([block.pin[1],block.pin[0]]).setContent(content).openOn(browseMap);
}

function updateRecommendationMarkers(){
  if(!browseMap)return;
  const map=browseMap,r=radiusSearch.result;
  if(recommendationMarkers)map.removeLayer(recommendationMarkers);
  recommendationMarkers=L.layerGroup().addTo(map);
  // Only listed ranks appear. Nearby labels share a row instead of hiding one another.
  const listed=focusedMapBlock?[]:r.blocks.slice(0,radiusSearch.limit);
  const groups=[];
  for(const [i,b] of listed.entries()){
    if(b.score===null)continue;
    const point=map.latLngToContainerPoint([b.pin[1],b.pin[0]]);
    let group=groups.find(g=>g.point.distanceTo(point)<55);
    if(!group){group={point,items:[]};groups.push(group);}
    group.items.push({block:b,index:i});
  }
  const layout=group=>{
    const columns=Math.min(5,group.items.length);
    const cellWidth=Math.max(31,16+8*Math.max(...group.items.map(item=>String(item.index+1).length)));
    const lat=group.items.reduce((sum,item)=>sum+item.block.pin[1],0)/group.items.length;
    const lon=group.items.reduce((sum,item)=>sum+item.block.pin[0],0)/group.items.length;
    return {lat,lon,point:map.latLngToContainerPoint([lat,lon]),columns,cellWidth,
      width:columns*(cellWidth+3)-3,height:Math.ceil(group.items.length/columns)*33-3};
  };
  // Centroid and label footprint both change when groups combine. Recheck until clear.
  let joined=true;
  while(joined){
    joined=false;
    merge:for(let i=0;i<groups.length;i++)for(let j=i+1;j<groups.length;j++){
      const a=layout(groups[i]),b=layout(groups[j]);
      if(Math.abs(a.point.x-b.point.x)<(a.width+b.width)/2+8&&Math.abs(a.point.y-b.point.y)<(a.height+b.height)/2+8){
        groups[i].items.push(...groups[j].items);groups[i].items.sort((a,b)=>a.index-b.index);
        groups.splice(j,1);joined=true;break merge;
      }
    }
  }
  for(const group of groups){
    const dimensions=layout(group);
    const row=document.createElement('div');row.className='listed-ranks';
    row.style.gridTemplateColumns='repeat('+dimensions.columns+','+dimensions.cellWidth+'px)';
    row.setAttribute('role','group');row.setAttribute('aria-label','Nearby listed recommendations');
    for(const {block,index} of group.items){
      const button=document.createElement('button');button.type='button';
      button.textContent=String(index+1);
      button.setAttribute('aria-label','Rank '+(index+1)+': '+corridorLabel(block));
      button.onclick=event=>{L.DomEvent.stopPropagation(event);selectMapBlock(block,index);};
      row.append(button);
    }
    L.marker([dimensions.lat,dimensions.lon],{keyboard:false,icon:L.divIcon({className:'block-pin',html:row,iconSize:[dimensions.width,dimensions.height],iconAnchor:[dimensions.width/2,dimensions.height/2]})}).addTo(recommendationMarkers);
  }
}

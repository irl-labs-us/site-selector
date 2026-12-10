let browseMap=null;
let recommendationMarkers=null;
let cafeLineLayer=null;
let focusedMapBlock=null;
let mapSelectedBlockId=null,mapHoveredBlockId=null,mapFocusedBlockId=null;
let highlightedCensusLayer=null,highlightLocation=null;
let activeBrowsePopup=null,popupLayoutFrame=null,mapLayoutObserver=null,popupRevealRequested=false;
function disposeBrowseMap(){
  clearStorefrontLayer();
  mapLayoutObserver?.disconnect();mapLayoutObserver=null;
  if(popupLayoutFrame!==null)cancelAnimationFrame(popupLayoutFrame);
  popupLayoutFrame=null;popupRevealRequested=false;activeBrowsePopup=null;highlightedCensusLayer=null;highlightLocation=null;mapHoveredBlockId=null;mapFocusedBlockId=null;
  if(browseMap){browseMap.remove();browseMap=null;}
  censusOverlay=null;recommendationMarkers=null;comparisonMarkers=null;cafeLineLayer=null;
}
function scheduleMapPopupLayout(options={}){
  if(options.reveal===true)popupRevealRequested=true;
  if(!browseMap||popupLayoutFrame!==null)return;
  const map=browseMap;
  popupLayoutFrame=requestAnimationFrame(()=>{
    popupLayoutFrame=null;
    if(browseMap!==map)return;
    map.invalidateSize({pan:false});
    const popup=activeBrowsePopup;
    const reveal=popupRevealRequested;popupRevealRequested=false;
    if(!popup?.isOpen())return;
    if(reveal)map.getContainer().scrollIntoView({block:'nearest',behavior:'instant'});
    popup.options.maxHeight=Math.max(80,map.getContainer().clientHeight-160);
    popup.options.autoPanPaddingTopLeft=L.point(16,90);
    popup.options.autoPanPaddingBottomRight=L.point(16,16);
    popup.options.maxWidth=Math.max(150,Math.min(360,map.getContainer().clientWidth-64));
    popup.update();
  });
}
function setMapRecommendationHover(id){mapHoveredBlockId=id;syncRecommendationHighlights();}
function setMapRecommendationFocus(id){mapFocusedBlockId=id;syncRecommendationHighlights();}
function syncRecommendationHighlights(){
  const activeId=focusedMapBlock?null:mapHoveredBlockId||mapFocusedBlockId||mapSelectedBlockId;
  const block=radiusSearch.result?.recommendations.find(b=>b.id===activeId);
  document.querySelectorAll('.radius-card[data-block-id]').forEach(card=>{
    card.classList.toggle('is-map-selected',card.dataset.blockId===mapSelectedBlockId);
    card.classList.toggle('is-map-hovered',card.dataset.blockId===(mapHoveredBlockId||mapFocusedBlockId));
    if(card.dataset.blockId===mapSelectedBlockId)card.setAttribute('aria-current','true');else card.removeAttribute('aria-current');
  });
  document.querySelectorAll('[data-map-block-ids]').forEach(button=>{
    const ids=JSON.parse(button.dataset.mapBlockIds);
    button.classList.toggle('is-linked-highlight',ids.includes(activeId));
    button.setAttribute('aria-pressed',String(ids.includes(mapSelectedBlockId)));
  });
  if(highlightedCensusLayer){highlightedCensusLayer.setStyle({color:'#fff',weight:.7});highlightedCensusLayer=null;}
  if(!browseMap)return;
  if(block){
    highlightedCensusLayer=censusOverlay?.getLayers().find(layer=>layer.feature.properties.geoid===block.geoid);
    highlightedCensusLayer?.setStyle({color:'#245f98',weight:3});highlightedCensusLayer?.bringToFront();
    if(!highlightLocation)highlightLocation=L.circleMarker([block.pin[1],block.pin[0]],{radius:7,color:'#245f98',weight:3,fillOpacity:.15,interactive:false}).addTo(browseMap);
    else highlightLocation.setLatLng([block.pin[1],block.pin[0]]);
  }else if(highlightLocation){browseMap.removeLayer(highlightLocation);highlightLocation=null;}
}
function selectRecommendationFromMap(block){
  const representative=radiusSearch.result?.recommendations.find(b=>b.geoid===block.geoid);
  if(!representative||view!=='Discovery')return;
  const before=displayedRadiusRecommendations(radiusSearch.result).map(b=>b.id).join('\n');
  rentScenario.chooseCandidate(representative.id);
  mapSelectedBlockId=representative.id;mapHoveredBlockId=null;mapFocusedBlockId=null;
  const after=displayedRadiusRecommendations(radiusSearch.result).map(b=>b.id).join('\n');
  if(before!==after){
    const template=document.createElement('template');template.innerHTML=radiusResults();
    document.querySelector('.block-list').replaceWith(template.content.querySelector('.block-list'));
    updateRecommendationMarkers();
  }
  syncRecommendationHighlights();
  window.areaExplorer?.refreshMapKey();
  const card=[...document.querySelectorAll('.radius-card')].find(card=>card.dataset.blockId===representative.id);
  requestAnimationFrame(()=>{if(card?.isConnected)card.scrollIntoView({behavior:'smooth',block:'nearest'});});
}
function initBrowseMap(focusBlock=null){
  disposeBrowseMap();
  focusedMapBlock=focusBlock;
  const target=$('browse-map');
  if(!target)return;
  const a=radiusSearch,r=a.result||radiusRanking();
  browseMap=L.map(target,{scrollWheelZoom:true}).setView([40.65,-73.95],12);
  const map=browseMap;
  map.on('popupopen',event=>{activeBrowsePopup=event.popup;scheduleMapPopupLayout();});
  map.on('popupclose',event=>{if(activeBrowsePopup===event.popup)activeBrowsePopup=null;});
  mapLayoutObserver=new ResizeObserver(scheduleMapPopupLayout);mapLayoutObserver.observe(target.parentElement);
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
  drawCafeLines();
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
  map.on('zoomend moveend',drawCafeLines);
  action.onclick=()=>{
    if(window.areaExplorer)return window.areaExplorer.searchMapArea(map.getBounds());
    const c=map.getCenter();
    setAreaCenter({label:'Selected map area',pin:[c.lng,c.lat]});
  };
  updateBlockComparison();
  requestAnimationFrame(()=>{
    if(browseMap!==map)return;
    map.invalidateSize({pan:false});
    // The detail map is sized after first layout; centre it on the block once it has its final size.
    if(focusBlock?.cafe)map.fitBounds(focusBlock.cafe.line.map(([lon,lat])=>[lat,lon]),{maxZoom:17,padding:[40,40],animate:false});
  });
}
// SS-BK-17: café-model block faces as lines. Top 10% and top 20% always; other ranked faces from zoom 15.
const cafeLineStyle={1:{color:'#225849',weight:6,opacity:.95},2:{color:'#7fa58c',weight:5,opacity:.95},0:{color:'#8a948f',weight:2,opacity:.7}};
function drawCafeLines(){
  if(!browseMap)return;
  const map=browseMap,r=radiusSearch.result;
  if(cafeLineLayer)map.removeLayer(cafeLineLayer);
  cafeLineLayer=null;
  if(!r?.cafe||view==='Listing leads')return;
  cafeLineLayer=L.layerGroup().addTo(map);
  const renderer=L.canvas({padding:.3,tolerance:8}),bounds=map.getBounds().pad(.2),detail=map.getZoom()>=15;
  r.blocks.forEach((b,index)=>{
    const band=b.cafe.band;
    if(!band&&!detail)return;
    if(!bounds.contains([b.pin[1],b.pin[0]]))return;
    const focused=focusedMapBlock?.id===b.id;
    const zoom=map.getZoom(),scale=zoom>=15?1:zoom>=13?.6:.35;
    const style=focused?{color:'#b4541f',weight:8,opacity:1}:{...cafeLineStyle[band],weight:Math.max(1.5,cafeLineStyle[band].weight*scale)};
    L.polyline(b.cafe.line.map(([lon,lat])=>[lat,lon]),{...style,renderer,interactive:!focusedMapBlock})
      .on('click',event=>{L.DomEvent.stopPropagation(event);selectMapBlock(b,r.recommendations.indexOf(b));})
      .addTo(cafeLineLayer);
  });
  if(focusedMapBlock?.cafe&&!r.blocks.some(b=>b.id===focusedMapBlock.id))
    L.polyline(focusedMapBlock.cafe.line.map(([lon,lat])=>[lat,lon]),{color:'#b4541f',weight:8,opacity:1,renderer,interactive:false}).addTo(cafeLineLayer);
}
function selectCafeMapBlock(block,index){
  if(window.mapExperience){mapSelectedBlockId=block.id;syncRecommendationHighlights();mapExperience.inspect(block);return;}
  selectRecommendationFromMap(block);
  const content=document.createElement('div');
  const title=document.createElement('strong');title.textContent=corridorLabel(block);
  const explanation=document.createElement('p');
  explanation.textContent=(index>=0?'#'+(index+1)+' in this search · ':'')+cafeRankLine(block)+' · '+cafeModel.statusLabels[block.cafe.status];
  // The same actions as the map popup before SS-BK-17; comparison needs the linked block group.
  const listings=document.createElement('button');listings.className='primary';listings.textContent='View listing leads';
  listings.onclick=()=>areaExplorer.focusBlock(block.id);
  const open=document.createElement('button');open.textContent='Explore this block';
  open.onclick=()=>{activeBlockId=block.id;navigate('Block detail');};
  const actions=document.createElement('div');actions.className='popup-block-actions';actions.append(listings,open);
  if(block.geoid){
    const compare=document.createElement('button');
    const label=()=>blockComparison.selections.some(s=>s.id===block.id)?'Remove from comparison':'Add to comparison';
    compare.textContent=label();
    compare.onclick=()=>{toggleBlockComparison({id:block.id,geoid:block.geoid,label:corridorLabel(block),pin:block.pin});compare.textContent=label();};
    actions.append(compare);
  }
  if(block.cafe.link){
    const rent=document.createElement('button');rent.textContent='Compare with my figures';
    rent.onclick=()=>rentScenario.openMapBlock(block.id);actions.append(rent);
  }
  content.append(title,explanation,actions);
  L.popup({keepInView:true,autoPanPaddingTopLeft:[16,90],autoPanPaddingBottomRight:[16,16]}).setLatLng([block.pin[1],block.pin[0]]).setContent(content).openOn(browseMap);
}
function selectMapBlock(block,index){
  if(block.cafe)return selectCafeMapBlock(block,index);
  selectRecommendationFromMap(block);
  const content=document.createElement('div');
  const title=document.createElement('strong');
  title.textContent=corridorLabel(block);
  const explanation=document.createElement('p');
  explanation.textContent=(block.score===null?'Unranked':'#'+(index+1)+' · '+num(block.score,1)+'/100')+' · '+num(block.values.traffic)+' modeled pedestrians/hour per segment in the block group';
  const inspect=document.createElement('button');
  inspect.textContent='Explore this block';
  inspect.onclick=()=>{activeBlockId=block.id;navigate('Block detail');};
  const listings=document.createElement('button');
  listings.textContent='View listing leads';
  listings.className='primary';
  listings.onclick=()=>areaExplorer.focusBlock(block.id);
  const compare=document.createElement('button');
  compare.textContent=blockComparison.selections.some(s=>s.id===block.id)?'Remove from comparison':'Add to comparison';
  compare.onclick=()=>{
    toggleBlockComparison({id:block.id,geoid:block.geoid,label:corridorLabel(block),pin:block.pin});
    compare.textContent=blockComparison.selections.some(s=>s.id===block.id)?'Remove from comparison':'Add to comparison';
  };
  const actions=document.createElement('div');actions.className='popup-block-actions';actions.append(listings,inspect,compare);
  const rent=document.createElement('button');
  rent.textContent='Compare with my figures';
  rent.onclick=()=>rentScenario.openMapBlock(block.id);
  actions.append(rent);
  const commercial=document.createElement('div');commercial.innerHTML=commercialSiteDetails(block);
  content.append(title,explanation,actions,commercial);
  L.popup({keepInView:true,autoPanPaddingTopLeft:[16,90],autoPanPaddingBottomRight:[16,16]}).setLatLng([block.pin[1],block.pin[0]]).setContent(content).openOn(browseMap);
}

function updateRecommendationMarkers(){
  if(!browseMap)return;
  const map=browseMap,r=radiusSearch.result;
  if(recommendationMarkers)map.removeLayer(recommendationMarkers);
  recommendationMarkers=L.layerGroup().addTo(map);
  // Only listed areas appear. Nearby recommendations consolidate into one labeled cluster.
  const listed=focusedMapBlock||view==='Listing leads'?[]:displayedRadiusRecommendations(r);
  const groups=[];
  for(const b of listed){
    const i=r.recommendations.indexOf(b);
    if(b.score===null)continue;
    const point=map.latLngToContainerPoint([b.pin[1],b.pin[0]]);
    let group=groups.find(g=>g.point.distanceTo(point)<55);
    if(!group){group={point,items:[]};groups.push(group);}
    group.items.push({block:b,index:i});
  }
  const layout=group=>{
    const clustered=group.items.length>1;
    const width=clustered?Math.max(76,54+8*String(group.items.length).length):Math.max(32,24+8*String(group.items[0].index+1).length);
    const lat=group.items.reduce((sum,item)=>sum+item.block.pin[1],0)/group.items.length;
    const lon=group.items.reduce((sum,item)=>sum+item.block.pin[0],0)/group.items.length;
    return {lat,lon,point:map.latLngToContainerPoint([lat,lon]),width,height:32};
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
    const button=document.createElement('button');button.type='button';
    button.dataset.mapBlockIds=JSON.stringify(group.items.map(item=>item.block.id));
    if(group.items.length===1){
      const {block,index}=group.items[0];button.textContent=String(index+1);
      button.setAttribute('aria-label','Rank '+(index+1)+': '+corridorLabel(block));
      button.onclick=event=>{L.DomEvent.stopPropagation(event);selectMapBlock(block,index);};
    }else{
      button.className='recommendation-cluster';button.textContent=group.items.length+' blocks';
      button.setAttribute('aria-label',group.items.length+' nearby ranked blocks. Zoom in to choose.');
      button.onclick=event=>{
        L.DomEvent.stopPropagation(event);
        if(map.getZoom()<18){map.fitBounds(L.latLngBounds(group.items.map(item=>[item.block.pin[1],item.block.pin[0]])),{padding:[55,55],maxZoom:18});return;}
        const choices=document.createElement('div');choices.className='cluster-choices';
        for(const {block,index} of group.items){
          const choice=document.createElement('button');choice.type='button';choice.textContent='Rank '+(index+1)+' · '+corridorLabel(block);
          choice.onclick=()=>selectMapBlock(block,index);choices.append(choice);
        }
        L.popup({keepInView:true,autoPanPaddingTopLeft:[16,90],autoPanPaddingBottomRight:[16,16]}).setLatLng([dimensions.lat,dimensions.lon]).setContent(choices).openOn(map);
      };
    }
    L.marker([dimensions.lat,dimensions.lon],{keyboard:false,icon:L.divIcon({className:'block-pin',html:button,iconSize:[dimensions.width,dimensions.height],iconAnchor:[dimensions.width/2,dimensions.height/2]})}).addTo(recommendationMarkers);
  }
  syncRecommendationHighlights();
}

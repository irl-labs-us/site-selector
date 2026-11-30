// Search and navigation state is browser-local. Financial drafts retain their existing tab/profile contract.
const areaExplorer = (() => {
  const storageKey = key + '-exploration-v1';
  const defaults = {areas:[],minTraffic:'',minIncome:'',maxRent:'',minArea:'',interestsOnly:false,block:null,mode:'map'};
  let settings = {...defaults}, selection = null, restoring = false, calculator = false;
  let filtersTab = 'filters', mapLayer = null, listingMap = null;
  let matchingGroups = new Set(), searchBlocks = [];
  const neighborhoodNames = ['Park Slope','Windsor Terrace','Carroll Gardens','Sunset Park','Fort Greene',
    'Williamsburg','Greenpoint','Bushwick','Bedford-Stuyvesant','Downtown Brooklyn','Crown Heights','Flatbush',
    'Bay Ridge','Red Hook','Brooklyn Heights','DUMBO','Prospect Heights','Cobble Hill'];
  const neighborhoodCenters = new Map(neighborhoodNames.map(name=>[name,brooklynLocationSearch.resolve(name)[0]]));
  const validNumber = value=>typeof value==='string' && (value==='' || Number.isFinite(Number(value)) && Number(value)>=0);
  function read() {
    try {
      const saved=JSON.parse(localStorage.getItem(storageKey));
      if(saved?.version!==1)return;
      const config=saved.settings;
      if(!config || !Array.isArray(config.areas) || !config.areas.every(name=>neighborhoodCenters.has(name)) ||
        !['minTraffic','minIncome','maxRent','minArea'].every(name=>validNumber(config[name])) ||
        !['map','list'].includes(config.mode) || typeof config.interestsOnly!=='boolean')return;
      settings={...defaults,...config,block:typeof config.block==='string'?config.block:null};
      const a=saved.radius;
      if(a && ['weekday','weekend'].includes(a.day) && Number.isFinite(a.miles) && a.miles>=.1 && a.miles<=5) {
        Object.assign(radiusSearch,{day:a.day,miles:a.miles,weights:normalizedCompositeWeights(a.weights||defaultCompositeWeights),
          cafePreference:a.cafePreference==='more'?'more':'fewer',requireCommercial:!!a.requireCommercial,
          showPlaces:!!a.showPlaces});
        if(a.center && typeof a.center.label==='string' && Array.isArray(a.center.pin) &&
          a.center.pin.length===2 && a.center.pin.every(Number.isFinite))radiusSearch.center=a.center;
      }
    } catch { /* Existing workspace remains usable when browser storage is unavailable. */ }
  }
  function save() {
    const a=radiusSearch;
    try {
      localStorage.setItem(storageKey,JSON.stringify({version:1,settings,radius:{
        center:a.center?.googlePlaceId?null:a.center,miles:a.miles,day:a.day,weights:a.weights,cafePreference:a.cafePreference,
        requireCommercial:a.requireCommercial,showPlaces:a.showPlaces}}));
    } catch { $('status').textContent='Search settings could not be saved. Keep this tab open.'; }
  }
  function distance(a,b) { return Math.hypot((a[0]-b[0])*84500,(a[1]-b[1])*111100); }
  function matchesBlock(block, includeSelection=true) {
    if(settings.areas.length && !settings.areas.some(name=>{
      const center=neighborhoodCenters.get(name);
      return center && distance(center.pin,block.pin)<=radiusSearch.miles*1609.344;
    }))return false;
    if(settings.minTraffic!=='' && ((block.imputed||[]).includes('traffic') ||
      !(Number.isFinite(block.values.traffic)&&block.values.traffic>=Number(settings.minTraffic))))return false;
    if(settings.minIncome!=='' && ((block.imputed||[]).includes('wealth') ||
      !(Number.isFinite(block.values.wealth)&&block.values.wealth>=Number(settings.minIncome))))return false;
    if(settings.interestsOnly && !(s.watchedBlocks||[]).includes(block.id))return false;
    return !includeSelection || !settings.block || settings.block===block.id;
  }
  function filterRanking(result) {
    searchBlocks=result.blocks.filter(block=>matchesBlock(block,false));
    const blocks=searchBlocks.filter(block=>!settings.block||settings.block===block.id),seen=new Set();
    matchingGroups=new Set(blocks.map(block=>block.geoid));
    return {...result,blocks,count:blocks.length,recommendations:blocks.filter(b=>!seen.has(b.geoid)&&seen.add(b.geoid))};
  }
  function inventory() {
    const offers=curatedStorefronts.active().map(record=>({
      id:'shared-'+record.id,name:curatedTitle(record),monthly:record.monthly,sf:record.sf,
      pin:record.pin,group:record.areaId,record,evidence:curatedLabel(record)+' · recheck '+record.recheckOn
    }));
    const privateLeads=all().filter(l=>l.kind==='Storefronts'&&l.id!=='mex');
    const privateIds=new Set(privateLeads.map(l=>l.id));
    const advertised=catalog.filter(l=>l.kind==='Storefronts'&&l.id!=='mex'&&!privateIds.has(l.id));
    return [...offers,...[...privateLeads,...advertised].map(lead=>({
      id:lead.id,name:lead.name,monthly:base(lead),sf:lead.sf,pin:frontagePin(lead).coords||propertyEvidencePin(lead),
      lead,evidence:lead.evidence||'Your lead · availability unconfirmed'
    }))];
  }
  function matchingListings(blocks=radiusSearch.result?.blocks||[]) {
    return inventory().filter(item=>{
      if(settings.maxRent!==''&&item.monthly!=null&&item.monthly>Number(settings.maxRent))return false;
      if(settings.minArea!==''&&!(Number.isFinite(item.sf)&&item.sf>=Number(settings.minArea)))return false;
      return blocks.some(b=>item.record?item.group===b.geoid:item.lead.capture?.corridor===corridorLabel(b) ||
        item.pin && distance(item.pin,b.pin)<=250);
    });
  }
  function listingCard(item) {
    return '<article class="card explorer-listing"><small>'+esc(item.evidence)+'</small><h3>'+
      esc(item.name)+'</h3><p><strong>'+(item.monthly==null?'Rent on request':money(item.monthly)+'/month base')+
      '</strong> · '+(item.sf==null?'Area unknown':num(item.sf)+' sq ft')+'</p><p class="meta">'+
      (item.record?'Matched to the block group. Confirm the specific entrance.':'Within 250 m of a matching stretch, or linked by your capture.')+
      '</p><button class="primary" data-explorer-listing="'+esc(item.id)+'">View listing</button></article>';
  }
  function listingsHTML() {
    const listings=matchingListings(),selectedIds=new Set(listings.map(item=>item.id));
    const selectedBlock=settings.block&&lookupBrooklynBlock(settings.block,journeyOptions());
    const others=settings.block?matchingListings(searchBlocks).filter(item=>!selectedIds.has(item.id)):[];
    return '<section class="explorer-listings" aria-labelledby="listing-leads-title"><h3 id="listing-leads-title" tabindex="-1">'+
      (settings.block?'Listing leads near this block':'Listing leads in your search')+'</h3>'+
      (selectedBlock?'<p class="meta">Selected · '+esc(corridorLabel(selectedBlock))+'</p>':'')+'<p class="meta">'+
      listings.length+' recorded leads · verify current availability. Unknown rents remain visible.</p>'+
      (listings.length?listings.map(listingCard).join(''):
        '<p>No recorded listing leads match '+(settings.block?'this block':'these search criteria')+'. This does not confirm that no spaces are available.</p>')+
      (settings.block?'<section class="other-search-listings"><h3>Other listing leads in your search</h3><p class="meta">'+
        others.length+' leads outside the selected block, using the same area and listing filters.</p>'+
        (others.length?others.map(listingCard).join(''):'<p>No other leads match your current search. Adjust your filters or add a sign you find.</p>')+'</section>':'')+'</section>';
  }
  function showListingLeads(){
    if(view!=='Listing leads')navigate('Listing leads');
    settings.mode='list';document.body.dataset.explorerMode='list';
    const toggle=document.querySelector('button[data-explorer-mode]');if(toggle)toggle.textContent='Show map';
    const list=document.querySelector('.block-list');if(list)list.scrollTop=0;
    window.scrollTo(0,0);saveNavigation(false);
    $('listing-leads-title')?.focus({preventScroll:true});
  }
  function blockButtons(block) {
    const watched=(s.watchedBlocks||[]).includes(block.id),count=matchingListings([block]).length;
    return '<div class="workspace-actions"><button class="primary" data-listings-block="'+esc(block.id)+'">View listing leads ('+count+')</button>'+
      '<button class="secondary-save" data-watch="'+esc(block.id)+'">'+(watched?'Remove from saved blocks':'Save this block')+'</button></div>';
  }
  function resetControls(){
    const limited=['minTraffic','minIncome','maxRent','minArea'].some(name=>settings[name]!=='')||settings.interestsOnly||radiusSearch.requireCommercial;
    const defaultPriorities=Object.keys(defaultCompositeWeights).every(name=>Math.abs(radiusSearch.weights[name]-defaultCompositeWeights[name])<.000001)&&radiusSearch.cafePreference==='fewer';
    return '<details class="search-reset"><summary>Reset</summary><div class="search-reset-menu" aria-label="Search reset options">'+
      '<button type="button" data-reset-search="filters" aria-label="Clear filters" aria-describedby="reset-filters-help" '+(!limited?'disabled':'')+'><strong>Clear filters</strong><small id="reset-filters-help">Remove requirements; keep area and priorities.</small></button>'+
      '<button type="button" data-reset-search="priorities" aria-label="Reset priorities" aria-describedby="reset-priorities-help" '+(defaultPriorities?'disabled':'')+'><strong>Reset priorities</strong><small id="reset-priorities-help">Restore the default weights; keep filters and area.</small></button>'+
      '<button type="button" data-reset-search="area" aria-label="Clear area" aria-describedby="reset-area-help"><strong>Clear area</strong><small id="reset-area-help">Return to all Brooklyn; keep filters and priorities.</small></button>'+
      '<button type="button" class="reset-entire-search" data-reset-search="all" aria-label="Reset search" aria-describedby="reset-all-help"><strong>Reset search</strong><small id="reset-all-help">Brooklyn with default filters and priorities.</small></button></div></details>';
  }
  function resetSearchPart(part){
    if(!['filters','priorities','area','all'].includes(part))return;
    saveNavigation(false);
    if(part==='filters'||part==='all'){
      for(const name of ['minTraffic','minIncome','maxRent','minArea'])settings[name]='';
      settings.interestsOnly=false;radiusSearch.requireCommercial=part==='all';
    }
    if(part==='priorities'||part==='all'){
      radiusSearch.weights={...defaultCompositeWeights};radiusSearch.rememberedWeights={};radiusSearch.cafePreference='fewer';
    }
    if(part==='area'||part==='all'){
      ++radiusSearch.request;resetArea();radiusSearch.center=null;mapSelectedBlockId=null;
      selectedPrivateId=null;selectedCuratedId=null;investigationBlock=null;activeBlockId=null;selection=null;
    }
    if(part==='all')Object.assign(radiusSearch,{miles:.5,day:'weekday',heatmap:'compositeScore',heatOpacity:.6,showPlaces:false,moveCenter:false});
    radiusSearch.limit=5;save();refreshRadius();saveNavigation(true);
    $('status').textContent=part==='all'?'Search reset to defaults. Saved places and shop figures are unchanged.':
      part==='filters'?'Filters cleared. Area and priorities are unchanged.':
      part==='priorities'?'Default priorities restored. Filters and area are unchanged.':'Area cleared to all Brooklyn. Filters and priorities are unchanged.';
    document.querySelector('.search-reset>summary')?.focus({preventScroll:true});
  }
  function summary() {
    const active=Object.entries(radiusSearch.weights).filter(([,v])=>v>0).sort((a,b)=>b[1]-a[1]);
    return '<div class="explorer-summary"><span>'+
      (settings.minTraffic?num(+settings.minTraffic)+'+ pedestrians/hr':'Any traffic')+' · '+
      (settings.minIncome?money(+settings.minIncome)+'+ income':'Any income')+
      (settings.maxRent?' · Base rent ≤ '+money(+settings.maxRent):'')+'</span><details><summary><strong>Composite priorities</strong> · '+
      (active.length?active.slice(0,2).map(([k,v])=>esc(radiusLabels[k])+' '+num(v,0)+'%').join(' · '):'Off · sorted by distance')+
      (active.length>2?' · '+(active.length-2)+' more':'')+'</summary><p>'+
      active.map(([k,v])=>esc(radiusLabels[k])+' '+num(v,0)+'%').join(' · ')+'</p></details></div>'+
      '<div class="explorer-tools"><button data-explorer-mode>'+(settings.mode==='map'?'Show results':'Show map')+'</button>'+
      (settings.block?'<button data-explorer-all>All matching blocks ×</button>':'')+
      '</div>';
  }
  function afterRender() {
    const scout=isScoutView();
    document.body.classList.toggle('explorer-detail',view==='Listing detail');
    document.body.classList.toggle('explorer-home',scout);
    document.body.dataset.explorerMode=settings.mode;
    document.body.classList.toggle('calculator-open',calculator);
    if(view==='Listing detail')renderListingDetail();
    if(!scout){if($('explorer-toolbar'))$('explorer-toolbar').hidden=true;return;}
    $('open-filters').textContent='Filters & priorities';
    const leadsTab=document.querySelector('.scout-tabs [data-show-listing-leads]');
    if(leadsTab)leadsTab.textContent='Listing leads ('+matchingListings(searchBlocks).length+')';
    const interests=document.querySelector('.app-tools [data-explorer-interests]');
    if(interests){interests.textContent='Blocks of interest ('+(s.watchedBlocks||[]).length+')';interests.setAttribute('aria-pressed',String(settings.interestsOnly));}
    if(settings.areas.length)$('choose-area').querySelector('strong').textContent=settings.areas.join(' + ');
    let toolbar=$('explorer-toolbar');
    if(!toolbar){
      toolbar=document.createElement('section');toolbar.id='explorer-toolbar';toolbar.onclick=event=>{handleJourney(event);};
      $('home-panel').after(toolbar);
    }
    toolbar.hidden=false;
    toolbar.innerHTML=summary();
    let filterContext=document.querySelector('.filter-context');
    if(!filterContext){
      filterContext=document.createElement('div');filterContext.className='filter-context';
      $('open-filters').before(filterContext);filterContext.append($('open-filters'));
    }
    let filterActions=filterContext.querySelector('.filter-actions');
    if(!filterActions){filterActions=document.createElement('div');filterActions.className='filter-actions';filterContext.prepend(filterActions);filterActions.append($('open-filters'));}
    filterActions.querySelector('.search-reset')?.remove();
    filterActions.insertAdjacentHTML('beforeend',resetControls());
    filterContext.querySelector('.explorer-summary')?.remove();
    filterContext.append(toolbar.querySelector('.explorer-summary'));
    document.querySelector('.block-list')?.classList.add('explorer-results');
    document.querySelector('.explorer-listings')?.remove();
    if(view==='Listing leads')document.querySelector('.block-list').innerHTML=listingsHTML();
    else if(view==='Discovery')document.querySelector('.block-list')?.insertAdjacentHTML('beforeend',listingsHTML());
    const controls=document.querySelector('.heat-controls');
    if(controls && !document.querySelector('#explorer-map-settings')){
      const details=document.createElement('details');details.id='explorer-map-settings';
      details.innerHTML='<summary>Map display</summary>';
      controls.before(details);details.append(controls);
      const weights=document.querySelector('.map-weight-accordion');if(weights)details.append(weights);
    }
    if(isListingExploreView()){
      const ranked=radiusSearch.result?.recommendations||[];
      if(!ranked.some(block=>block.id===mapSelectedBlockId))mapSelectedBlockId=ranked[0]?.id||null;
      updateCensusOverlay();
      addListingPins();
      refreshMapKey();
    }else{
      if(mapLayer)mapLayer.remove();
      document.querySelector('.listing-preview')?.remove();
    }
  }
  function refreshMapKey(){
    if(!isListingExploreView()||!$('browse-map'))return;
    let key=document.querySelector('.explorer-map-key');
    if(!key){key=document.createElement('div');key.className='explorer-map-key';$('browse-map').append(key);}
    if(view==='Listing leads'){
      const selectedBlock=settings.block&&lookupBrooklynBlock(settings.block,journeyOptions());
      key.innerHTML='<span>'+matchingListings().length+' recorded listing leads · availability unconfirmed</span>'+
        (selectedBlock?'<small>Map pins match '+esc(corridorLabel(selectedBlock))+'. Other search leads appear in the list.</small>':'<small>Map pins match the current search filters.</small>');
      return;
    }
    const selected=radiusSearch.result?.recommendations.find(block=>block.id===mapSelectedBlockId);
    const block=selected||radiusSearch.result?.recommendations[0];
    const visible=radiusSearch.result?displayedRadiusRecommendations(radiusSearch.result):[];
    const config=censusLayers[radiusSearch.heatmap];
    const colors=radiusSearch.heatmap==='compositeScore'?opportunityColors:
      radiusSearch.heatmap.startsWith('incomeTrend')?incomeTrendColors:censusColors;
    const legend=config?(radiusSearch.heatmap==='compositeScore'?'Block fit':esc(config.label))+
      ' · lower <i style="background:linear-gradient(to right,'+colors.join(',')+')"></i> higher':'Ranked block markers';
    key.innerHTML='<span>'+legend+'</span><small>'+
      (block?(selected&&selected!==radiusSearch.result?.recommendations[0]?'Selected · ':'Top fit · ')+esc(corridorLabel(block)):'No matching blocks')+
      (settings.block?'<br>Rent pins show listing leads for this block.':'')+'</small>'+
      (visible.length?'<button data-zoom-ranked>Zoom to '+visible.length+' '+(visible.length===1?'block':'blocks')+'</button>':'');
  }
  function addListingPins() {
    if(!browseMap||!isListingExploreView()){
      if(mapLayer)mapLayer.remove();
      return;
    }
    if(listingMap!==browseMap){
      listingMap=browseMap;
      listingMap.on('zoomend',addListingPins);
      if(!radiusSearch.center&&!settings.block){
        const points=view==='Listing leads'?matchingListings().filter(item=>item.pin).map(item=>[item.pin[1],item.pin[0]]):[];
        listingMap.fitBounds(points.length?points:[[40.57,-74.04],[40.74,-73.86]],{padding:[30,30],maxZoom:15,animate:false});
      }
      if(settings.block){
        const block=lookupBrooklynBlock(settings.block,journeyOptions());
        if(block)listingMap.setView([block.pin[1],block.pin[0]],16,{animate:false});
      }
      $('search-map-area').hidden=true;
    }
    if(mapLayer)mapLayer.remove();
    mapLayer=L.layerGroup().addTo(browseMap);
    if(!settings.block&&view!=='Listing leads')return;
    const groups=[];
    for(const item of matchingListings()){
      if(!item.pin)continue;
      const point=browseMap.latLngToContainerPoint([item.pin[1],item.pin[0]]);
      const group=groups.find(group=>Math.abs(group.point.x-point.x)<105&&Math.abs(group.point.y-point.y)<48);
      if(group)group.items.push(item);else groups.push({point,items:[item]});
    }
    for(const group of groups){
      const item=group.items[0],cluster=group.items.length>1;
      const label=cluster?group.items.length+' listings':item.monthly==null?'Rent ?':new Intl.NumberFormat('en-US',{style:'currency',currency:'USD',maximumFractionDigits:0}).format(item.monthly);
      L.marker([item.pin[1],item.pin[0]],{title:cluster?'Nearby listing leads':item.name,icon:L.divIcon({className:'listing-pin',
        html:'<button aria-label="'+esc(cluster?group.items.length+' nearby listings':item.name)+'">'+esc(label)+'</button>',iconSize:[96,44],iconAnchor:[48,22]})})
        .addTo(mapLayer).on('click',()=>{
          const preview=document.createElement('div');preview.className='listing-preview';preview.innerHTML=group.items.map(listingCard).join('');
          document.querySelector('.listing-preview')?.remove();
          document.querySelector('.browse-map').prepend(preview);
          if(matchMedia('(max-width:650px)').matches)preview.scrollIntoView({block:'nearest'});
          selection=item.id;saveNavigation(false);
        });
    }
  }
  function openListing(id,history=true) {
    selection=id;
    if(history)navigate('Listing detail');
    else {view='Listing detail';render();}
  }
  function renderListingDetail() {
    const item=inventory().find(l=>l.id===selection);
    if(!item){
      $('cards').innerHTML='<section class="listing-detail"><button data-explorer-back>← Back to map and results</button>'+
        '<p>This listing is no longer available in the recorded inventory. Return to exploration to review current leads.</p></section>';return;
    }
    const lead=item.record?{
      id:item.id,curatedId:item.record.id,name:item.name,address:item.record.address,source:item.record.sourceUrl,
      monthly:item.monthly,sf:item.sf,evidence:item.evidence,
      leaseDetails:{unit:item.record.unit,source:item.record.sourceUrl,date:item.record.observedOn,
        availability:curatedLabel(item.record),terms:item.record.terms,cafeUse:item.record.cafeUse}
    }:item.lead;
    const block=item.pin&&nearestBrooklynBlock(item.pin,journeyOptions());
    let source='';
    try{
      const url=new URL(lead.source);
      if(['http:','https:'].includes(url.protocol)&&!url.username&&!url.password)source=url.href;
    }catch{}
    const unit=lead.leaseDetails?.unit||lead.unit||'';
    $('cards').innerHTML='<section class="listing-detail"><button data-explorer-back>← Back to map and results</button>'+
      '<section class="card"><h2 tabindex="-1" id="listing-title">'+esc(item.name)+'</h2><p>'+esc(item.evidence)+'</p><p>'+
      (unit?esc(unit)+' · ':'')+
      (item.monthly==null?'Rent on request':money(item.monthly)+'/month base')+' · '+
      (item.sf==null?'Area unknown':num(item.sf)+' sq ft')+'</p><p>Confirm the unit, current availability, café use and additional charges before a tour.</p>'+
      (source?'<a class="listing-source-action" href="'+esc(source)+'" target="_blank" rel="noreferrer">View listing source</a>':
        '<p class="meta">Use your saved sign or contact to confirm these details.</p>')+'</section>'+
      '<details class="card listing-lease-terms"><summary>Additional lease terms and private edits</summary>'+
      leaseReviewPanel(lead)+'</details><details class="card listing-property"><summary>Contact and property records</summary>'+
      propertyEvidencePanel(lead)+'</details>'+
      (block?'<section class="card"><h3>Block context</h3><p>'+esc(corridorLabel(block))+'</p>'+
        '<button data-listings-block="'+esc(block.id)+'">Explore block and listings</button></section>':'')+
      '<section class="card listing-tools"><h3>Financial and field checks</h3><button data-listing-estimate="'+esc(item.id)+'">Estimate rent for this location</button>'+
      (item.lead?'<button data-assess="'+esc(item.id)+'">Full assessment and field counts</button>':'')+'</section></section>';
    window.googleLocationTools?.addSnapshot($('cards').querySelector('.listing-detail'),item.pin,lead);
  }
  function estimateListing(id) {
    const item=inventory().find(l=>l.id===id);
    if(!item)return;
    const block=item.pin&&nearestBrooklynBlock(item.pin,journeyOptions());
    if(!block){$('status').textContent='Confirm a location pin to compare its traffic.';return;}
    calculator=true;
    navigate('Discovery');
    rentScenario.chooseCandidate(block.id,item.id);
    if(item.sf!=null)$('scenario-form').elements.area.value=item.sf;
    document.body.classList.add('calculator-open');
    $('rent-panel').scrollIntoView({block:'start'});
    rentScenario.recalculate();
  }
  function searchSnapshot() {
    const {center,miles,day,weights,cafePreference,requireCommercial,showPlaces,heatmap,heatOpacity,limit,moveCenter,rememberedWeights}=radiusSearch;
    return JSON.parse(JSON.stringify({center,miles,day,weights,cafePreference,requireCommercial,showPlaces,
      heatmap,heatOpacity,limit,moveCenter,rememberedWeights}));
  }
  function snapshot() {
    return {radius:searchSnapshot(),view,lead:activeLeadId,block:activeBlockId,selection,settings:{...settings},scroll:window.scrollY,
      curated:selectedCuratedId,privateLead:selectedPrivateId,investigation:investigationBlock?.id||null,pairs:[...pairIds]};
  }
  function saveNavigation(push=true) {
    if(restoring)return;
    const entry={...history.state,siteSelector:snapshot()};
    if(push)history.pushState({...entry,siteSelectorParent:true},'');
    else history.replaceState(entry,'');
    save();
  }
  function restoreNavigation(entry) {
    if(!entry)return;
    restoring=true;
    if(entry.settings && ['map','list'].includes(entry.settings.mode))settings={...settings,...entry.settings};
    if(entry.radius){Object.assign(radiusSearch,entry.radius);++radiusSearch.request;disposeBrowseMap();}
    activeLeadId=entry.lead||null;activeBlockId=entry.block||null;selection=entry.selection||null;
    selectedCuratedId=entry.curated||null;selectedPrivateId=entry.privateLead||null;
    pairIds=Array.isArray(entry.pairs)?entry.pairs.filter(id=>typeof id==='string').slice(0,2):[];
    investigationBlock=entry.investigation?lookupBrooklynBlock(entry.investigation,journeyOptions()):null;
    const routes=['Discovery','Listing leads','Locations','Listing detail','Assessment','Shortlist','Block detail','Compare','Storefronts','Field counts'];
    view=routes.includes(entry.view)?entry.view:'Discovery';
    render();restoring=false;save();
    requestAnimationFrame(()=>window.scrollTo(0,entry.scroll||0));
  }
  function refresh() {
    save();refreshRadius();saveNavigation(false);
  }
  function resetArea() {settings.areas=[];settings.block=null;}
  function focusBlock(id){
    if(!lookupBrooklynBlock(id,journeyOptions()))return;
    settings.block=id;settings.mode='list';
    if(view!=='Listing leads')navigate('Listing leads');
    refresh();showListingLeads();
  }
  function augmentFilters() {
    const root=$('filter-fields');
    const extra=document.createElement('section');extra.id='explorer-filter-limits';
    extra.innerHTML='<section class="filter-geography"><h3>Area and time</h3><details class="filter-scope-disclosure"><summary></summary><div id="filter-geography"></div></details></section>'+
      '<fieldset><legend>Block requirements</legend><p class="meta">Minimums exclude blocks with missing evidence.</p>'+
      [['minTraffic','Minimum modeled pedestrians/hour'],['minIncome','Minimum household income ($)']].map(([name,label])=>
        '<label>'+label+'<input type="number" min="0" step="any" data-explorer-filter="'+name+'" value="'+esc(settings[name])+'"></label>').join('')+'</fieldset>'+
      '<fieldset><legend>Listing requirements</legend>'+
      [['maxRent','Maximum monthly base rent ($)'],['minArea','Minimum indoor area (sq ft)']].map(([name,label])=>
        '<label>'+label+'<input type="number" min="0" step="any" data-explorer-filter="'+name+'" value="'+esc(settings[name])+'"></label>').join('')+
      '<p class="meta">Unknown asking rent remains visible. Area rent benchmarks affect ranking separately.</p>'+
      '<button type="button" class="filter-rent-helper" data-filter-calculator>Apply filters and estimate rent</button></fieldset>';
    const scope=extra.querySelector('#filter-geography');
    const radius=$('area-radius'),radiusLabel=root.querySelector('[for="area-radius"]'),ends=radius.nextElementSibling;
    if(radiusLabel)scope.append(radiusLabel);
    scope.append(radius);if(ends?.classList.contains('range-ends'))scope.append(ends);
    scope.append(root.querySelector('[name="day"]').closest('fieldset'));
    const describeScope=()=>{
      extra.querySelector('.filter-scope-disclosure>summary').textContent=num(Number(radius.value),2)+
        ' mile radius · '+(scope.querySelector('[name="day"]:checked').value==='weekday'?'Weekday':'Weekend')+' 8–9 a.m.';
    };
    scope.oninput=describeScope;describeScope();
    const priorities=root.querySelector('.priority-slider')?.closest('fieldset');
    if(priorities){
      priorities.classList.add('explorer-priorities');
      priorities.querySelector('legend').textContent='Composite priorities';
      priorities.querySelector('.meta').textContent='Turn off a factor to exclude it. Enabled weights total 100%; changing one redistributes the rest.';
    }
    root.prepend(extra);
    root.insertAdjacentHTML('afterbegin','<nav class="filter-panel-tabs" aria-label="Filter panel"><button type="button" data-filter-tab="filters">Filters</button><button type="button" data-filter-tab="priorities">Priorities</button></nav>');
    root.dataset.panel=filtersTab;
    root.querySelectorAll('[data-filter-tab]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.filterTab===filtersTab)));
  }
  function bindFilters() {
    const button=$('open-filters'),original=button.onclick;
    const nativeSubmit=$('filter-form').onsubmit,nativeReset=$('reset-filters').onclick;
    button.onclick=()=>{
      original();filtersTab='filters';augmentFilters();
      const form=$('filter-form');
      const footer=form.querySelector('.filter-footer');
      if(!footer.querySelector('.filter-scroll-cue'))footer.insertAdjacentHTML('afterbegin','<small class="filter-scroll-cue"></small>');
      const fields=$('filter-fields');
      const hint=()=>{footer.querySelector('.filter-scroll-cue').textContent=
        fields.scrollHeight-fields.clientHeight-fields.scrollTop>16?'Scroll for more '+(filtersTab==='priorities'?'priority factors':'filters')+' ↓':'';};
      fields.onscroll=hint;
      requestAnimationFrame(hint);
      form.onsubmit=e=>{
        for(const input of form.querySelectorAll('[data-explorer-filter]'))settings[input.dataset.explorerFilter]=input.value;
        settings.block=null;nativeSubmit(e);refresh();
      };
      const reset=$('reset-filters');
      reset.onclick=()=>{nativeReset();augmentFilters();document.querySelectorAll('[data-explorer-filter]').forEach(input=>input.value='');};
    };
    $('choose-area').addEventListener('click',()=>{
      const dialog=$('location-dialog');
      if(!dialog.querySelector('#neighborhood-choices')){
        dialog.insertAdjacentHTML('beforeend','<form id="neighborhood-choices"><h4>Select Multiple Neighborhoods</h4><p class="meta">Each area uses the radius around its named intersection, not administrative neighborhood boundaries.</p>'+
          neighborhoodNames.map(name=>'<label class="places-toggle"><input type="checkbox" value="'+esc(name)+'" '+(settings.areas.includes(name)?'checked':'')+'>'+esc(name)+'</label>').join('')+
          '<button class="primary">Explore selected areas</button><button type="button" data-explorer-brooklyn>All Brooklyn</button></form>');
      }
      for(const input of $('neighborhood-choices').querySelectorAll('input[type=checkbox]'))input.checked=settings.areas.includes(input.value);
      $('neighborhood-choices').onsubmit=e=>{
        e.preventDefault();settings.areas=[...e.target.querySelectorAll('input:checked')].map(input=>input.value);
        radiusSearch.center=null;settings.block=null;$('location-dialog').close();refresh();
      };
    });
  }
  document.addEventListener('keydown',event=>{
    const menu=document.querySelector('.search-reset[open]');
    if(event.key==='Escape'&&menu){menu.open=false;menu.querySelector('summary').focus();event.preventDefault();}
  });
  document.addEventListener('click',event=>{
    const target=event.target.closest('button');
    const tools=document.querySelector('.app-tools');
    if(tools && (!event.target.closest('.app-tools')||target))tools.open=false;
    const resetMenu=document.querySelector('.search-reset');
    if(resetMenu&&(!event.target.closest('.search-reset')||target))resetMenu.open=false;
    if(!target)return;
    if(target.dataset.resetSearch){resetSearchPart(target.dataset.resetSearch);return;}
    if(target.dataset.explorerListing){event.preventDefault();openListing(target.dataset.explorerListing);return;}
    if(target.hasAttribute('data-show-listing-leads')){if(!target.closest('.scout-tabs'))showListingLeads();return;}
    if(target.hasAttribute('data-zoom-ranked')){
      const blocks=displayedRadiusRecommendations(radiusSearch.result);
      if(blocks.length&&browseMap){
        browseMap.fitBounds(blocks.map(block=>[block.pin[1],block.pin[0]]),{padding:[60,60],maxZoom:17,animate:false});
        $('search-map-area').hidden=true;
      }
      return;
    }
    if(target.dataset.listingsBlock){
      focusBlock(target.dataset.listingsBlock);return;
    }
    if(target.dataset.listingEstimate){estimateListing(target.dataset.listingEstimate);return;}
    if(target.hasAttribute('data-explorer-back')){
      if(history.state?.siteSelectorParent)history.back();else navigate('Discovery');return;
    }
    if(target.hasAttribute('data-explorer-mode')){
      settings.mode=settings.mode==='map'?'list':'map';document.body.dataset.explorerMode=settings.mode;
      target.textContent=settings.mode==='map'?'Show results':'Show map';save();browseMap?.invalidateSize();return;
    }
    if(target.hasAttribute('data-explorer-interests')){settings.interestsOnly=!settings.interestsOnly;settings.block=null;refresh();return;}
    if(target.hasAttribute('data-explorer-all')){settings.block=null;refresh();return;}
    if(target.hasAttribute('data-explorer-brooklyn')){
      resetArea();radiusSearch.center=null;$('location-dialog').close();refresh();return;
    }
    if(target.hasAttribute('data-filter-calculator')){
      const form=$('filter-form');if(!form.reportValidity())return;form.requestSubmit();
      calculator=true;document.body.classList.add('calculator-open');$('rent-panel').scrollIntoView({block:'start'});return;
    }
    if(target.hasAttribute('data-explorer-calculator')){
      if(!isScoutView())navigate('Discovery');
      calculator=!calculator;document.body.classList.toggle('calculator-open',calculator);
      if(calculator){$('rent-panel').scrollIntoView({block:'start'});$('scenario-heading').focus();}
      return;
    }
    if(target.dataset.filterTab){
      filtersTab=target.dataset.filterTab;$('filter-fields').dataset.panel=filtersTab;
      document.querySelectorAll('[data-filter-tab]').forEach(b=>b.setAttribute('aria-pressed',String(b===target)));
      $('filter-fields').scrollTop=0;requestAnimationFrame(()=>$('filter-fields').onscroll?.());return;
    }
    if(target.hasAttribute('data-apply-rent-filter')){
      const ceiling=rentScenario.ceiling();
      if(ceiling==null||ceiling<0)return;
      settings.maxRent=String(ceiling);calculator=false;navigate('Discovery');refresh();
    }
  });
  window.addEventListener('popstate',event=>restoreNavigation(event.state?.siteSelector||{view:'Discovery'}));
  function init() {
    read();
    const savedPlaces=document.querySelector('.scout-title [data-route="Shortlist"]');
    if(savedPlaces)document.querySelector('.scout-tabs').append(savedPlaces);
    const tools=document.createElement('details');tools.className='app-tools';
    tools.innerHTML='<summary>Tools</summary><div><button data-new-storefront>Add a listing</button>'+
      '<button data-route="Locations">Investigate a location</button>'+
      '<button data-explorer-calculator>Calculate my rent range</button>'+
      '<button data-explorer-interests>Blocks of interest</button></div>';
    tools.onclick=event=>{handleJourney(event);};
    document.querySelector('header>div').append(tools);
    $('edit').textContent='Assessment targets';tools.querySelector('div').append($('edit'));
    bindFilters();
    const saved=history.state?.siteSelector;
    if(saved)restoreNavigation(saved);else {render();saveNavigation(false);}
  }
  return {init,afterRender,filterRanking,matchesBlock,resetArea,bindFilters,blockButtons,save,
    focusBlock,refreshMapKey,showListingLeads,
    openCalculator:()=>{calculator=true;document.body.classList.add('calculator-open');},
    showGroup:id=>!isScoutView()||matchingGroups.has(id),
    saveNavigation,snapshot,renderListingDetail,refresh,openListing};
})();
window.areaExplorer=areaExplorer;
areaExplorer.init();

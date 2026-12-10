// Search and navigation state is browser-local. Financial drafts retain their existing tab/profile contract.
const areaExplorer = (() => {
  const storageKey = key + '-exploration-v1';
  const defaults = {areas:[],neighborhoods:[],presence:[],band:'top10',bandScopeVersion:2,minTraffic:'',minIncome:'',maxRent:'',minArea:'',maxArea:'',includeUnknownRent:true,includeUnknownArea:true,showResearch:true,showLeads:false,evidence:'any',mapBounds:null,mapView:null,interestsOnly:false,withLead:false,block:null,mode:'map'};
  let settings = {...defaults}, selection = null, restoring = false, calculator = false;
  let filtersTab = 'filters', mapLayer = null, listingMap = null;
  let matchingGroups = new Set(), searchBlocks = [];
  let resetMapPending=false,requestGeneration=0,requestDraft=null;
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
      // Validate optional/new saved fields before changing the live workspace.
      const restoredBounds=config.mapBounds?listingSearch.geometry(config.mapBounds):null;
      listingSearch.filters({...config,maxArea:validNumber(config.maxArea)?config.maxArea:''});
      settings={...defaults,...config,neighborhoods:(config.neighborhoods||[]).filter(id=>neighborhoodBoundaries.features.some(f=>f.id===id)),presence:mapDiscoveryModel.cleanPresence(config.presence),band:config.bandScopeVersion===2&&['all','top10','top20','top50'].includes(config.band)?config.band:'top10',bandScopeVersion:2,block:typeof config.block==='string'?config.block:null};
      settings.maxArea=validNumber(config.maxArea)?config.maxArea:'';
      settings.includeUnknownRent=config.includeUnknownRent!==false;
      settings.includeUnknownArea=config.includeUnknownArea!==false;
      settings.showResearch=config.showResearch!==false;
      settings.showLeads=config.showLeads===true;
      settings.evidence=listingSearch.evidenceValues.includes(config.evidence)?config.evidence:'any';
      settings.mapBounds=restoredBounds;
      if(!validMapView(settings.mapView))settings.mapView=null;
      const a=saved.radius;
      if(a && ['weekday','weekend'].includes(a.day) && Number.isFinite(a.miles) && a.miles>=.1 && a.miles<=5) {
        Object.assign(radiusSearch,{day:a.day,miles:a.miles,...restoredCompositeSettings(a),showPlaces:!!a.showPlaces,
          cafeStatus:cafeModel.chips.some(([k])=>k===a.cafeStatus)?a.cafeStatus:'all'});
        if(a.center && typeof a.center.label==='string' && Array.isArray(a.center.pin) &&
          a.center.pin.length===2 && a.center.pin.every(Number.isFinite))radiusSearch.center=a.center;
      }
      // Write the café-model version back at once, so the reset notice is shown only once.
      if(radiusSearch.cafeResetNotice)save();
    } catch { /* Existing workspace remains usable when browser storage is unavailable. */ }
  }
  function save() {
    const a=radiusSearch;
    try {
      localStorage.setItem(storageKey,JSON.stringify({version:1,settings:{...settings,mapView:a.center?.googlePlaceId?null:settings.mapView},radius:{
        center:a.center?.googlePlaceId?null:a.center,miles:a.miles,day:a.day,weights:a.weights,cafePreference:a.cafePreference,compositeProfileVersion,rememberedWeights:a.rememberedWeights,
        cafeWeights:a.cafeWeights,cafeStatus:a.cafeStatus,
        requireCommercial:a.requireCommercial,showPlaces:a.showPlaces}}));
    } catch { $('status').textContent='Search settings could not be saved. Keep this tab open.'; }
  }
  function distance(a,b) { return Math.hypot((a[0]-b[0])*84500,(a[1]-b[1])*111100); }
  function queryGeometry(config=settings, miles=radiusSearch.miles) {
    if(config.mapBounds)return config.mapBounds;
    if(config.neighborhoods?.length){const points=neighborhoodBoundaries.features.filter(f=>config.neighborhoods.includes(f.id)).flatMap(f=>f.geometry.coordinates.flat(2));return {type:'bounds',west:Math.min(...points.map(p=>p[0])),south:Math.min(...points.map(p=>p[1])),east:Math.max(...points.map(p=>p[0])),north:Math.max(...points.map(p=>p[1]))};}
    const centers=config.areas.length?config.areas.map(name=>neighborhoodCenters.get(name)?.pin).filter(Boolean):
      radiusSearch.center?[radiusSearch.center.pin]:[];
    return centers.length?{type:'radius',centers,miles}:{...listingSearch.brooklyn};
  }
  function listingQuery(config=settings, miles=radiusSearch.miles) {
    return listingSearch.normalize({geometry:queryGeometry(config, miles),filters:{maxRent:config.maxRent,minArea:config.minArea,maxArea:config.maxArea,
      includeUnknownRent:config.includeUnknownRent,includeUnknownArea:config.includeUnknownArea,evidence:config.evidence}});
  }
  function validMapView(value){return value&&Array.isArray(value.pin)&&value.pin.length===2&&value.pin.every(Number.isFinite)&&
    Math.abs(value.pin[0])<=180&&Math.abs(value.pin[1])<=85&&Number.isFinite(value.zoom)&&value.zoom>=0&&value.zoom<=19;}
  function captureViewport(){
    if(resetMapPending||!browseMap||!isListingExploreView()||!browseMap.getContainer().getClientRects().length||!browseMap.getContainer().clientWidth)return;
    const center=browseMap.getCenter();settings.mapView={pin:[center.lng,center.lat],zoom:browseMap.getZoom()};
  }
  function searchMapArea(bounds){
    try{
      const geometry=listingSearch.geometry({type:'bounds',west:bounds.getWest(),south:bounds.getSouth(),east:bounds.getEast(),north:bounds.getNorth()});
      captureViewport();settings.mapBounds=geometry;settings.areas=[];settings.block=null;radiusSearch.center=null;
      refresh();$('search-map-area').hidden=true;
    }catch(error){$('status').textContent=error.message;}
  }
  function matchesBlock(block, includeSelection=true, config=settings, miles=radiusSearch.miles) {
    if(config.neighborhoods?.length && !config.neighborhoods.some(id=>window.mapExperience?.neighborhoodsFor(block).includes(id)))return false;
    if(block.cafe && !mapDiscoveryModel.matchesPresence(block.cafe.status,config.presence||[]))return false;
    if(config.mapBounds&&!listingSearch.contains(config.mapBounds,block.pin))return false;
    if(config.areas.length && !config.areas.some(name=>{
      const center=neighborhoodCenters.get(name);
      return center && distance(center.pin,block.pin)<=miles*1609.344;
    }))return false;
    const weekday=block.cafe?block.cafe.inputs[cafeModel.input.weekdayTrafficContext]:block.values.traffic;
    if(config.minTraffic!=='' && !(Number.isFinite(weekday)&&weekday>=Number(config.minTraffic)))return false;
    if(config.minIncome!=='' && ((block.imputed||[]).includes('wealth') ||
      !(Number.isFinite(block.values.wealth)&&block.values.wealth>=Number(config.minIncome))))return false;
    if(config.interestsOnly && !(block.cafe?savedBlockId(block):(s.watchedBlocks||[]).includes(block.id)))return false;
    return !includeSelection || !config.block || config.block===block.id;
  }
  function leadMatchesBlock(item, block) {
    if(item.record)return item.group===block.geoid;
    return item.lead?.capture?.corridor===corridorLabel(block) || (item.pin && distance(item.pin,block.pin)<=250);
  }
  function candidateListings(config=settings,miles=radiusSearch.miles) {
    return listingSearch.query(inventory({includeStale:config.evidence==='needs-recheck'}),listingQuery(config,miles))
      .filter(item=>(item.origin!=='research'||config.showResearch)&&(!config.neighborhoods?.length||(item.pin&&window.mapExperience?.matchesNeighborhood(item.pin,config.neighborhoods))));
  }
  function eligibleBlocks(result,config,miles,candidates) {
    const matches=result.blocks.filter(block=>matchesBlock(block,false,config,miles) &&
      (!config.withLead||candidates.some(item=>leadMatchesBlock(item,block))) &&
      (config.maxRent==='' || config.includeUnknownRent || candidates.some(item=>Number.isFinite(item.monthly)&&leadMatchesBlock(item,block))));
    const fraction={top10:.1,top20:.2,top50:.5}[config.band];
    // An explicit block inspection must remain reachable outside the shortlist.
    return fraction&&!config.block?matches.slice(0,Math.ceil(matches.length*fraction)):matches;
  }
  function filterRanking(result) {
    let leads=[];
    if(settings.withLead||(settings.maxRent!==''&&!settings.includeUnknownRent)){
      try{leads=candidateListings();}catch{/* Outside Brooklyn there are no eligible local leads. */}
    }
    searchBlocks=eligibleBlocks(result,settings,radiusSearch.miles,leads);
    const blocks=searchBlocks.filter(block=>!settings.block||settings.block===block.id),seen=new Set();
    matchingGroups=new Set(blocks.map(block=>block.geoid));
    // Café-model block faces are each their own recommendation; MIT stretches share one per block group.
    const key=b=>b.cafe?b.id:b.geoid;
    return {...result,blocks,count:blocks.length,recommendations:blocks.filter(b=>!seen.has(key(b))&&seen.add(key(b)))};
  }
  function inventory({includeStale=false}={}) {
    const source=includeStale?curatedStorefronts.reviewed():curatedStorefronts.active();
    const offers=source.map(record=>({
      id:'shared-'+record.id,name:curatedTitle(record),monthly:record.monthly,sf:record.sf,
      pin:record.pin,group:record.areaId,record,origin:'shared',
      evidenceStatus:record.freshness==='needs-recheck'?'needs-recheck':record.evidenceType,
      evidence:(record.freshness==='needs-recheck'?'Needs recheck · ':'')+curatedLabel(record)+
        ' · checked '+record.checkedOn+' · recheck '+record.recheckOn
    }));
    const privateLeads=(s.leads||[]).filter(l=>l.kind==='Storefronts'&&l.id!=='mex');
    const privateIds=new Set(privateLeads.map(l=>l.id));
    const examples=catalog.filter(l=>l.kind==='Storefronts'&&l.id!=='mex'&&!privateIds.has(l.id));
    return [...offers,...(window.localResearch?.queueItems()||[]),...[...privateLeads,...examples].map(lead=>({
      id:lead.id,name:lead.name,monthly:base(lead),sf:lead.sf,pin:frontagePin(lead).coords||propertyEvidencePin(lead),
      lead,origin:privateIds.has(lead.id)?'private':'example',evidenceStatus:privateIds.has(lead.id)?'private':'example',
      evidence:privateIds.has(lead.id)?'Your lead · availability unconfirmed':
        'Prototype research example · current availability unverified'
    }))];
  }
  function configuredNeighborhoods(){return !!settings.neighborhoods?.length}
  function matchingListings(blocks=radiusSearch.result?.blocks||[],{blockScope=false}={}) {
    const constrained=blockScope||settings.block||settings.minTraffic!==''||settings.minIncome!==''||settings.interestsOnly||settings.withLead;
    let candidates;
    try{candidates=candidateListings();}catch{return [];}
    if(configuredNeighborhoods())candidates=candidates.filter(item=>item.pin&&window.mapExperience?.matchesNeighborhood(item.pin));
    const items=constrained?candidates.filter(item=>blocks.some(block=>leadMatchesBlock(item,block))):candidates;
    // Preference weights affect order; they do not remove units which meet the factual requirements.
    const ranked=radiusSearch.result?.blocks||[];
    const score=item=>{
      const block=ranked.find(b=>item.group?b.geoid===item.group:item.pin&&distance(item.pin,b.pin)<=250);
      return Number.isFinite(block?.score)?block.score:-Infinity;
    };
    return items.sort((a,b)=>score(b)-score(a)||a.id.localeCompare(b.id));
  }
  function coverageHTML() {
    // A group ID indexes a partial street search; it is never a claim about an entire viewport.
    const groups=new Set((radiusSearch.result?.blocks||[]).map(b=>b.geoid));
    const records=listingSearch.coverage.filter(row=>groups.has(row.areaId));
    return '<details class="listing-coverage"><summary>Search coverage · incomplete</summary><p>'+
      (records.length?records.length+' partial street-search records overlap matching block groups.':'No desk-search coverage recorded for matching blocks here.')+
      ' These are research records, not available-unit counts. Map boundaries may include streets we have not checked.</p>'+
      (records.length?'<ul>'+records.map(row=>'<li>'+esc(row.street)+' · '+row.checkedOn+' · '+(row.pass==='main'?'desk search':'secondary screen')+'</li>').join('')+'</ul>':'')+
      '<p>Desk research covered representative stretches in 20 recommended areas on November 29, 2026. Source failures, ambiguous units and missing display permission can leave zero shared offers. Research does not establish exhaustive market coverage.</p></details>';
  }
  function researchHTML(){
    return '<section class="listing-research"><button class="primary" data-research-prepare>Find more listings here</button>'+
      '<p class="meta">Ask for research in this area. Download a request for Angela, or send it from your personal profile when the pilot queue is available.</p>'+
      '<button data-research-history>Track sent requests</button></section>';
  }
  function saveButton(id,name){
    const saved=s.saved.includes(id);
    return '<button type="button" class="save-place" data-save-listing="'+esc(id)+'" data-save-name="'+esc(name)+'" aria-pressed="'+saved+'" aria-label="'+esc((saved?'Remove ':'Save ')+name+(saved?' from saved places':' to saved places'))+'">'+(saved?'★ Saved':'☆ Save')+'</button>';
  }
  function toggleSaved(id,name='this place'){
    if(typeof id!=='string'||(!id&&!s.saved.includes(id)))return;
    const saved=s.saved.includes(id)?s.saved.filter(value=>value!==id):[...s.saved,id];
    const next={...s,saved};
    try{window.storeRentDraft?.();localStorage.setItem(key,JSON.stringify(deviceWorkspace(next)));}
    catch{const action=s.saved.includes(id)?'remove':'save';$('status').innerHTML='Could not '+action+' '+esc(name)+'. Your previous saved places are unchanged. <button data-save-listing="'+esc(id)+'" data-save-name="'+esc(name)+'">Retry</button>';return;}
    s=next;
    $('status').textContent=saved.includes(id)?'Place saved. Find it under Saved places.':'Place removed from Saved places.';
    if(view==='Shortlist'){render();return;}
    document.querySelectorAll('[data-save-listing]').forEach(button=>{
      const active=s.saved.includes(button.dataset.saveListing);
      button.textContent=active?'★ Saved':'☆ Save';button.setAttribute('aria-pressed',String(active));
      button.setAttribute('aria-label',(active?'Remove ':'Save ')+button.dataset.saveName+(active?' from saved places':' to saved places'));
    });
    document.querySelectorAll('[data-save]').forEach(button=>{
      const active=s.saved.includes(button.dataset.save);
      button.textContent=active?'Remove from shortlist':'Save to shortlist';button.setAttribute('aria-pressed',String(active));
    });
  }
  function unplacedResearch(){
    if(!settings.showResearch || !settings.includeUnknownRent || !settings.includeUnknownArea || !['any','research'].includes(settings.evidence))return [];
    return inventory().filter(item=>item.origin==='research'&&!item.pin);
  }
  function renderSavedExtras(){
    const already=new Set(all().filter(lead=>s.saved.includes(lead.id)).map(lead=>lead.id));
    const items=inventory({includeStale:true});
    const extra=s.saved.filter(id=>!already.has(id)).map(id=>{
      const item=items.find(item=>item.id===id);if(item)return listingCard(item);
      const legacy=[...catalog,...s.leads,...scoutBlocks].find(lead=>lead.id===id);
      return '<article class="card"><h3>'+esc(legacy?.name||'Saved place currently unavailable')+'</h3><p>'+
        (id.startsWith('research-')?'The research inventory is not loaded or this lead has been removed.':'This item is not in the current inventory. Its bookmark remains saved.')+
        '</p>'+saveButton(id,legacy?.name||'unavailable place')+'</article>';
    }).join('');
    if(extra){
      $('cards').querySelector('.empty')?.remove();
      $('cards').insertAdjacentHTML('beforeend','<section class="saved-listing-places"><h3>Saved listings and research leads</h3>'+extra+'</section>');
    }
  }
  function listingCard(item) {
    return '<article class="card explorer-listing" data-listing-id="'+esc(item.id)+'">'+(item.origin==='research'?'<span class="research-queue-tag">Lead to research</span>':'')+'<small>'+esc(item.evidence)+'</small><h3>'+
      esc(item.name)+'</h3><p><strong>'+(item.monthly==null?'Rent unknown':money(item.monthly)+'/month base')+
      '</strong> · '+(item.sf==null?'Area unknown':num(item.sf)+' sq ft')+'</p><p class="meta">'+
      (item.origin==='research'?(item.pin?'Approximate parcel point; entrance unverified.':'Location not mapped. Confirm this address before comparing blocks.'):item.record?(item.record.precision==='entrance'?'Entrance pin recorded.':'Approximate address pin. Confirm the specific entrance.'):'Confirm the unit and pin before a visit.')+
      '</p><div class="actions"><button class="primary" data-explorer-listing="'+esc(item.id)+'">View listing</button>'+saveButton(item.id,item.name)+'</div></article>';
  }
  function listingsHTML({heading=true}={}) {
    const unplaced=unplacedResearch();
    const listings=matchingListings(),selectedIds=new Set(listings.map(item=>item.id));
    const selectedBlock=settings.block&&lookupBrooklynBlock(settings.block,journeyOptions());
    const others=settings.block?matchingListings(searchBlocks,{blockScope:true}).filter(item=>!selectedIds.has(item.id)):[];
    return '<section class="explorer-listings" '+(heading?'aria-labelledby="listing-leads-title"':'aria-label="Listing leads"')+'>'+(heading?'<h3 id="listing-leads-title" tabindex="-1">'+
      (settings.block?'Listing leads near this block':'Listing leads in your search')+'</h3>':'')+
      '<label class="research-queue-filter"><input type="checkbox" data-show-research'+(settings.showResearch?' checked':'')+'> Show leads to research</label>'+
      '<p class="queue-counts"><strong>'+listings.length+' matching'+(unplaced.length?' · '+unplaced.length+' need location matching':'')+'</strong></p>'+
      (selectedBlock?'<p class="meta">Selected · '+esc(corridorLabel(selectedBlock))+'</p>':'')+'<details class="queue-source-summary"><summary>Sources and filters</summary><p class="meta">'+
      listings.length+' matching leads · '+listings.filter(item=>item.origin==='shared').length+' shared offers · '+
      listings.filter(item=>item.origin==='private').length+' personal leads · '+listings.filter(item=>item.origin==='example').length+' research examples · '+listings.filter(item=>item.origin==='research').length+' leads to research. '+
      (settings.includeUnknownRent?'Unknown rents included.':'Unknown rents excluded.')+(unplaced.length?' '+unplaced.length+' additional research leads need a location match.':'')+'</p></details>'+
      (listings.length?listings.map(listingCard).join(''):
        '<p>No recorded listing leads match '+(settings.block?'this block':'these search criteria')+'. This does not confirm that no spaces are available.</p>')+
      (unplaced.length?'<section class="unplaced-research-queue"><h3>Location not mapped</h3><p>These research leads have no reliable pin and are not included in area-matched counts. Confirm the address before comparing blocks.</p>'+unplaced.map(listingCard).join('')+'</section>':'')+
      coverageHTML()+researchHTML()+
      (settings.block?'<section class="other-search-listings"><h3>Other listing leads in your search</h3><p class="meta">'+
        others.length+' leads outside the selected block, using the same area and listing filters.</p>'+
        (others.length?others.map(listingCard).join(''):'<p>No other leads match your current search. Adjust your filters or add a sign you find.</p>')+'</section>':'')+'</section>';
  }
  function showListingLeads(){
    settings.showLeads=true;settings.mode='map';
    if(view!=='Discovery')navigate('Discovery');
    refresh();
  }
  function setLeadLayer(on){
    settings.showLeads=!!on;
    if(!on)document.querySelector('.listing-preview')?.remove();
    saveNavigation(false);addListingPins();window.mapExperience?.afterRender();
  }
  function blockButtons(block) {
    const watched=(s.watchedBlocks||[]).includes(block.id),count=matchingListings([block],{blockScope:true}).length;
    const action=count?'<button class="primary" data-listings-block="'+esc(block.id)+'">View listing leads ('+count+')</button>':
      '<p>No matching storefront leads recorded here. Check for lease signs when you walk this stretch.</p>'+
      '<button class="primary" data-capture-on-block="'+esc(block.id)+'">Add a storefront here</button> <button data-other-leads>Explore other leads</button> <button data-listings-block="'+esc(block.id)+'">View block results</button>';
    return '<div class="workspace-actions">'+action+'<button class="secondary-save" aria-pressed="'+watched+'" data-watch="'+esc(block.id)+'">'+
      (watched?'Remove from saved blocks':'Save this block')+'</button></div>'+(window.visitPlanner?.blockStep(block)||'');
  }
  function resetControls(){
    const limited=['minTraffic','minIncome','maxRent','minArea','maxArea'].some(name=>settings[name]!=='')||
      !settings.includeUnknownRent||!settings.includeUnknownArea||settings.evidence!=='any'||settings.interestsOnly||settings.withLead||radiusSearch.requireCommercial;
    const defaultPriorities=!cafeModel.adjusted(radiusSearch.cafeWeights);
    return '<details class="search-reset"><summary>Reset</summary><div class="search-reset-menu" aria-label="Search reset options">'+
      '<button type="button" class="reset-entire-search" data-reset-search="all" aria-label="Reset all" aria-describedby="reset-all-help"><strong>Reset all</strong><small id="reset-all-help">Brooklyn with default filters and priorities.</small></button>'+
      '<button type="button" data-reset-search="filters" aria-label="Clear filters" aria-describedby="reset-filters-help" '+(!limited?'disabled':'')+'><strong>Clear filters</strong><small id="reset-filters-help">Remove requirements; keep area and priorities.</small></button>'+
      '<button type="button" data-reset-search="priorities" aria-label="Reset priorities" aria-describedby="reset-priorities-help" '+(defaultPriorities?'disabled':'')+'><strong>Reset priorities</strong><small id="reset-priorities-help">Restore the café model\u2019s order; keep filters and area.</small></button>'+
      '<button type="button" data-reset-search="area" aria-label="Clear area" aria-describedby="reset-area-help"><strong>Clear area</strong><small id="reset-area-help">Return to all Brooklyn; keep filters and priorities.</small></button></div></details>';
  }
  function resetSearchPart(part){
    if(!['filters','priorities','area','all'].includes(part))return;
    saveNavigation(false);
    if(part==='filters'||part==='all'){
      for(const name of ['minTraffic','minIncome','maxRent','minArea','maxArea'])settings[name]='';
      settings.presence=[];settings.band='top10';settings.bandScopeVersion=2;settings.includeUnknownRent=true;settings.includeUnknownArea=true;settings.evidence='any';settings.showResearch=true;
      settings.withLead=false;settings.interestsOnly=false;radiusSearch.requireCommercial=false;
    }
    if(part==='priorities'||part==='all'){
      radiusSearch.weights={...defaultCompositeWeights};radiusSearch.rememberedWeights={};radiusSearch.cafePreference='more';radiusSearch.compositeUpdated=false;
      radiusSearch.cafeWeights=cafeModel.defaults();
    }
    if(part==='area'||part==='all'){
      ++radiusSearch.request;resetArea();radiusSearch.center=null;mapSelectedBlockId=null;
      selectedPrivateId=null;selectedCuratedId=null;investigationBlock=null;activeBlockId=null;selection=null;
    }
    if(part==='all')settings.showLeads=false;
    if(part==='all')Object.assign(radiusSearch,{miles:.5,day:'weekday',heatmap:'off',heatOpacity:.6,showPlaces:false,moveCenter:false,cafeStatus:'all'});
    radiusSearch.limit=5;save();refreshRadius();saveNavigation(true);
    $('status').textContent=part==='all'?'Search reset to defaults. Saved places and shop figures are unchanged.':
      part==='filters'?'Filters cleared. Area and priorities are unchanged.':
      part==='priorities'?'The café model\u2019s order is restored. Filters and area are unchanged.':'Area cleared to all Brooklyn. Filters and priorities are unchanged.';
    document.querySelector('.search-reset>summary')?.focus({preventScroll:true});
  }
  function summary() {
    const moved=cafeModel.groups.filter(g=>radiusSearch.cafeWeights[g]!==1);
    return '<div class="explorer-summary"><span>'+
      (settings.minTraffic?num(+settings.minTraffic)+'+ pedestrians/hr':'Any traffic')+' · '+
      (settings.minIncome?money(+settings.minIncome)+'+ income':'Any income')+
      (settings.maxRent?' · Base rent ≤ '+money(+settings.maxRent):'')+'</span><details><summary><strong>'+(moved.length?'Adjusted ranking':'Café model ranking')+'</strong> · '+
      (moved.length?moved.slice(0,2).map(g=>esc(cafeModel.groupLabels[g])+' '+num(radiusSearch.cafeWeights[g],2)+'×').join(' · ')+(moved.length>2?' · '+(moved.length-2)+' more':''):'looks like a café street')+
      '</summary><p>'+(moved.length?esc(cafeModel.adjustedSummary(radiusSearch.cafeWeights)):'Blocks are ordered by resemblance to blocks with an independent café. This is not a forecast of how a new café would do.')+'</p></details></div>'+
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
    if(view==='Shortlist'){renderSavedExtras();window.visitPlanner?.decorateSaved();}
    if(!scout){if($('explorer-toolbar'))$('explorer-toolbar').hidden=true;window.localResearch?.render();window.mapExperience?.afterRender();return;}
    $('open-filters').textContent='Filters & priorities';
    const leadsTab=document.querySelector('.scout-tabs [data-show-listing-leads]');
    if(leadsTab)leadsTab.textContent='Listing leads ('+(matchingListings().length+unplacedResearch().length)+')';
    if(settings.mapBounds)$('choose-area').querySelector('strong').textContent='Selected map area';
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
      if(validMapView(settings.mapView)&&browseMap)browseMap.setView([settings.mapView.pin[1],settings.mapView.pin[0]],settings.mapView.zoom,{animate:false});
      addListingPins();
      resetMapPending=false;
      refreshMapKey();
    }else{
      if(mapLayer)mapLayer.remove();
      document.querySelector('.listing-preview')?.remove();
      window.mapExperience?.afterRender();
    }
  }
  function refreshMapKey(){
    if(window.mapExperience){window.mapExperience.afterRender();return;}
    window.localResearch?.render();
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
    const colors=radiusSearch.heatmap.startsWith('incomeTrend')?incomeTrendColors:censusColors;
    const legend=config&&radiusSearch.heatmap!=='compositeScore'?esc(config.label)+
      ' · lower <i style="background:linear-gradient(to right,'+colors.join(',')+')"></i> higher':'Café model · lines show the top 10% and top 20%';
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
      if(!radiusSearch.center&&!settings.block&&!validMapView(settings.mapView)){
        const points=view==='Listing leads'?matchingListings().filter(item=>item.pin).map(item=>[item.pin[1],item.pin[0]]):[];
        listingMap.fitBounds(points.length?points:[[40.57,-74.04],[40.74,-73.86]],{padding:[30,30],maxZoom:15,animate:false});
      }
      if(settings.block&&!validMapView(settings.mapView)){
        const block=lookupBrooklynBlock(settings.block,journeyOptions());
        if(block)listingMap.setView([block.pin[1],block.pin[0]],16,{animate:false});
      }
      $('search-map-area').hidden=true;
    }
    if(mapLayer)mapLayer.remove();
    mapLayer=L.layerGroup().addTo(browseMap);
    if(!settings.showLeads)return;
    const groups=[];
    for(const item of matchingListings()){
      if(!item.pin)continue;
      const point=browseMap.latLngToContainerPoint([item.pin[1],item.pin[0]]);
      const group=groups.find(group=>Math.abs(group.point.x-point.x)<105&&Math.abs(group.point.y-point.y)<48);
      if(group)group.items.push(item);else groups.push({point,items:[item]});
    }
    for(const group of groups){
      const item=group.items[0],cluster=group.items.length>1;
      const label=cluster?group.items.length+' leads':item.origin==='research'?'Research':item.monthly==null?'Rent ?':new Intl.NumberFormat('en-US',{style:'currency',currency:'USD',maximumFractionDigits:0}).format(item.monthly);
      L.marker([item.pin[1],item.pin[0]],{title:cluster?'Nearby listing leads':item.name,icon:L.divIcon({className:'listing-pin',
        html:'<button aria-label="'+esc(cluster?group.items.length+' nearby listings':item.name)+'">'+esc(label)+'</button>',iconSize:[96,44],iconAnchor:[48,22]})})
        .addTo(mapLayer).on('click',()=>{
          const preview=document.createElement('div');preview.className='listing-preview';preview.innerHTML='<button type="button" data-close-listing-preview aria-label="Close listing preview">×</button>'+group.items.map(listingCard).join('');
          window.mapExperience?.dismiss();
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
    const item=inventory({includeStale:true}).find(l=>l.id===selection);
    if(!item){
      $('cards').innerHTML='<section class="listing-detail"><button data-explorer-back>← Back to map</button>'+
        '<p>This listing is no longer available in the recorded inventory. Return to exploration to review current leads.</p></section>';return;
    }
    const lead=item.record?{
      id:item.id,curatedId:item.record.id,name:item.name,address:item.record.address,source:item.record.sourceUrl,
      monthly:item.monthly,sf:item.sf,evidence:item.evidence,inventoryEvidence:item.record,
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
    $('cards').innerHTML='<section class="listing-detail"><button data-explorer-back>← Back to map</button>'+
      '<section class="card"><h2 tabindex="-1" id="listing-title">'+esc(item.name)+'</h2>'+saveButton(item.id,item.name)+(item.origin==='research'?'<p class="research-queue-tag">Lead to research</p>':'')+'<p>'+esc(item.evidence)+'</p><p>'+
      (unit?esc(unit)+' · ':'')+
      (item.monthly==null?'Rent unknown':money(item.monthly)+'/month base')+' · '+
      (item.sf==null?'Area unknown':num(item.sf)+' sq ft')+'</p><p>Confirm the unit, current availability, café use and additional charges before a tour.</p>'+
      (source?'<a class="listing-source-action" href="'+esc(source)+'" target="_blank" rel="noreferrer">View listing source</a>':
        '<p class="meta">Use your saved sign or contact to confirm these details.</p>')+'</section>'+
      (window.visitPlanner?.detail(item,inventory({includeStale:true}))||'')+
      (item.record?curatedEvidenceDetails(item.record):'')+
      (item.research?window.localResearch.details(item.research):'')+
      '<div class="listing-detail-snapshot"></div>'+
      '<details class="card listing-lease-terms"><summary>Additional lease terms and private edits</summary>'+
      leaseReviewPanel(lead)+'</details><details class="card listing-property"><summary>Contact and property records</summary>'+
      propertyEvidencePanel(lead)+'</details>'+
      (block?'<section class="card"><h3>Block context</h3><p>'+esc(corridorLabel(block))+'</p>'+
        '<button data-listings-block="'+esc(block.id)+'">Explore block and listings</button></section>':'')+
      (item.origin==='research'?'<section class="card"><h3>Next research step</h3><p>Confirm availability, asking rent, usable area and the entrance before a financial comparison.</p></section>':
        '<section class="card listing-tools"><h3>Financial and field checks</h3><button data-listing-estimate="'+esc(item.id)+'">Estimate rent for this location</button>'+
        (item.lead?'<button data-assess="'+esc(item.id)+'">Full assessment and field counts</button>':'')+'</section>')+'</section>';
    window.googleLocationTools?.addSnapshot($('cards').querySelector('.listing-detail-snapshot'),item.pin,lead,{autoLoad:true});
  }
  function estimateListing(id) {
    const item=inventory({includeStale:true}).find(l=>l.id===id);
    if(!item)return;
    const block=item.pin&&nearestBrooklynBlock(item.pin,journeyOptions());
    if(!block){$('status').textContent='Confirm a location pin to compare its traffic.';return;}
    navigate('Discovery');
    calculator=true;
    rentScenario.chooseCandidate(block.id,item.id);
    if(item.sf!=null)$('scenario-form').elements.area.value=item.sf;
    document.body.classList.add('calculator-open');
    $('rent-panel').scrollIntoView({block:'start'});
    rentScenario.recalculate();
  }
  function searchSnapshot() {
    const {center,miles,day,weights,cafePreference,requireCommercial,showPlaces,heatmap,heatOpacity,limit,moveCenter,rememberedWeights,cafeWeights,cafeStatus}=radiusSearch;
    return JSON.parse(JSON.stringify({center,miles,day,weights,cafePreference,requireCommercial,showPlaces,compositeProfileVersion,cafeWeights,cafeStatus,
      heatmap,heatOpacity,limit,moveCenter,rememberedWeights}));
  }
  function snapshot() {
    return {radius:searchSnapshot(),selectedMapBlock:mapSelectedBlockId,view,lead:activeLeadId,block:activeBlockId,selection,settings:{...settings},scroll:window.scrollY,workspaceScroll:view==='Shortlist'?(document.querySelector('main>.grid')?.scrollTop||0):0,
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
    if(entry.settings && ['map','list'].includes(entry.settings.mode))settings={...settings,...entry.settings,band:entry.settings.bandScopeVersion===2&&['all','top10','top20','top50'].includes(entry.settings.band)?entry.settings.band:'top10',bandScopeVersion:2};
    if(entry.radius){Object.assign(radiusSearch,entry.radius,restoredCompositeSettings(entry.radius),{cafeResetNotice:radiusSearch.cafeResetNotice,
      heatmap:entry.radius.heatmap==='compositeScore'?'off':entry.radius.heatmap,
      cafeStatus:cafeModel.chips.some(([k])=>k===entry.radius.cafeStatus)?entry.radius.cafeStatus:'all'});++radiusSearch.request;disposeBrowseMap();}
    mapSelectedBlockId=entry.selectedMapBlock||null;
    activeLeadId=entry.lead||null;activeBlockId=entry.block||null;selection=entry.selection||null;
    selectedCuratedId=entry.curated||null;selectedPrivateId=entry.privateLead||null;
    pairIds=Array.isArray(entry.pairs)?entry.pairs.filter(id=>typeof id==='string').slice(0,2):[];
    investigationBlock=entry.investigation?lookupBrooklynBlock(entry.investigation,journeyOptions()):null;
    const routes=['Discovery','Listing leads','Locations','Listing detail','Assessment','Shortlist','Block detail','Compare','Storefronts','Field counts'];
    view=entry.view==='Listing leads'?'Discovery':routes.includes(entry.view)?entry.view:'Discovery';
    if(entry.view==='Listing leads'){settings.showLeads=true;settings.mode='map';}
    if(['Discovery','Shortlist'].includes(view)){calculator=false;document.body.classList.remove('calculator-open');}
    render();restoring=false;save();
    requestAnimationFrame(()=>{
      const workspace=['Discovery','Shortlist'].includes(view);
      window.scrollTo(0,workspace?0:entry.scroll||0);
      if(view==='Shortlist'){const content=document.querySelector('main>.grid');if(content)content.scrollTop=Number.isFinite(entry.workspaceScroll)&&entry.workspaceScroll>0?entry.workspaceScroll:0;}
    });
  }
  function refresh() {
    save();refreshRadius();saveNavigation(false);
  }
  function resetArea() {settings.neighborhoods=[];settings.areas=[];settings.block=null;settings.mapBounds=null;settings.mapView=null;resetMapPending=true;}
  function focusBlock(id){
    // SS-BK-17: Blocks results are café-model block faces; an MIT stretch ID maps to its café block.
    id=cafeModel.fromMit(id)||id;
    if(!lookupBrooklynBlock(id,journeyOptions()))return;
    // A café-status chip must not hide the block being focused.
    if(cafeModel.isId(id))radiusSearch.cafeStatus='all';
    settings.block=id;settings.showLeads=true;settings.mode='map';settings.mapView=null;resetMapPending=true;
    if(view!=='Discovery')navigate('Discovery');
    refresh();
  }
  function augmentFilters() {
    const root=$('filter-fields');
    const extra=document.createElement('section');extra.id='explorer-filter-limits';
    extra.innerHTML='<section class="filter-geography"><h3>Area and time</h3><details class="filter-scope-disclosure"><summary></summary><div id="filter-geography"></div></details></section>'+
      '<fieldset><legend>Block requirements</legend><p class="meta">Minimums exclude blocks with missing evidence.</p>'+
      '<label class="places-toggle"><input id="filter-saved-blocks" type="checkbox" '+(settings.interestsOnly?'checked':'')+'> Saved blocks only</label>'+
      '<label class="places-toggle"><input id="filter-with-lead" type="checkbox" '+(settings.withLead?'checked':'')+'> Blocks with a storefront lead</label>'+
      [['minTraffic','Minimum modeled pedestrians/hour'],['minIncome','Minimum household income ($)']].map(([name,label])=>
        '<label>'+label+'<input type="number" min="0" step="any" data-explorer-filter="'+name+'" value="'+esc(settings[name])+'"></label>').join('')+'</fieldset>'+
      '<fieldset><legend>Listing requirements</legend>'+
      [['maxRent','Maximum monthly base rent ($)'],['minArea','Minimum indoor area (sq ft)'],['maxArea','Maximum indoor area (sq ft)']].map(([name,label])=>
        '<label>'+label+'<input type="number" min="0" step="any" data-explorer-filter="'+name+'" value="'+esc(settings[name])+'"></label>').join('')+
      '<label class="places-toggle"><input type="checkbox" data-listing-unknown="rent" '+(settings.includeUnknownRent?'checked':'')+'> Include undisclosed rent</label>'+
      '<label class="places-toggle"><input type="checkbox" data-listing-unknown="area" '+(settings.includeUnknownArea?'checked':'')+'> Include unknown floor area</label>'+
      '<label>Evidence status<select id="listing-evidence">'+radiusOptions([['any','All current evidence and personal/example leads'],['advertised','Advertised for lease'],['sign','Sign observed'],['firsthand','First-hand report'],['confirmed','Availability confirmed'],['needs-recheck','Needs recheck'],['private','My personal leads'],['example','Prototype research examples'],['research','Leads to research']],settings.evidence)+'</select></label>'+
      '<p class="meta">Unknown terms do not establish affordability or fit. Area rent benchmarks are context only and do not affect the composite score.</p><p id="listing-filter-error" role="alert"></p>'+
      '<button type="button" class="filter-rent-helper" data-filter-calculator>Apply filters and estimate rent</button></fieldset>';
    const scope=extra.querySelector('#filter-geography');
    const radius=$('area-radius'),radiusLabel=root.querySelector('[for="area-radius"]'),ends=radius.nextElementSibling;
    if(radiusLabel)scope.append(radiusLabel);
    scope.append(radius);if(ends?.classList.contains('range-ends'))scope.append(ends);
    scope.append(root.querySelector('[name="day"]').closest('fieldset'));
    const describeScope=()=>{
      extra.querySelector('.filter-scope-disclosure>summary').textContent=num(Number(radius.value),2)+
        (settings.mapBounds?' mile radius (inactive while using map area) · ':' mile radius · ')+(scope.querySelector('[name="day"]:checked').value==='weekday'?'Weekday':'Weekend')+' 8–9 a.m.';
    };
    scope.oninput=describeScope;describeScope();
    // SS-BK-17: the café-model sliders are the Priorities panel; their legend and note are already final.
    root.querySelector('.cafe-sliders')?.classList.add('explorer-priorities');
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
      function readDraft(){
        const proposed={...settings};
        for(const input of form.querySelectorAll('[data-explorer-filter]'))proposed[input.dataset.explorerFilter]=input.value;
        proposed.includeUnknownRent=!!form.querySelector('[data-listing-unknown="rent"]').checked;
        proposed.includeUnknownArea=!!form.querySelector('[data-listing-unknown="area"]').checked;
        proposed.evidence=$('listing-evidence').value;
        proposed.withLead=$('filter-with-lead').checked;
        proposed.interestsOnly=$('filter-saved-blocks').checked;
        proposed.block=null;
        listingSearch.filters(proposed);
        return proposed;
      }
      let preview=footer.querySelector('#filter-result-count');
      if(!preview){
        preview=document.createElement('output');
        preview.id='filter-result-count';
        footer.querySelector('.primary').before(preview);
        footer.querySelector('.primary').setAttribute('aria-describedby',preview.id);
      }
      function previewCount(){
        try {
          const config=readDraft(), miles=Number($('area-radius').value), day=form.querySelector('[name=day]:checked').value;
          const candidates=candidateListings(config,miles);
          const result=cafeModel.search({center:radiusSearch.center?.pin||null,miles,day,weights:cafeWeightDraft||radiusSearch.cafeWeights,status:radiusSearch.cafeStatus});
          const blocks=eligibleBlocks(result,config,miles,candidates);
          const count=blocks.length;
          const constrained=config.minTraffic!==''||config.minIncome!==''||config.interestsOnly||config.withLead;
          const leads=constrained?candidates.filter(item=>blocks.some(block=>leadMatchesBlock(item,block))).length:candidates.length;
          preview.textContent=num(count)+' ranked '+(count===1?'block':'blocks')+' · '+num(leads)+' matching '+(leads===1?'lead':'leads');
          $('listing-filter-error').textContent='';
        } catch(error) {
          preview.textContent='Check your filter values.';
          $('listing-filter-error').textContent=error.message;
        }
      }
      let previewFrame=0;
      form.oninput=form.onchange=()=>{cancelAnimationFrame(previewFrame);previewFrame=requestAnimationFrame(()=>{if($('filter-dialog')?.open)previewCount();});};
      previewCount();
      form.onsubmit=e=>{
        try{settings=readDraft();}catch(error){e.preventDefault();$('listing-filter-error').textContent=error.message;return;}
        nativeSubmit(e);save();saveNavigation(false);
      };
      const reset=$('reset-filters');
      reset.onclick=()=>{
        nativeReset();augmentFilters();document.querySelectorAll('[data-explorer-filter]').forEach(input=>input.value='');
        document.querySelectorAll('[data-listing-unknown]').forEach(input=>input.checked=true);$('listing-evidence').value='any';$('filter-with-lead').checked=false;$('filter-saved-blocks').checked=false;previewCount();
      };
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
        e.preventDefault();resetArea();settings.areas=[...e.target.querySelectorAll('input:checked')].map(input=>input.value);
        radiusSearch.center=null;settings.block=null;$('location-dialog').close();refresh();
      };
    });
  }
  function researchDialog(){
    let dialog=$('listing-research-dialog');
    if(!dialog){
      dialog=document.createElement('dialog');dialog.id='listing-research-dialog';
      dialog.setAttribute('aria-labelledby','research-title');document.body.append(dialog);
      dialog.addEventListener('close',()=>{++requestGeneration;});
    }
    return dialog;
  }
  function requestHeaders(){return {'Content-Type':'application/json','x-preview-scope':document.documentElement.dataset.scope||''};}
  function requestDescription(query){
    const g=query.geometry,f=query.filters;
    return '<p><strong>'+(g.type==='bounds'?'Map area':'Location radius')+'</strong></p><details><summary>Area included in this request</summary><p>'+
      (g.type==='bounds'?[g.west,g.south,g.east,g.north].map(n=>n.toFixed(5)).join(', '):num(g.miles,2)+' miles around '+g.centers.length+' location(s)')+'</p></details><p>'+
      (f.maxRent==null?'Any monthly rent':'Monthly base rent ≤ '+money(f.maxRent))+' · '+
      (f.minArea==null?'No minimum area':num(f.minArea)+'+ sq ft')+' · '+
      (f.maxArea==null?'No maximum area':'Up to '+num(f.maxArea)+' sq ft')+'<br>'+esc(f.evidence)+' evidence · '+
      (f.includeUnknownRent?'includes':'excludes')+' unknown rent · '+(f.includeUnknownArea?'includes':'excludes')+' unknown area</p>';
  }
  function prepareResearch(){
    try{requestDraft=JSON.parse(JSON.stringify({version:1,preparedAt:new Date().toISOString(),query:listingQuery()}));}
    catch(error){$('status').textContent=error.message;return;}
    const dialog=researchDialog();
    dialog.innerHTML='<h2 id="research-title">Find more listings here</h2>'+requestDescription(requestDraft.query)+(settings.neighborhoods?.length?'<p><strong>Research scope: bounding rectangle around '+esc(settings.neighborhoods.map(id=>neighborhoodBoundaries.features.find(f=>f.id===id)?.name).join(' + '))+'. This request includes streets outside the selected neighborhood polygons.</strong></p>':'')+
      '<p>Send to the private research queue for review, or download a file to hand to Angela.</p><details><summary>What happens next</summary><p>Includes this area and listing filters, even if you move the map later. Your private notes, leads and financial worksheet stay out of the request.</p>'+
      '<p>Research is reviewed before shared offers appear. A finished search may find no listings we can show; other spaces may still be available.</p></details>'+
      '<p id="research-feedback" role="status">Request prepared in this tab. It has not been sent or saved.</p>'+
      '<div class="workspace-actions"><button data-research-download>Download for handoff</button><button class="primary" data-research-send>Send research request</button><button data-research-close>Close</button></div>';
    if(!dialog.open)dialog.showModal();
  }
  function downloadResearch(){
    if(!requestDraft)return;
    const blob=new Blob([JSON.stringify(requestDraft,null,2)],{type:'application/json'}),url=URL.createObjectURL(blob);
    const link=document.createElement('a');link.href=url;link.download='site-selector-research-request.json';link.click();
    setTimeout(()=>URL.revokeObjectURL(url),1000);
    $('research-feedback').textContent='Download prepared. Give the file to Angela for handoff; downloading does not send it to a researcher.';
  }
  async function sendResearch(){
    if(!requestDraft)return;
    const feedback=$('research-feedback'),dialog=researchDialog();
    if(!document.documentElement.hasAttribute('data-private-preview')){
      feedback.textContent='Sending is available in the authenticated private preview. Download your request for handoff.';return;
    }
    if(document.documentElement.dataset.owner==='guest'){
      feedback.textContent='Sign in to your own profile to send and track requests, or download for handoff.';
      if(!dialog.querySelector('[data-research-account]'))feedback.insertAdjacentHTML('afterend','<a data-research-account href="/account">Sign in to your profile</a>');
      return;
    }
    const generation=++requestGeneration,scope=document.documentElement.dataset.scope;
    const draft=JSON.parse(JSON.stringify(requestDraft)),button=dialog.querySelector('[data-research-send]');
    button.disabled=true;feedback.textContent='Sending request…';
    const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),15000);
    try{
      const response=await fetch('/api/listing-research',{method:'POST',headers:requestHeaders(),body:JSON.stringify(draft.query),signal:controller.signal});
      if(generation!==requestGeneration||!dialog.open||scope!==document.documentElement.dataset.scope)return;
      if(!response.ok){const message=await response.text();if(generation===requestGeneration&&dialog.open)feedback.textContent=message;return;}
      const result=await response.json();
      if(generation!==requestGeneration||!dialog.open||scope!==document.documentElement.dataset.scope)return;
      feedback.textContent=(result.duplicate?'An identical request is already queued. ':'Request saved to the private queue. ')+
        'Status: '+result.request.status+'. A researcher has not yet started unless the status says researching. No response time is promised.';
    }catch{
      if(generation===requestGeneration&&dialog.open)feedback.textContent='Delivery could not be confirmed. Track sent requests before retrying; identical pending requests are deduplicated. You can also download for handoff.';
    }finally{clearTimeout(timeout);if(button.isConnected)button.disabled=false;}
  }
  async function showResearchHistory(){
    const dialog=researchDialog(),generation=++requestGeneration,scope=document.documentElement.dataset.scope;
    dialog.innerHTML='<h2 id="research-title">Research requests</h2><p id="research-feedback" role="status">Loading sent requests…</p><div id="research-history"></div><button data-research-close>Close</button>';
    if(!dialog.open)dialog.showModal();
    if(!document.documentElement.hasAttribute('data-private-preview')){
      $('research-feedback').textContent='This local preview cannot receive requests. Download a prepared request for handoff.';return;
    }
    const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),15000);
    try{
      const response=await fetch('/api/listing-research',{headers:requestHeaders(),signal:controller.signal});
      if(generation!==requestGeneration||!dialog.open||scope!==document.documentElement.dataset.scope)return;
      if(!response.ok){const message=await response.text();if(generation===requestGeneration&&dialog.open)$('research-feedback').textContent=message;return;}
      const rows=await response.json();
      if(generation!==requestGeneration||!dialog.open||scope!==document.documentElement.dataset.scope)return;
      $('research-feedback').textContent=rows.length?'Requests from the last 30 days are shown. Research completion does not automatically add listings.':'No sent requests recorded. Downloaded files are not sent requests.';
      $('research-history').innerHTML=rows.map(row=>'<article class="card"><h3>'+esc(row.status)+'</h3><small>'+esc(row.createdAt)+'</small>'+requestDescription(row.query)+
        (row.evidence?'<p>'+esc(row.evidence.checkedOn)+' · '+esc(row.evidence.streets)+'</p><p>Sources: '+esc(row.evidence.sources)+'</p><p>'+esc(row.evidence.outcome)+'</p>':'')+'</article>').join('');
    }catch{if(generation===requestGeneration&&dialog.open)$('research-feedback').textContent='Could not load request status. Try again; known listings remain available.';}
    finally{clearTimeout(timeout);}
  }
  function closeListingPreview(){
    const preview=document.querySelector('.listing-preview');
    if(preview){preview.remove();selection=null;saveNavigation(false);}
  }
  // Capture before map handlers stop propagation; leave clicks inside the popup usable.
  document.addEventListener('pointerdown',event=>{
    if(!event.target.closest('.listing-preview'))closeListingPreview();
  },true);
  document.addEventListener('keydown',event=>{
    const menu=document.querySelector('.search-reset[open]');
    if(event.key==='Escape'&&menu){menu.open=false;menu.querySelector('summary').focus();event.preventDefault();}
  });
  document.addEventListener('change',event=>{
    if(!event.target.matches('[data-show-research]'))return;
    settings.showResearch=event.target.checked;save();render();saveNavigation(false);
    document.querySelector('[data-show-research]')?.focus({preventScroll:true});
  });
  document.addEventListener('click',event=>{
    const target=event.target.closest('button');
    const tools=document.querySelector('.app-tools');
    if(tools && (!event.target.closest('.app-tools')||target))tools.open=false;
    const resetMenu=document.querySelector('.search-reset');
    if(resetMenu&&(!event.target.closest('.search-reset')||target))resetMenu.open=false;
    if(!target)return;
    if(target.hasAttribute('data-close-listing-preview')){closeListingPreview();return;}
    if(target.hasAttribute('data-save-listing')){toggleSaved(target.dataset.saveListing,target.dataset.saveName);return;}
    if(target.dataset.retryBlock){const retry=document.createElement('button');retry.dataset.watch=target.dataset.retryBlock;handleJourney({target:retry});return;}
    if(target.hasAttribute('data-research-prepare')){prepareResearch();return;}
    if(target.hasAttribute('data-research-history')){showResearchHistory();return;}
    if(target.hasAttribute('data-research-download')){downloadResearch();return;}
    if(target.hasAttribute('data-research-send')){sendResearch();return;}
    if(target.hasAttribute('data-research-close')){$('listing-research-dialog').close();++requestGeneration;return;}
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
    if(target.dataset.captureOnBlock){
      const block=lookupBrooklynBlock(target.dataset.captureOnBlock,journeyOptions());
      if(block)openStorefrontLead({area:corridorLabel(block),corridor:corridorLabel(block)});
      return;
    }
    if(target.hasAttribute('data-other-leads')){
      if(view!=='Listing leads')navigate('Listing leads');
      settings.block=null;refresh();showListingLeads();return;
    }
    if(target.dataset.listingsBlock){
      focusBlock(target.dataset.listingsBlock);return;
    }
    if(target.dataset.listingEstimate){estimateListing(target.dataset.listingEstimate);return;}
    if(target.hasAttribute('data-explorer-back')){
      if(history.state?.siteSelectorParent)history.back();else navigate('Discovery');return;
    }
    if(target.hasAttribute('data-explorer-mode')){
      captureViewport();settings.mode=settings.mode==='map'?'list':'map';document.body.dataset.explorerMode=settings.mode;
      target.textContent=settings.mode==='map'?'Show results':'Show map';save();browseMap?.invalidateSize({pan:false});
      if(settings.mode==='map'&&browseMap){
        // A map created while the phone list is visible has no layout size. Frame it after revealing it.
        if(validMapView(settings.mapView))browseMap.setView([settings.mapView.pin[1],settings.mapView.pin[0]],settings.mapView.zoom,{animate:false,reset:true});
        else if(settings.mapBounds){
          const g=settings.mapBounds;browseMap.fitBounds([[g.south,g.west],[g.north,g.east]],{padding:[28,28],animate:false,reset:true});
        }else if(settings.block||view==='Listing leads'){
          const block=settings.block&&lookupBrooklynBlock(settings.block,journeyOptions());
          const points=matchingListings().filter(item=>item.pin).map(item=>[item.pin[1],item.pin[0]]);
          if(block)points.push([block.pin[1],block.pin[0]]);
          browseMap.fitBounds(points.length?points:[[40.57,-74.04],[40.74,-73.86]],{padding:[60,60],maxZoom:16,animate:false,reset:true});
        }else if(radiusSearch.center){
          const [lon,lat]=radiusSearch.center.pin;
          browseMap.fitBounds(L.latLng(lat,lon).toBounds(radiusSearch.miles*1609.344*2),{padding:[28,28],animate:false,reset:true});
        }
        captureViewport();save();
      }
      addListingPins();return;
    }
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
    if(target.hasAttribute('data-apply-rent-filter') && document.documentElement.dataset.profileFigures==='enabled'){
      const ceiling=rentScenario.ceiling();
      if(ceiling===null || ceiling<0)return;
      settings.maxRent=String(ceiling);
      calculator=false;
      navigate('Discovery');
      refresh();
      return;
    }
    if(target.dataset.filterTab){
      filtersTab=target.dataset.filterTab;$('filter-fields').dataset.panel=filtersTab;
      document.querySelectorAll('[data-filter-tab]').forEach(b=>b.setAttribute('aria-pressed',String(b===target)));
      $('filter-fields').scrollTop=0;requestAnimationFrame(()=>$('filter-fields').onscroll?.());return;
    }

  });
  window.addEventListener('popstate',event=>restoreNavigation(event.state?.siteSelector||{view:'Discovery'}));
  function init() {
    read();
    const savedPlaces=document.querySelector('.scout-title [data-route="Shortlist"]');
    if(savedPlaces)document.querySelector('.scout-tabs').append(savedPlaces);
    const tools=document.createElement('details');tools.className='app-tools';
    tools.innerHTML='<summary>More</summary><div><button data-explorer-calculator>Estimate rent budget</button></div>';
    document.querySelector('header>div').append(tools);
    const utilities=tools.querySelector('div');
    utilities.append($('backup'),$('importBtn'));
    $('edit').textContent='Space requirements';
    utilities.prepend($('edit'));
    bindFilters();
    const heading=$('scenario-heading');
    if(heading&&!heading.parentElement.classList.contains('calculator-heading')){
      const bar=document.createElement('div');bar.className='calculator-heading';
      const close=document.createElement('button');close.type='button';close.textContent='×';close.setAttribute('aria-label','Close rent calculator');
      heading.before(bar);bar.append(heading,close);
      close.onclick=()=>{calculator=false;document.body.classList.remove('calculator-open');navigate('Discovery');document.querySelector('.app-tools>summary')?.focus({preventScroll:true});};
    }
    const saved=history.state?.siteSelector;
    if(saved)restoreNavigation(saved);else {render();saveNavigation(false);}
  }
  function previewMapFilters(config,weights){const candidates=candidateListings(config);const result=cafeModel.search({center:config.neighborhoods?.length?null:radiusSearch.center?.pin||null,miles:radiusSearch.miles,day:'weekday',weights});return eligibleBlocks(result,config,radiusSearch.miles,candidates);}
  function applyMapFilters(config,weights){settings={...settings,...config,block:null};radiusSearch.cafeStatus='all';radiusSearch.day='weekday';radiusSearch.cafeWeights=cafeModel.cleanWeights(weights);radiusSearch.limit=20;refresh();}
  return {listingsHTML,setLeadLayer,previewMapFilters,applyMapFilters,inventory,init,afterRender,filterRanking,matchesBlock,resetArea,bindFilters,blockButtons,save,
    saveButton,toggleSaved,focusBlock,refreshMapKey,showListingLeads,captureViewport,searchMapArea,listingQuery,matchingListings,
    openCalculator:()=>{calculator=true;document.body.classList.add('calculator-open');},
    closeCalculator:()=>{calculator=false;document.body.classList.remove('calculator-open');},
    showGroup:id=>!isScoutView()||matchingGroups.has(id),
    saveNavigation,snapshot,renderListingDetail,refresh,openListing};
})();
window.areaExplorer=areaExplorer;
areaExplorer.init();

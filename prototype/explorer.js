// Search and navigation state is browser-local. Financial drafts retain their existing tab/profile contract.
const areaExplorer = (() => {
  const storageKey = key + '-exploration-v1';
  const defaults = {areas:[],minTraffic:'',minIncome:'',maxRent:'',minArea:'',interestsOnly:false,block:null,mode:'map'};
  let settings = {...defaults}, selection = null, restoring = false, calculator = false;
  let filtersTab = 'filters', mapLayer = null, listingMap = null;
  let matchingGroups = new Set();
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
  function matchesBlock(block) {
    if(settings.areas.length && !settings.areas.some(name=>{
      const center=neighborhoodCenters.get(name);
      return center && distance(center.pin,block.pin)<=radiusSearch.miles*1609.344;
    }))return false;
    if(settings.minTraffic!=='' && ((block.imputed||[]).includes('traffic') ||
      !(Number.isFinite(block.values.traffic)&&block.values.traffic>=Number(settings.minTraffic))))return false;
    if(settings.minIncome!=='' && ((block.imputed||[]).includes('wealth') ||
      !(Number.isFinite(block.values.wealth)&&block.values.wealth>=Number(settings.minIncome))))return false;
    if(settings.interestsOnly && !(s.watchedBlocks||[]).includes(block.id))return false;
    return !settings.block || settings.block===block.id;
  }
  function filterRanking(result) {
    const blocks=result.blocks.filter(matchesBlock),seen=new Set();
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
  function matchingListings() {
    const blocks=radiusSearch.result?.blocks||[];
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
    const listings=matchingListings();
    return '<section class="explorer-listings"><h3>Listing leads in matching blocks</h3><p class="meta">'+
      listings.length+' recorded leads · verify current availability. Unknown rents remain visible.</p>'+
      (listings.length?listings.map(listingCard).join(''):'<p>No matching offers are recorded here. Save the block, adjust your filters, or add a sign you find.</p>')+'</section>';
  }
  function blockButtons(block) {
    const watched=(s.watchedBlocks||[]).includes(block.id);
    return '<div class="workspace-actions"><button class="primary" data-listings-block="'+esc(block.id)+'">View listing leads</button>'+
      '<button data-watch="'+esc(block.id)+'">'+(watched?'Remove from saved blocks':'Save this block')+'</button>'+
      '<button data-open-block="'+esc(block.id)+'">Block details</button>'+
      '<button data-rent-block="'+esc(block.id)+'">Estimate rent here</button></div>';
  }
  function summary() {
    const active=Object.entries(radiusSearch.weights).filter(([,v])=>v>0).sort((a,b)=>b[1]-a[1]);
    return '<div class="explorer-summary"><span><strong>Filters</strong> · '+
      (settings.minTraffic?num(+settings.minTraffic)+'+ pedestrians/hr':'Any traffic')+' · '+
      (settings.minIncome?money(+settings.minIncome)+'+ household income':'Any income')+
      (settings.maxRent?' · Base rent ≤ '+money(+settings.maxRent):'')+'</span><details><summary><strong>Composite priorities</strong> · '+
      (active.length?active.slice(0,3).map(([k,v])=>esc(radiusLabels[k])+' '+num(v,0)+'%').join(' · '):'Off · sorted by distance')+
      (active.length>3?' · '+(active.length-3)+' more':'')+'</summary><p>'+
      active.map(([k,v])=>esc(radiusLabels[k])+' '+num(v,0)+'%').join(' · ')+'</p></details></div>'+
      '<div class="explorer-tools"><button data-explorer-mode>'+(settings.mode==='map'?'Show results':'Show map')+'</button>'+
      '<button data-explorer-calculator>Calculate my rent range</button>'+
      '<button data-explorer-interests aria-pressed="'+settings.interestsOnly+'">Blocks of interest ('+(s.watchedBlocks||[]).length+')</button>'+
      (settings.block?'<button data-explorer-all>All matching blocks ×</button>':'')+
      '<button data-new-storefront>Add a listing</button></div>';
  }
  function afterRender() {
    const scout=isScoutView();
    document.body.classList.toggle('explorer-home',scout);
    document.body.dataset.explorerMode=settings.mode;
    document.body.classList.toggle('calculator-open',calculator);
    if(view==='Listing detail')renderListingDetail();
    if(!scout){if($('explorer-toolbar'))$('explorer-toolbar').hidden=true;return;}
    $('open-filters').textContent='Filters & priorities';
    if(settings.areas.length)$('choose-area').querySelector('strong').textContent=settings.areas.join(' + ');
    let toolbar=$('explorer-toolbar');
    if(!toolbar){
      toolbar=document.createElement('section');toolbar.id='explorer-toolbar';toolbar.onclick=handleJourney;
      $('home-panel').after(toolbar);
    }
    toolbar.hidden=false;
    toolbar.innerHTML=summary();
    document.querySelector('.block-list')?.classList.add('explorer-results');
    document.querySelector('.explorer-listings')?.remove();
    if(view==='Discovery')document.querySelector('.block-list')?.insertAdjacentHTML('beforeend',listingsHTML());
    const controls=document.querySelector('.heat-controls');
    if(controls && !document.querySelector('#explorer-map-settings')){
      const details=document.createElement('details');details.id='explorer-map-settings';
      details.innerHTML='<summary>Map layers and component weights</summary>';
      controls.before(details);details.append(controls);
      const weights=document.querySelector('.map-weight-accordion');if(weights)details.append(weights);
    }
    if(view==='Discovery'){
      updateCensusOverlay();
      addListingPins();
    }else{
      if(mapLayer)mapLayer.remove();
      document.querySelector('.listing-preview')?.remove();
    }
  }
  function addListingPins() {
    if(!browseMap||view!=='Discovery'){
      if(mapLayer)mapLayer.remove();
      return;
    }
    if(listingMap!==browseMap){
      listingMap=browseMap;
      listingMap.on('zoomend',addListingPins);
      const points=matchingListings().filter(item=>item.pin).map(item=>[item.pin[1],item.pin[0]]);
      if(points.length&&!radiusSearch.center)listingMap.fitBounds(points,{padding:[50,50],maxZoom:14,animate:false});
    }
    if(mapLayer)mapLayer.remove();
    mapLayer=L.layerGroup().addTo(browseMap);
    const groups=[];
    for(const item of matchingListings()){
      if(!item.pin)continue;
      const point=browseMap.latLngToContainerPoint([item.pin[1],item.pin[0]]);
      const group=groups.find(group=>Math.abs(group.point.x-point.x)<105&&Math.abs(group.point.y-point.y)<48);
      if(group)group.items.push(item);else groups.push({point,items:[item]});
    }
    for(const group of groups){
      const item=group.items[0],cluster=group.items.length>1;
      const label=cluster?group.items.length+' listings':item.monthly==null?'Rent ?':money(item.monthly);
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
    if(!item){$('cards').innerHTML='<p>This listing is no longer available in the recorded inventory. Return to exploration to review current leads.</p>';return;}
    const lead=item.record?{
      id:item.id,curatedId:item.record.id,name:item.name,address:item.record.address,source:item.record.sourceUrl,
      monthly:item.monthly,sf:item.sf,evidence:item.evidence,
      leaseDetails:{unit:item.record.unit,source:item.record.sourceUrl,date:item.record.observedOn,
        availability:curatedLabel(item.record),terms:item.record.terms,cafeUse:item.record.cafeUse}
    }:item.lead;
    $('cards').innerHTML='<section class="listing-detail"><button data-explorer-back>← Back to map and results</button>'+
      '<section class="card"><h2 tabindex="-1" id="listing-title">'+esc(item.name)+'</h2><p>'+esc(item.evidence)+'</p><p>'+
      (item.monthly==null?'Rent on request':money(item.monthly)+'/month base')+' · '+
      (item.sf==null?'Area unknown':num(item.sf)+' sq ft')+'</p><p>Confirm the unit, current availability, café use and additional charges before a tour.</p>'+
      '<button data-listing-estimate="'+esc(item.id)+'">Estimate rent for this location</button>'+
      (item.lead?'<button data-assess="'+esc(item.id)+'">Full assessment and field counts</button>':'')+'</section>'+
      leaseReviewPanel(lead)+propertyEvidencePanel(lead)+'</section>';
    window.googleLocationTools?.addSnapshot($('cards').querySelector('.listing-detail'),item.pin);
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
  function snapshot() {
    return {view,lead:activeLeadId,block:activeBlockId,selection,settings:{...settings},scroll:window.scrollY,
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
    activeLeadId=entry.lead||null;activeBlockId=entry.block||null;selection=entry.selection||null;
    selectedCuratedId=entry.curated||null;selectedPrivateId=entry.privateLead||null;
    pairIds=Array.isArray(entry.pairs)?entry.pairs.filter(id=>typeof id==='string').slice(0,2):[];
    investigationBlock=entry.investigation?lookupBrooklynBlock(entry.investigation,journeyOptions()):null;
    const routes=['Discovery','Locations','Listing detail','Assessment','Shortlist','Block detail','Compare','Storefronts','Field counts'];
    view=routes.includes(entry.view)?entry.view:'Discovery';
    render();restoring=false;
    requestAnimationFrame(()=>window.scrollTo(0,entry.scroll||0));
  }
  function refresh() {
    save();refreshRadius();saveNavigation(false);
  }
  function resetArea() {settings.areas=[];settings.block=null;}
  function augmentFilters() {
    const root=$('filter-fields');
    const extra=document.createElement('section');extra.id='explorer-filter-limits';
    extra.innerHTML='<h3>Required limits</h3><p class="meta">Minimums exclude blocks with missing evidence. Composite priorities rank the blocks that remain.</p>'+
      [['minTraffic','Minimum modeled pedestrians/hour'],['minIncome','Minimum household income ($)'],
        ['maxRent','Maximum monthly base rent ($)'],['minArea','Minimum indoor area (sq ft)']].map(([name,label])=>
        '<label>'+label+'<input type="number" min="0" step="any" data-explorer-filter="'+name+'" value="'+esc(settings[name])+'"></label>').join('')+
      '<p class="meta">Unknown asking rent stays visible for follow-up. The area rent benchmark is a separate composite component.</p>';
    root.prepend(extra);
    root.insertAdjacentHTML('afterbegin','<nav class="filter-panel-tabs" aria-label="Filter panel"><button type="button" data-filter-tab="filters">Filters</button><button type="button" data-filter-tab="priorities">Priorities</button></nav>');
    const priority=root.querySelector('.priority-slider')?.closest('fieldset');
    if(priority)priority.classList.add('explorer-priorities');
    root.dataset.panel=filtersTab;
    root.querySelectorAll('[data-filter-tab]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.filterTab===filtersTab)));
  }
  function bindFilters() {
    const button=$('open-filters'),original=button.onclick;
    const nativeSubmit=$('filter-form').onsubmit,nativeReset=$('reset-filters').onclick;
    button.onclick=()=>{
      original();filtersTab='filters';augmentFilters();
      const form=$('filter-form');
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
        dialog.insertAdjacentHTML('beforeend','<form id="neighborhood-choices"><h4>Combine neighborhood search areas</h4><p class="meta">Each area uses the radius around its named intersection, not administrative neighborhood boundaries.</p>'+
          neighborhoodNames.map(name=>'<label class="places-toggle"><input type="checkbox" value="'+esc(name)+'" '+(settings.areas.includes(name)?'checked':'')+'>'+esc(name)+'</label>').join('')+
          '<button class="primary">Explore selected areas</button><button type="button" data-explorer-brooklyn>All Brooklyn</button></form>');
      }
      $('neighborhood-choices').onsubmit=e=>{
        e.preventDefault();settings.areas=[...e.target.querySelectorAll('input:checked')].map(input=>input.value);
        radiusSearch.center=null;settings.block=null;$('location-dialog').close();refresh();
      };
    });
  }
  document.addEventListener('click',event=>{
    const target=event.target.closest('button');if(!target)return;
    if(target.dataset.explorerListing){event.preventDefault();openListing(target.dataset.explorerListing);return;}
    if(target.dataset.listingsBlock){
      settings.block=target.dataset.listingsBlock;settings.mode='list';refresh();return;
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
    if(target.hasAttribute('data-explorer-calculator')){
      calculator=!calculator;document.body.classList.toggle('calculator-open',calculator);
      if(calculator){$('rent-panel').scrollIntoView({block:'start'});$('scenario-heading').focus();}
      return;
    }
    if(target.dataset.filterTab){
      filtersTab=target.dataset.filterTab;$('filter-fields').dataset.panel=filtersTab;
      document.querySelectorAll('[data-filter-tab]').forEach(b=>b.setAttribute('aria-pressed',String(b===target)));return;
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
    bindFilters();
    const saved=history.state?.siteSelector;
    if(saved)restoreNavigation(saved);else {render();saveNavigation(false);}
  }
  return {init,afterRender,filterRanking,matchesBlock,resetArea,bindFilters,blockButtons,save,
    openCalculator:()=>{calculator=true;document.body.classList.add('calculator-open');},
    showGroup:id=>!isScoutView()||matchingGroups.has(id),
    saveNavigation,snapshot,renderListingDetail,refresh,openListing};
})();
window.areaExplorer=areaExplorer;
areaExplorer.init();

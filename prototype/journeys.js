// All routes share the owner's existing local workspace and lead identifiers.
let activeLeadId=null, activeBlockId=null;
function journeyOptions(){
  return {rush:Number(s.discovery?.rush??55),purchasing:Number(s.discovery?.purchasing??10),day:s.discovery?.day==='weekend'?'weekend':'weekday'};
}
function routeButton(label,route,primary=false){
  return '<button type="button" data-route="'+route+'" class="'+(primary?'primary':'')+'">'+label+'</button>';
}
function isListingExploreView(){return view==='Discovery'||view==='Listing leads';}
function isScoutView(){return isListingExploreView()||view==='Locations';}
function navigate(route){
  window.areaExplorer?.closeCalculator();
  if(route==='Listing leads'&&window.areaExplorer){areaExplorer.showListingLeads();return;}
  window.areaExplorer?.saveNavigation(false);
  document.querySelector('.listing-preview')?.remove();
  const withinMap=isScoutView() && ['Discovery','Listing leads','Locations','Home'].includes(route);
  view=route==='Home'?'Discovery':route;
  render();if(!withinMap)window.scrollTo(0,0);
  const heading=isScoutView()?document.querySelector('.scout-tabs [aria-pressed="true"]'):$('heading');
  heading?.focus({preventScroll:true});
  window.areaExplorer?.saveNavigation(true);
}
function num(value,digits=0){return Number.isFinite(value)?value.toLocaleString('en-US',{maximumFractionDigits:digits}):'Unknown'}
function corridorLabel(b){return b.name+' · '+b.bounds.join(' to ')}
function corridorSignals(b){
  const d=b.signals,o=radiusSearch;
  return '<div class="journey-data"><div><strong>'+num(o.day==='weekday'?b.am:b.weekend)+'</strong><small>Modeled pedestrians · 8–9 a.m.</small></div><div><strong>'+num(d.households)+'</strong><small>Estimated households within 400 m</small></div><div><strong>'+num(d.jobs)+'</strong><small>Primary jobs within 400 m</small></div></div>';
}
function blockActions(b){
  if(window.areaExplorer)return areaExplorer.blockButtons(b);
  return '<button data-open-block="'+esc(b.id)+'">Inspect block and openings</button> <button type="button" data-investigate-block="'+esc(b.id)+'">Investigate a location</button> <button type="button" data-rent-block="'+esc(b.id)+'">Compare with my figures</button>';
}
function getActiveLead(){return [...all(),...catalog].find(l=>l.id===activeLeadId && l.kind==='Storefronts')}
function recordsWithin(b){
  return all().filter(l=>{
    if(l.kind!=='Storefronts')return false;
    if(l.capture?.corridor===corridorLabel(b))return true;
    const pin=frontagePin(l).coords;
    return pin && Math.hypot((pin[0]-b.pin[0])*84500,(pin[1]-b.pin[1])*111100)<=250;
  });
}
function leadLink(l){return '<p><button class="text-button" data-assess="'+esc(l.id)+'">'+esc(l.name)+'</button> · '+esc(l.evidence||'Owner lead · availability unconfirmed')+'</p>'}
function blockOverview(b){
  const watched=(s.watchedBlocks||[]).includes(b.id);
  const result=radiusSearch.result,local=result?.blocks.find(row=>row.id===b.id);
  const groupIndex=result?.recommendations.findIndex(row=>row.geoid===local?.geoid)??-1;
  return '<section class="card block-overview"><h3>'+esc(corridorLabel(b))+'</h3>'+
    (local?'<p class="selected-block-ranking">'+(local.score===null?'Unranked':'Rank '+(groupIndex+1)+' · Composite '+num(local.score,1)+'/100')+'</p>':'')+
    '<div class="workspace-actions"><button class="primary" data-listings-block="'+esc(b.id)+'">View listing leads</button>'+
    '<button data-rent-block="'+esc(b.id)+'">Estimate rent here</button><button type="button" data-investigate-block="'+esc(b.id)+'">Investigate a location</button>'+
    '<button data-watch="'+esc(b.id)+'">'+(watched?'Remove from saved blocks':'Save this block')+'</button></div></section>';
}
function blockPage(b){
  const leads=recordsWithin(b);
  return '<details class="card block-detail-evidence"><summary>Block evidence and nearby places</summary>'+radiusDetailEvidence(b)+'</details>'+
    curatedAreaPanel(b.signals.geoid)+'<section class="card"><h3>Storefront leads nearby</h3><p>Owner-linked leads and pinned spaces within 250 m of the corridor midpoint.</p>'+(leads.length?leads.map(leadLink).join(''):'<p>No matching storefront leads in this workspace. Walk the block and capture a lease sign or save a tip.</p>')+
    '<button class="primary" data-capture-block>Add a lead on this block</button></section>';
}
function blockContext(l){
  const entrance=frontagePin(l).coords;
  const pin=entrance||propertyEvidencePin(l);
  const b=pin && nearestBrooklynBlock(pin,journeyOptions());
  const model=nearestModel(entrance);
  if(!b)return '<p>'+(model?'At the entrance pin, MIT estimates '+num(model.weekday)+' pedestrians on weekdays and '+num(model.weekend)+' on weekends from 8–9 a.m. ':'')+(pin?'No screened corridor within 300 m of the pin.':'Confirm the address and retrieve public records, or set an entrance pin to inspect nearby streets.')+'</p>';
  return '<p>'+(!entrance?'Area matched from the parcel reference point. ':'')+esc(corridorLabel(b))+' · '+num(b.meters??b.distance)+' m to corridor midpoint</p>'+corridorSignals(b)+
    '<p>'+(model?'Nearest MIT pedestrian segment estimates '+num(model.weekday)+' on weekdays and '+num(model.weekend)+' on weekends from 8–9 a.m. · '+num(model.distance)+' m from the pin.':'No modeled segment within 30 m of this entrance.')+'</p>'+blockActions(b);
}
function assessmentPage(l){
  const records=propertyEvidencePanel(l);
  return '<section class="card"><small>'+esc(l.evidence||'Owner lead · availability unconfirmed')+'</small><h2>'+esc(l.name)+'</h2><p>'+esc(l.area)+'</p>'+leadCaptureDetails(l)+
    (l.capture?'<button data-edit-capture="'+esc(l.id)+'">Edit lead details</button>':'')+
    '<p>'+esc(assess(l))+'</p><p>'+esc(l.sizeLabel||(l.sf!=null?num(l.sf)+' sq ft':'Indoor area unknown'))+' · '+(base(l)!=null?money(base(l))+'/month base':'Rent unknown')+(l.rate?' · '+money(l.rate)+'/sq ft/year':'')+'</p><p>'+esc(l.check||'Confirm the unit, current asking rent, usable indoor area and remaining café fixtures before touring.')+'</p>'+
    ''+'</section>'+
    window.visitPlanner.detail({id:l.id,name:l.name,lead:l},[])+leaseReviewPanel(l)+records+'<section class="card"><h3>Neighborhood and foot traffic</h3><div id="lead-block-context">'+blockContext(l)+'</div><div class="workspace-actions"><button data-model-pin="'+esc(l.id)+'">Set entrance pin</button>'+countButton(l)+'</div></section>'+
    '<section class="card"><h3>Does this space work financially?</h3><p>'+ (base(l)==null?'Asking rent is unknown. Confirm the base rent and additional charges.':'Monthly base rent '+money(base(l))+'. Confirm the terms before touring.')+'</p>'+
    '<div class="workspace-actions"><button class="primary" data-storefront-scenario="'+esc(l.id)+'">Sales & rent scenario</button><button data-compare-from="'+esc(l.id)+'">Compare with another storefront</button>'+routeButton('See saved entrance counts','Field counts')+'</div></section>';
}
function afterStorefrontLeadSaved(lead){activeLeadId=lead.id;navigate('Assessment')}
function layoutJourney(){
  document.body.classList.toggle('explorer-locations',view==='Locations');
  document.body.classList.toggle('secondary-workspace',!['Discovery','Listing leads','Shortlist'].includes(view));
  const home=isScoutView(), tool=['Compare','Assessment','Field counts'].includes(view);
  document.querySelector('.grid').className='grid '+(home?'home':tool?'':'single');
  document.querySelector('aside').hidden=!(home || tool);$('crumbs').hidden=home;$('heading').parentElement.hidden=home;
  $('rent-scenario').hidden=!home;
  if(view==='Listing detail'){$('crumbs').hidden=true;$('heading').parentElement.hidden=true;}
  $('morning-worksheet').hidden=home;
  window.positionWorksheetControls?.();
  $('add').hidden=!['Storefronts','Blocks'].includes(view);
  $('add').textContent=view==='Blocks'?'Add a block':'Add a storefront lead';
  $('heading').textContent=({Discovery:'Find a block',Storefronts:'Your storefronts',Assessment:'Assess a storefront',Shortlist:'Saved places','Block detail':'Explore a block',Compare:'Compare storefronts'})[view]||view;
  $('home-panel').hidden=!home;
  $('block-search-toolbar').hidden=!home;
  if(home){
    $('choose-area').querySelector('strong').textContent=radiusSearch.center?.label||'Explore Brooklyn';
    $('open-filters').textContent=filterButtonLabel();
  }
  document.querySelectorAll('.scout-tabs button').forEach(button=>button.setAttribute('aria-pressed',String(view===button.dataset.route)));
  const back=['Assessment','Compare','Field counts'].includes(view)?'Storefronts':view==='Block detail'?'Discovery':'';
  if(view==='Locations')$('crumbs').hidden=false;
  $('crumbs').innerHTML=routeButton('← Back to map','Discovery')+(back&&back!=='Discovery'?routeButton('Storefronts',back):'');
}
function handleJourney(e){
  const t=e.target.closest('button');if(!t)return false;
  if(t.dataset.storefrontScenario){
    const lead=[...all(),...catalog].find(lead=>lead.id===t.dataset.storefrontScenario);
    if(!window.cafeOpportunities?.openStorefront(lead))$('status').textContent='This tab cannot add another storefront scenario. Existing drafts are preserved.';
    return true;
  }
  if(t.hasAttribute('data-save') && window.areaExplorer?.toggleSaved){
    const lead=[...all(),...catalog,...scoutBlocks].find(lead=>lead.id===t.dataset.save);
    areaExplorer.toggleSaved(t.dataset.save,lead?.name||'this place');return true;
  }
  if(t.dataset.investigateBlock){
    const block=lookupBrooklynBlock(t.dataset.investigateBlock,journeyOptions());
    if(block)investigateBlock(block);
    return true;
  }
  if(t.dataset.curatedId){openCuratedLocation(t.dataset.curatedId);return true}
  if(t.dataset.rentBlock){rentScenario.openMapBlock(t.dataset.rentBlock);return true}
  if(t.hasAttribute('data-new-storefront')){navigate('Storefronts');openStorefrontLead();return true}
  if(t.dataset.route==='Listing leads'&&window.areaExplorer){areaExplorer.showListingLeads();return true}
  if(t.dataset.route){navigate(t.dataset.route);return true}
  if(t.hasAttribute('data-reveal-ranks')){s.reveal=true;persist();render();return true}
  if(t.dataset.compareFrom){pairIds=[t.dataset.compareFrom];navigate('Storefronts');return true}
  if(t.dataset.assess){
    activeLeadId=t.dataset.assess;
    if(catalog.some(lead=>lead.id===activeLeadId)){s.reveal=true;persist();}
    navigate('Assessment');return true;
  }
  if(t.dataset.openBlock){activeBlockId=t.dataset.openBlock;navigate('Block detail');return true}
  if(t.dataset.watch){
    const current=new Set(s.watchedBlocks||[]);
    if (window.changeSyncedBlock) {
      window.changeSyncedBlock(t.dataset.watch,!current.has(t.dataset.watch),t);
      return true;
    }
    if(current.has(t.dataset.watch))current.delete(t.dataset.watch);else current.add(t.dataset.watch);
    const next={...s,watchedBlocks:[...current]};
    try{window.storeRentDraft?.();localStorage.setItem(key,JSON.stringify(deviceWorkspace(next)));}
    catch{const block=lookupBrooklynBlock(t.dataset.watch,journeyOptions());const action=(s.watchedBlocks||[]).includes(t.dataset.watch)?'remove':'save';$('status').innerHTML='Could not '+action+' '+esc(block?corridorLabel(block):'this block')+'. Your previous saved places are unchanged. <button data-retry-block="'+esc(t.dataset.watch)+'">Retry</button>';return true;}
    s=next;render();$('status').textContent=current.has(t.dataset.watch)?'Block saved. Find it under Saved places.':'Block removed from Saved places.';window.areaExplorer?.saveNavigation(false);return true;
  }
  if(t.hasAttribute('data-capture-block')){
    const b=lookupBrooklynBlock(activeBlockId,journeyOptions());
    openStorefrontLead({area:corridorLabel(b),corridor:corridorLabel(b)});return true;
  }
  if(t.dataset.editCapture){openStorefrontLead({leadId:t.dataset.editCapture});return true}
  return false;
}

// B2: only unfinished dialog entries live in memory, until saved or the session ends.
const workspaceDialogDrafts=(()=>{
  const drafts=new Map();let generation=0,active=null,bound=null;
  function controls(){return [...$('fields').querySelectorAll('input,select,textarea')].filter(el=>el.id&&el.type!=='file');}
  function begin(key,{extra=()=>null,restoreExtra=()=>{}}={}){
    // Flush a replaced form from its original nodes, never from the new #fields.
    active?.capture();
    const dialog=$('dlg'),elements=controls(),details=[...$('fields').querySelectorAll('details')];
    if(bound!==dialog){dialog.addEventListener('close',()=>{if(!dialog.open)active?.capture();});bound=dialog;}
    const previous=drafts.get(key);
    if(previous){
      for(const saved of previous.controls){const el=elements.find(el=>el.id===saved.id);if(!el)continue;if(['checkbox','radio'].includes(el.type))el.checked=saved.checked;else el.value=saved.value;}
      details.forEach((el,i)=>{el.open=!!previous.details[i];});restoreExtra(previous.extra);
    }
    let saved=false,closed=false;const epoch=generation;
    const entry={capture(){
      if(closed)return;closed=true;if(active===entry)active=null;
      if(saved||epoch!==generation)return;
      drafts.set(key,{controls:elements.map(el=>({id:el.id,value:el.value,checked:el.checked})),details:details.map(el=>el.open),extra:extra()});
      const status=document.getElementById('status');if(status)status.textContent='Draft kept in this tab.';
    },saved(){saved=true;drafts.delete(key);}};
    active=entry;return entry;
  }
  const previousEnd=window.endCafeSetupSession;
  window.endCafeSetupSession=()=>{++generation;drafts.clear();active=null;previousEnd?.();};
  return {begin};
})();

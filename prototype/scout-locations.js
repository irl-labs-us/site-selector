let selectedCuratedId=null;
let investigationBlock=null;
let selectedPrivateId=null;
let removeStorefrontLayer=null;
function clearStorefrontLayer(){
  if(removeStorefrontLayer)removeStorefrontLayer();
  removeStorefrontLayer=null;
  window.googleLocationTools?.clearSnapshot();
}

function investigateBlock(block){
  investigationBlock=block;
  selectedPrivateId=null;
  selectedCuratedId=null;
  navigate('Locations');
  $('spot-search').elements.address.focus({preventScroll:true});
}

function curatedTitle(record){
  return record.address+' · '+record.unit;
}
function curatedLabel(record){
  if(record.evidenceType==='confirmed')return 'Availability confirmed · Confirmed '+record.confirmedOn;
  if(record.evidenceType==='firsthand')return 'Reported for rent · first-hand report '+record.observedOn;
  return record.evidenceType==='sign'?'Sign observed '+record.observedOn:'Advertised for lease';
}
function curatedEvidenceDetails(record){
  const labels={monthly:'Rent',sf:'Area',terms:'Additional terms',cafeUse:'Café use'};
  const rows=Object.entries(record.factEvidence||{}).map(([name,proof])=>
    '<li><strong>'+esc(labels[name]||name)+'</strong> · Source checked '+esc(proof.checkedOn)+'<br>'+
    (proof.freshness==='current'?'Current source evidence':'Needs recheck; excluded from calculations')+
    (proof.confirmedOn?' · Confirmed '+esc(proof.confirmedOn):' · Direct confirmation not recorded')+
    (proof.quoted?'<br>Quoted: '+esc(proof.quoted):'')+(proof.scope?'<br>'+esc(proof.scope):'')+
    '<br><a href="'+esc(proof.sourceUrl)+'" target="_blank" rel="noreferrer">Fact source</a></li>');
  return '<details class="location-source"><summary>Evidence and dates</summary><div class="source-body">'+
    '<p>'+esc(curatedLabel(record))+'. Source checked '+esc(record.checkedOn)+
    '. Recheck '+esc(record.recheckOn)+'.</p>'+
    (record.confirmedOn?'':'<p>Direct availability confirmation not recorded.</p>')+
    (record.sourceUnavailable?'<p>Source unavailable on '+esc(record.lastAttempt.on)+'. This does not establish that the unit was leased.</p>':'')+
    (rows.length?'<ul>'+rows.join('')+'</ul>':'<p>No separately cleared rent, area or use evidence recorded.</p>')+
    '<p>Saved private copies retain their original evidence dates. Recheck before relying on their terms.</p></div></details>';
}
function curatedRow(record){
  return '<article class="location-row"><button data-curated-id="'+esc(record.id)+'">'+esc(curatedTitle(record))+'</button><small>'+esc(curatedLabel(record))+' · Recheck '+esc(record.recheckOn)+'</small></article>';
}
function curatedAreaPanel(areaId){
  const offers=curatedStorefronts.active().filter(record=>record.areaId===areaId);
  return '<section class="card"><h3>Storefront offers in this area</h3>'+
    (offers.length?offers.map(curatedRow).join(''):'<p>No current shared offers recorded for this area.</p>')+'</section>';
}
function openCuratedLocation(id){
  selectedCuratedId=id;
  selectedPrivateId=null;
  navigate('Locations');
  const heading=$('location-selection').querySelector('h3');
  if(heading){
    heading.tabIndex=-1;
    heading.focus({preventScroll:true});
    heading.scrollIntoView({block:'start'});
  }
}
function showCuratedOffer(record){
  const title=curatedTitle(record);
  const lead={
    id:'shared-'+record.id,curatedId:record.id,name:title,address:record.address,source:record.sourceUrl,
    monthly:record.monthly,sf:record.sf,inventoryEvidence:record,
    evidence:curatedLabel(record)+' · recheck '+record.recheckOn,
    leaseDetails:{
      unit:record.unit,source:record.sourceUrl,terms:record.terms,cafeUse:record.cafeUse,
      date:record.observedOn,availability:curatedLabel(record)
    }
  };
  if(record.precision==='entrance')lead.capture={pin:record.pin.slice()};
  const sourceTypes={
    firsthand:['Reported for rent','First-hand report','A contributor reported that this unit was for rent.'],
    sign:['For-rent sign observed','Dated sign observation','A contributor observed a rental sign at this storefront.'],
    advertised:['Advertised for lease','Listing advertisement','The linked listing advertised this unit for lease.'],
    confirmed:['Availability confirmed','Direct confirmation','An authorized contact confirmed availability for this unit on the recorded date.']
  };
  const [status,sourceType,description]=sourceTypes[record.evidenceType];
  const dateFormat=new Intl.DateTimeFormat('en-US',{month:'short',day:'numeric',year:'numeric',timeZone:'UTC'});
  const date=value=>'<time datetime="'+esc(value)+'">'+dateFormat.format(new Date(value+'T00:00:00Z'))+'</time>';
  const heading=`<section class="card location-summary">
    <h3>${esc(record.address)}</h3>
    <p class="location-unit">${esc(record.unit)} · ${record.precision==='entrance'?'Entrance pin':'Approximate address pin'}</p>
    <div class="location-availability"><strong>${status}</strong><span>Recheck ${date(record.recheckOn)}</span></div>
    <details class="location-source"><summary>View source</summary>
      <div class="source-body"><h4>${sourceType}</h4><p>${description}</p>
        <dl><div><dt>Evidence date</dt><dd>${date(record.observedOn)}</dd></div>
          <div><dt>Source checked</dt><dd>${date(record.checkedOn)}</dd></div></dl>
        <a href="${esc(record.sourceUrl)}" target="_blank" rel="noreferrer">Open original source (new tab)</a>
      </div>
    </details>${curatedEvidenceDetails(record)}</section>`;
  showLocationReview(lead,heading);
}

function showLocationReview(lead,heading,pin=null){
  const target=$('location-selection');
  target.innerHTML=heading+(lead.googlePlaceId?'<p class="meta">No listing details recorded for this location.</p><button data-new-storefront>Add listing details</button>':leaseReviewPanel(lead))+propertyEvidencePanel(lead);
  if(lead.id&&!lead.googlePlaceId){
    const scenario=document.createElement('button');scenario.textContent='Sales & rent scenario';
    scenario.onclick=()=>{if(!window.cafeOpportunities?.openStorefront(lead))$('status').textContent='This tab cannot add another storefront scenario. Existing drafts are preserved.';};
    target.append(scenario);
  }
  const record=lead.curatedId&&curatedStorefronts.active().find(item=>item.id===lead.curatedId);
  const map=$('browse-map');
  let host=map?.parentElement.querySelector('.listing-snapshot-host');
  if(map&&!host){host=document.createElement('div');host.className='listing-snapshot-host';map.before(host);}
  window.googleLocationTools?.addSnapshot(host||target,pin||record?.pin||frontagePin(lead).coords||propertyEvidencePin(lead),lead);
  return target;
}

const atlanticOptions=[
  {unit:'600 sq ft division',sf:600,monthly:7000},
  {unit:'1,200 sq ft division',sf:1200,monthly:10000},
  {unit:'Whole space · 1,800 sq ft',sf:1800,monthly:14000}
];
let atlanticReviewPin=null;
function reviewAtlanticOption(index=0,pin=atlanticReviewPin){
  selectedPrivateId=null;
  selectedCuratedId=null;
  const choice=atlanticOptions[index];
  const address='199 Atlantic Avenue';
  const listing='https://tristatecr.com/properties/199-atlantic-avenue-brooklyn-ny-11201-zdjLd2i3cEzYu92cUwVy';
  const datedSource='https://www.propertyshark.com/cre/commercial-property/us/ny/brooklyn/600-1-800-sf-199-atlantic-avenue-prime-brooklyn-retail-office-with-heavy-foot-vehicle-traffic-for-lease/';
  const terms='Modified gross. Additional charges on request.';
  const lead={
    id:'review-atlantic-'+choice.sf,name:address+' · '+choice.unit,address,snapshotAddress:address+', Brooklyn, NY 11201',
    source:listing,
    reviewOnly:true,evidence:'Private listing review · Syndicated listing updated 2026-11-24 · Broker terms checked 2026-11-29',sf:choice.sf,monthly:choice.monthly,
    leaseDetails:{
      unit:choice.unit,source:listing,basis:'Source-reported',date:'2026-11-24',terms,
      availability:'Advertised. Separate availability unconfirmed.',cafeUse:'Unconfirmed'
    }
  };
  const options=atlanticOptions.map((item,i)=>'<option value="'+i+'"'+(i===index?' selected':'')+'>'+esc(item.unit)+' · '+money(item.monthly)+'/month</option>').join('');
  const heading='<section class="card"><h3>'+address+'</h3><p>Private listing review · Division availability and café use unconfirmed.</p><p><a href="'+datedSource+'" rel="noreferrer" target="_blank">Syndicated listing updated November 24, 2026</a> · Broker terms checked November 29, 2026.</p><label>Listing option<select data-atlantic-option>'+options+'</select></label></section>';
  const target=showLocationReview(lead,heading,pin);
  const select=target.querySelector('[data-atlantic-option]');
  select.onchange=()=>{
    reviewAtlanticOption(Number(select.value));
    target.querySelector('[data-atlantic-option]').focus({preventScroll:true});
  };
}
// Places selections use the same review and snapshot path as listing selections.
// Unrecorded Google content is displayed transiently and never auto-saved as a lead.
function selectGoogleLocation({address,pin,placeId}){
  const matches=window.googleLocationTools.matchesAddress;
  if(matches('199 Atlantic Avenue, Brooklyn, NY 11201',address)){
    atlanticReviewPin=pin;
    const option=Number($('location-selection')?.querySelector('[data-atlantic-option]')?.value)||0;
    reviewAtlanticOption(option,pin);return;
  }
  const near=point=>point&&Math.hypot((point[0]-pin[0])*84500,(point[1]-pin[1])*111100)<150;
  const offers=curatedStorefronts.active().filter(item=>matches(item.address,address)&&near(item.pin));
  if(offers.length===1){selectedCuratedId=offers[0].id;selectedPrivateId=null;showCuratedOffer(offers[0]);return;}
  const candidates=[...new Map([...all(),...catalog].filter(lead=>lead.kind==='Storefronts'&&lead.id!=='mex').map(lead=>[lead.id,lead])).values()]
    .filter(lead=>matches(lead.address||lead.capture?.address||lead.name,address)&&near(frontagePin(lead).coords||propertyEvidencePin(lead)));
  selectedCuratedId=null;
  if(candidates.length===1){
    const lead=candidates[0];selectedPrivateId=lead.id;
    showLocationReview(lead,'<section class="card"><h3>'+esc(lead.name)+'</h3><p>'+esc(lead.evidence||'Your recorded listing')+'</p></section>',frontagePin(lead).coords||propertyEvidencePin(lead)||pin);
  }else{
    selectedPrivateId=null;
    const lead={id:'google-place-'+placeId,name:address,address,googlePlaceId:placeId,capture:{pin}};
    showLocationReview(lead,'<section class="card"><h3>'+esc(address)+'</h3><p>Search result · listing availability unconfirmed.</p></section>',pin);
  }
}
// Only place markers for leads with an entrance, capture, visit or parcel pin.
function renderScoutLocations(cards){
  const offers=curatedStorefronts.active();
  const leads=all().filter(lead=>lead.kind==='Storefronts' && lead.id!=='mex');
  const pins=new Map(leads.map(lead=>[lead.id,frontagePin(lead).coords||propertyEvidencePin(lead)]));
  cards.innerHTML='<div class="locations-panel"><section class="location-search-card" aria-labelledby="locations-title">'+
    '<h2 id="locations-title">Investigate a location</h2><p class="meta">Look up a Brooklyn address or choose its position on the map.</p>'+
    (investigationBlock?'<p class="location-context">Near '+esc(corridorLabel(investigationBlock))+'</p>':'')+
    '<form id="spot-search"><label for="spot-address">Address or tax lot</label><div class="location-search-row"><input id="spot-address" name="address" required maxlength="140" placeholder="e.g. 199 Atlantic Avenue"><button class="primary">Review location</button></div></form>'+
    '<button type="button" id="spot-pin" aria-pressed="false">Choose a pin on the map</button><p id="spot-pin-hint" class="meta" role="status" hidden>Tap the map to choose a location.</p></section>'+
    '<div id="location-selection" aria-live="polite"></div>'+
    '<section class="location-collection" aria-labelledby="your-locations-title"><div class="locations-section-heading"><h3 id="your-locations-title">Your locations <span class="location-count">'+leads.length+'</span></h3><button data-new-storefront>Add a location</button></div>'+
    (leads.length?leads.map(lead=>'<article class="location-row"><button class="choose-location" data-location-id="'+esc(lead.id)+'">'+esc(lead.name)+'</button><small>'+esc(lead.area||'Area unknown')+' · '+(pins.get(lead.id)?'Mapped':'Pin needed')+'</small></article>').join(''):
      '<p class="location-empty">Keep places you spot on a walk here, with photos, notes and listing details.</p>')+
    '<div class="locations-secondary">'+routeButton('Manage and compare leads','Storefronts')+'</div></section>'+
    '<section class="location-collection shared-locations" aria-labelledby="shared-locations-title"><div class="locations-section-heading"><h3 id="shared-locations-title">Shared listings <span class="location-count">'+offers.length+'</span></h3></div>'+
    (offers.length?offers.map(curatedRow).join(''):'<p class="location-empty">No current shared listings are recorded. You can still investigate any address above.</p>')+'</section>'+
    '<details class="location-reference"><summary>Listing to review · 199 Atlantic Avenue</summary><p class="meta">Compare the recorded space options and source details. Current availability needs confirmation.</p><button type="button" id="review-atlantic">Review listing · 199 Atlantic Avenue</button></details></div>';
  const map=browseMap;
  const markers=L.layerGroup().addTo(map);
  function select(lead){
    selectedPrivateId=lead.id;
    selectedCuratedId=null;
    const pin=pins.get(lead.id);
    const street=pin&&nearestBrooklynBlock(pin,journeyOptions());
    rentScenario.chooseCandidate(street?.id,lead.id);
    cards.querySelectorAll('[data-location-id]').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.locationId===lead.id)));
    if(pin)map.setView([pin[1],pin[0]],16,{animate:false});
    const selected=$('scenario-form').elements.candidate.selectedOptions[0];
    const hint=selected?.value?'Rent comparison uses the nearby stretch '+selected.textContent+'.':'Choose the candidate street stretch in the calculator below.';
    showLocationReview(lead,'<section class="card"><h3>'+esc(lead.name)+'</h3><p>'+esc(hint)+'</p><button data-assess="'+esc(lead.id)+'">Assess storefront</button></section>');
  }

  const icon=L.divIcon({className:'storefront-pin',html:'<span aria-hidden="true">S</span>',iconSize:[30,30],iconAnchor:[15,15]});
  for(const lead of leads){
    const pin=pins.get(lead.id);
    if(!pin)continue;
    const latlng=[pin[1],pin[0]];

    L.marker(latlng,{icon,title:lead.name,alt:lead.name}).addTo(markers).bindTooltip(esc(lead.name)).on('click',()=>select(lead));
  }
  for(const record of offers){
    const point=[record.pin[1],record.pin[0]];

    L.marker(point,{title:curatedTitle(record),icon}).addTo(markers).bindTooltip(esc(curatedTitle(record))).on('click',()=>openCuratedLocation(record.id));
  }
  $('review-atlantic').onclick=()=>{
    reviewAtlanticOption();
    $('location-selection').scrollIntoView({block:'nearest'});
  };
  const form=$('spot-search'),pinButton=$('spot-pin');
  const inspect=(address,pin)=>{
    selectedPrivateId=null;
    selectedCuratedId=null;
    const spot={id:address?'spot-address-'+address.trim().toLowerCase():'spot-pin-'+pin.join(','),name:address||'Selected map pin',address};
    if(pin)spot.capture={pin};
    const target=showLocationReview(spot,'<section class="card"><h3>'+esc(spot.name)+'</h3></section>');
    target.scrollIntoView({block:'nearest'});
    target.querySelector('input')?.focus({preventScroll:true});
  };
  form.onsubmit=event=>{
    event.preventDefault();
    const value=form.elements.address.value.trim();
    if(value)inspect(value,null);
  };
  function setPinMode(active){
    pinButton.setAttribute('aria-pressed',String(active));
    $('spot-pin-hint').hidden=!active;
  }
  pinButton.onclick=()=>{
    const active=pinButton.getAttribute('aria-pressed')!=='true';setPinMode(active);
    if(active)map.getContainer().scrollIntoView({block:'center'});
  };
  const choosePin=event=>{
    if(pinButton.getAttribute('aria-pressed')!=='true')return;
    if(event.target.closest('.leaflet-control, .gm-control-active, .gmnoprint, .explorer-map-key'))return;
    // In explicit pin mode, a marker is also a map location; keep map controls clickable.
    if(event.target.closest('button, a, [role="button"]') &&
      !event.target.closest('.leaflet-marker-icon, .block-pin, .storefront-pin, .listing-pin'))return;
    setPinMode(false);
    event.preventDefault();
    event.stopImmediatePropagation();
    const point=map.mouseEventToLatLng(event);
    map.setView(point,16,{animate:false});
    inspect('',[point.lng,point.lat]);
  };
  const container=map.getContainer();
  container.addEventListener('click',choosePin,true);
  removeStorefrontLayer=()=>{container.removeEventListener('click',choosePin,true);markers.remove()};

  const chosen=offers.find(record=>record.id===selectedCuratedId);
  if(chosen){
    const street=nearestBrooklynBlock(chosen.pin,journeyOptions());
    rentScenario.chooseCandidate(street?.id);
    map.setView([chosen.pin[1],chosen.pin[0]],16,{animate:false});
    showCuratedOffer(chosen);
  }else{
    selectedCuratedId=null;
    const prior=leads.find(lead=>lead.id===selectedPrivateId)||catalog.find(lead=>lead.id===selectedPrivateId);
    if(prior)select(prior);
    else if(investigationBlock){
      const block=investigationBlock;
      investigationBlock=null;
      map.setView([block.pin[1],block.pin[0]],16,{animate:false});
      rentScenario.chooseCandidate(block.id);
    }
  }
  for(const button of cards.querySelectorAll('[data-location-id]')){
    button.onclick=()=>select(leads.find(lead=>lead.id===button.dataset.locationId));
  }
}

// Re-evaluate displayed records when the New York calendar date changes during a visit.
let lastInventoryDay;
function refreshDatedInventory(){
  const day=new Intl.DateTimeFormat('en-US',{timeZone:'America/New_York'}).format(new Date());
  const changed=lastInventoryDay && day!==lastInventoryDay;
  lastInventoryDay=day;
  if(changed && ['Locations','Block detail','Discovery','Listing leads','Listing detail'].includes(view))render();
}
refreshDatedInventory();
setInterval(refreshDatedInventory,30000);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)refreshDatedInventory()});

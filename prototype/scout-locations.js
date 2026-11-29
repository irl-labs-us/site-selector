let selectedCuratedId=null;

function curatedTitle(record){
  return record.address+' · '+record.unit;
}
function curatedLabel(record){
  if(record.evidenceType==='firsthand')return 'Reported for rent · first-hand report '+record.observedOn;
  return record.evidenceType==='sign'?'Sign observed '+record.observedOn:'Advertised for lease';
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
  navigate('Locations');
  $('location-selection').scrollIntoView({block:'nearest'});
}
function showCuratedOffer(record){
  const target=$('location-selection');
  const title=curatedTitle(record);
  const lead={id:'shared-'+record.id,name:title,address:record.address,source:record.sourceUrl};
  target.innerHTML='<section class="card"><h3>'+esc(title)+'</h3><p>'+esc(curatedLabel(record))+' · '+(record.precision==='entrance'?'Entrance pin':'Approximate address pin')+'</p><p>Source checked '+esc(record.checkedOn)+' · Recheck '+esc(record.recheckOn)+'</p><a target="_blank" rel="noreferrer" href="'+esc(record.sourceUrl)+'">View source</a> <button type="button" data-copy-offer>Save for comparison</button></section>'+propertyEvidencePanel(lead);
  target.querySelector('[data-copy-offer]').onclick=()=>{
    if(!curatedStorefronts.active().some(item=>item.id===record.id)){render();return}
    let copy=s.leads.find(item=>item.curatedId===record.id);
    if(!copy){
      copy={...lead,id:'user-'+crypto.randomUUID(),curatedId:record.id,kind:'Storefronts',area:'Brooklyn',evidence:'Saved '+curatedLabel(record)+' · source checked '+record.checkedOn+' · recheck '+record.recheckOn};
      s.leads.push(copy);
      if(record.precision==='entrance'){
        s.modelPins??={};
        s.modelPins[copy.id]=record.pin.slice();
      }
      persist();
    }
    afterStorefrontLeadSaved(copy);
  };
}
// Only place markers for leads with an entrance, capture, visit or parcel pin.
function renderScoutLocations(cards){
  const offers=curatedStorefronts.active();
  const leads=all().filter(lead=>lead.kind==='Storefronts' && lead.id!=='mex');
  const pins=new Map(leads.map(lead=>[lead.id,frontagePin(lead).coords||propertyEvidencePin(lead)]));
  cards.innerHTML='<div class="browse-layout location-layout"><section class="block-list"><h2>Curated storefronts</h2>'+ (offers.length?offers.map(curatedRow).join(''):'<p>No current permissioned offers. You can still look up a Brooklyn address.</p>')+
    '<form id="spot-search"><label>Investigate a location<input name="address" required maxlength="140" placeholder="Brooklyn address or tax lot"></label><button>Review location</button></form><button type="button" id="spot-pin" aria-pressed="false">Choose a pin on the map</button><div class="list-heading"><h2>Your locations</h2><button class="primary" data-new-storefront>Add a location</button></div>'+
    leads.map(lead=>'<article class="location-row"><button class="choose-location" data-location-id="'+esc(lead.id)+'">'+esc(lead.name)+'</button><small>'+esc(lead.area||'Area unknown')+' · '+(pins.get(lead.id)?'Mapped':'Pin needed')+'</small></article>').join('')+
    routeButton('Manage and compare leads','Storefronts')+'</section><section class="browse-map"><div id="browse-map" aria-label="Map of storefront locations"></div></section></div><div id="location-selection" aria-live="polite"></div>';
  browseMap=L.map($('browse-map')).setView([40.65,-73.95],12);
  const map=browseMap;
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{
    maxZoom:19,attribution:'© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
  }).addTo(map);
  function select(lead){
    selectedCuratedId=null;
    const pin=pins.get(lead.id);
    const street=pin&&nearestBrooklynBlock(pin,journeyOptions());
    rentScenario.chooseCandidate(street?.id);
    cards.querySelectorAll('[data-location-id]').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.locationId===lead.id)));
    if(pin)map.setView([pin[1],pin[0]],16,{animate:false});
    const selected=$('scenario-form').elements.candidate.selectedOptions[0];
    const hint=selected?.value?'Rent comparison uses the nearby stretch '+selected.textContent+'.':'Choose the candidate street stretch in the calculator below.';
    $('location-selection').innerHTML='<section class="card"><h3>'+esc(lead.name)+'</h3><p>'+esc(hint)+'</p><button data-assess="'+esc(lead.id)+'">Assess storefront</button></section>';
  }
  const bounds=[];
  const icon=L.divIcon({className:'storefront-pin',html:'<span aria-hidden="true">S</span>',iconSize:[30,30],iconAnchor:[15,15]});
  for(const lead of leads){
    const pin=pins.get(lead.id);
    if(!pin)continue;
    const latlng=[pin[1],pin[0]];
    bounds.push(latlng);
    L.marker(latlng,{icon,title:lead.name,alt:lead.name}).addTo(map).bindTooltip(esc(lead.name)).on('click',()=>select(lead));
  }
  for(const record of offers){
    const point=[record.pin[1],record.pin[0]];
    bounds.push(point);
    L.marker(point,{title:curatedTitle(record),icon}).addTo(map).bindTooltip(esc(curatedTitle(record))).on('click',()=>openCuratedLocation(record.id));
  }
  const form=$('spot-search'),pinButton=$('spot-pin');
  const inspect=(address,pin)=>{
    selectedCuratedId=null;
    const spot={id:'spot-'+crypto.randomUUID(),name:address||'Selected map pin',address};
    if(pin)spot.capture={pin};
    const target=$('location-selection');
    target.innerHTML=propertyEvidencePanel(spot);
    target.scrollIntoView({block:'nearest'});
    target.querySelector('input')?.focus({preventScroll:true});
  };
  form.onsubmit=event=>{
    event.preventDefault();
    const value=form.elements.address.value.trim();
    if(value)inspect(value,null);
  };
  pinButton.onclick=()=>pinButton.setAttribute('aria-pressed',String(pinButton.getAttribute('aria-pressed')!=='true'));
  map.on('click',event=>{
    if(pinButton.getAttribute('aria-pressed')!=='true')return;
    pinButton.setAttribute('aria-pressed','false');
    inspect('',[event.latlng.lng,event.latlng.lat]);
  });
  if(bounds.length)map.fitBounds(bounds,{padding:[32,32],maxZoom:15,animate:false});
  const chosen=offers.find(record=>record.id===selectedCuratedId);
  if(chosen){
    const street=nearestBrooklynBlock(chosen.pin,journeyOptions());
    rentScenario.chooseCandidate(street?.id);
    map.setView([chosen.pin[1],chosen.pin[0]],16,{animate:false});
    showCuratedOffer(chosen);
  }else selectedCuratedId=null;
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
  if(changed && (view==='Locations'||view==='Block detail'))render();
}
refreshDatedInventory();
setInterval(refreshDatedInventory,30000);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)refreshDatedInventory()});

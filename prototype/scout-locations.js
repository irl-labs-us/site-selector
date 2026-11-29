// Only place markers for leads with an entrance, capture, visit or parcel pin.
function renderScoutLocations(cards){
  const leads=all().filter(lead=>lead.kind==='Storefronts');
  const pins=new Map(leads.map(lead=>[lead.id,frontagePin(lead).coords||propertyEvidencePin(lead)]));
  cards.innerHTML='<div class="browse-layout location-layout"><section class="block-list"><div class="list-heading"><h2>Your locations</h2><button class="primary" data-new-storefront>Add a location</button></div>'+
    leads.map(lead=>'<article class="location-row"><button class="choose-location" data-location-id="'+esc(lead.id)+'">'+esc(lead.name)+'</button><small>'+esc(lead.area||'Area unknown')+' · '+(pins.get(lead.id)?'Mapped':'Pin needed')+'</small></article>').join('')+
    routeButton('Manage and compare leads','Storefronts')+'</section><section class="browse-map"><div id="browse-map" aria-label="Map of storefront locations"></div></section></div><div id="location-selection" aria-live="polite"></div>';
  browseMap=L.map($('browse-map')).setView([40.65,-73.95],12);
  const map=browseMap;
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{
    maxZoom:19,attribution:'© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
  }).addTo(map);
  function select(lead){
    const pin=pins.get(lead.id);
    const street=pin&&nearestBrooklynBlock(pin,journeyOptions());
    rentScenario.chooseCandidate(street?.id,lead.id);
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
  if(bounds.length)map.fitBounds(bounds,{padding:[32,32],maxZoom:15,animate:false});
  for(const button of cards.querySelectorAll('[data-location-id]')){
    button.onclick=()=>select(leads.find(lead=>lead.id===button.dataset.locationId));
  }
}

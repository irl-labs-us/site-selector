// Loaded only by the explicit local research preview. Records remain in memory, never shared inventory.
(() => {
  let rows=[],enabled=true,layer=null,observedMap=null,loading=true,error='';
  const escape=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const directions=row=>'https://www.google.com/maps/dir/?api=1&destination='+encodeURIComponent(row.address+', Brooklyn, NY');
  const title=row=>row.address+' · '+row.unit;
  function queueItems(){
    return rows.map(row=>({id:row.id,name:title(row),monthly:null,sf:null,pin:row.location.pin,origin:'research',evidenceStatus:'research',research:row,
      evidence:'Lead to research · '+(row.needsRecheck?'Needs recheck · ':'')+'Availability unconfirmed · Source checked '+row.checkedOn,
      lead:{id:row.id,name:title(row),kind:'Storefronts',address:row.address,area:row.neighborhood,source:row.sources[0]?.url||'',monthly:null,sf:null,
        evidence:'Lead to research · availability unconfirmed · Source checked '+row.checkedOn,
        leaseDetails:{unit:row.unit,date:row.checkedOn,source:row.sources[0]?.url||'',availability:'Lead to research; direct availability confirmation not recorded'}}}));
  }
  function details(row){
    return '<article class="card local-research-unit"><small>Research only · '+(row.needsRecheck?'Needs recheck':'Availability unconfirmed')+'</small><h3>'+escape(title(row))+'</h3>'+
      '<p>Source checked '+escape(row.checkedOn)+' · Direct confirmation not recorded · Recheck '+escape(row.recheckOn)+'.</p>'+
      '<p>'+ (row.location.pin?'Approximate '+escape(row.location.precision)+' point. Entrance and unit location unverified.':'No reliable point matched. Use the address to check the location.')+'</p>'+
      (row.holdReason?'<p><strong>Held for review:</strong> Verify unit terms and suitability.</p>':'')+
      '<details><summary>Advertised facts and sources</summary>'+(row.holdReason?'<p>'+escape(row.holdReason)+'</p>':'')+'<ul>'+row.facts.map(f=>'<li>'+escape(f.label)+': '+escape(f.value)+' · '+escape(f.scope)+'</li>').join('')+'</ul><p>'+row.sources.map(s=>'<a href="'+escape(s.url)+'" target="_blank" rel="noreferrer">'+escape(s.label)+'</a>').join(' · ')+'</p>'+
      (row.location.pin?'<p>Location match: '+escape(row.location.matchedAddress)+' · '+escape(row.location.vintage)+
        (row.location.sourceUrl?' · <a href="'+escape(row.location.sourceUrl)+'" target="_blank" rel="noreferrer">Location source</a>':'')+'</p>':'')+'</details>'+
      '<div class="actions">'+(window.areaExplorer?.saveButton(row.id,title(row))||'')+'<button data-inspect-research="'+escape(row.id)+'">Inspect property</button><a href="'+directions(row)+'" target="_blank" rel="noreferrer">Directions by address</a></div></article>';
  }
  function inspect(id){
    const row=rows.find(row=>row.id===id);if(!row)return;
    const lead={id:'local-'+row.id,name:title(row),address:row.address,source:row.sources[0]?.url||'',monthly:null,sf:null,
      evidence:'Research only · source checked '+row.checkedOn+' · availability unconfirmed',
      leaseDetails:{unit:row.unit,date:row.checkedOn,source:row.sources[0]?.url||'',availability:'Research only; direct availability confirmation not recorded'}};
    navigate('Locations');
    const target=showLocationReview(lead,details(row),row.location.pin);
    target.scrollIntoView({block:'start'});
  }
  function revealMap(){
    const map=document.getElementById('browse-map');
    if(map && !map.getClientRects().length)document.querySelector('button[data-explorer-mode]')?.click();
    return map;
  }
  function select(id,nearby=null){
    const row=rows.find(row=>row.id===id);if(!row)return;
    revealMap();
    document.querySelector('.local-research-preview')?.remove();
    const preview=document.createElement('div');preview.className='listing-preview local-research-preview';
    // Same-address suites share a point, but remain separate selectable records.
    const units=nearby||rows.filter(other=>other.address===row.address);
    preview.innerHTML='<button data-close-research>Close research details</button>'+units.map(details).join('');
    document.getElementById('browse-map').after(preview);
    const list=document.querySelector('#local-research-controls details');if(list)list.open=false;
    if(row.location.pin)browseMap.setView([row.location.pin[1],row.location.pin[0]],17,{animate:false});
    preview.scrollIntoView({block:'nearest'});
  }
  function render(){
    if(layer){layer.remove();layer=null;}
    let controls=document.getElementById('local-research-controls');
    const active=typeof view!=='undefined' && ['Discovery','Listing leads'].includes(view) && typeof browseMap!=='undefined' && browseMap;
    if(!active){if(controls)controls.hidden=true;document.querySelector('.local-research-preview')?.remove();document.querySelector('.local-research-map-key')?.remove();return;}
    if(!controls){controls=document.createElement('section');controls.id='local-research-controls';controls.className='local-research-controls';}
    const queue=document.querySelector('.explorer-listings');
    if(!queue){if(controls)controls.hidden=true;return;}
    queue.querySelector('.research-queue-filter').after(controls);controls.hidden=false;
    const mapped=rows.filter(row=>row.location.pin),unmapped=rows.filter(row=>!row.location.pin);
    controls.innerHTML='<label><input type="checkbox" id="show-local-research"'+(enabled?' checked':'')+'> Research-only location overlay</label>'+
      '<p class="meta" role="status">'+(loading?'Loading local research…':error?escape(error):mapped.length+' mapped unit leads · '+unmapped.length+' unplaced. R pins are approximate; availability is unconfirmed. This overlay is independent of listing rent/area filters.')+'</p>'+
      (!loading&&!error?'<button data-zoom-research>Zoom to research locations</button><details><summary>All research units ('+rows.length+')</summary><ul>'+rows.map(row=>'<li><button data-open-research="'+escape(row.id)+'">'+escape(title(row))+'<small>'+ (row.location.pin?'Approximate parcel location':'Location not mapped')+'</small></button></li>').join('')+'</ul></details>':'');
    controls.querySelector('input').onchange=event=>{enabled=event.target.checked;document.querySelector('.local-research-preview')?.remove();render();};
    const zoom=controls.querySelector('[data-zoom-research]');
    if(zoom)zoom.onclick=()=>{const map=revealMap();if(mapped.length)browseMap.fitBounds(mapped.map(row=>[row.location.pin[1],row.location.pin[0]]),{padding:[35,35],maxZoom:15,animate:false});map?.scrollIntoView({block:'nearest'});};
    document.querySelector('.local-research-map-key')?.remove();
    if(!enabled)return;
    const key=document.createElement('div');key.className='local-research-map-key';key.innerHTML='<strong>Research only</strong><br>Approx. · unconfirmed';document.getElementById('browse-map').append(key);
    if(observedMap!==browseMap){
      if(observedMap)observedMap.off?.('zoomend',render);
      observedMap=browseMap;observedMap.on('zoomend',render);
    }
    layer=L.layerGroup().addTo(browseMap);
    const groups=[];
    for(const row of mapped){
      const point=browseMap.latLngToContainerPoint([row.location.pin[1],row.location.pin[0]]);
      const group=groups.find(group=>Math.abs(group.point.x-point.x)<72 && Math.abs(group.point.y-point.y)<44);
      if(group)group.rows.push(row);else groups.push({point,rows:[row]});
    }
    for(const group of groups){
      const row=group.rows[0],n=group.rows.length,label='Research only: '+row.address+' · '+n+' unit'+(n===1?'':'s');
      L.marker([row.location.pin[1],row.location.pin[0]],{title:label,zIndexOffset:1000,icon:L.divIcon({className:'local-research-pin',
        html:'<button aria-label="'+escape(label)+'">R'+(n>1?' · '+n:'')+'</button>',iconSize:[64,40],iconAnchor:[32,20]})})
        .addTo(layer).on('click',()=>select(row.id,group.rows));
    }
  }
  document.addEventListener('click',event=>{
    const button=event.target.closest('button');if(!button)return;
    if(button.hasAttribute('data-close-research'))button.closest('.local-research-preview').remove();
    if(button.dataset.openResearch)select(button.dataset.openResearch);
    if(button.dataset.inspectResearch)inspect(button.dataset.inspectResearch);
  });
  const ready=fetch('/api/local-research',{credentials:'omit'}).then(response=>{
    if(!response.ok)throw Error('Local research could not be loaded. The map and shared inventory remain available.');
    return response.json();
  }).then(data=>{
    if(!Array.isArray(data.records))throw Error('Local research data is unavailable. The map remains usable.');
    rows=data.records;
  }).catch(failure=>{error=failure.message;}).finally(()=>{
    loading=false;window.render();
    if(new URLSearchParams(location.search).get('research')==='1')document.querySelector('[data-zoom-research]')?.click();
  });
  window.localResearch={render,ready,queueItems,details};render();
})();

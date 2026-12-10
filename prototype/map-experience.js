// Approved Map First experience. Uses the existing explorer, Leaflet, saved blocks and public sources.
const mapExperience = (() => {
  const M=mapDiscoveryModel, areas=neighborhoodBoundaries.features;
  let previousView=null,toolsObserver=null,observedTools=null;
  function observeToolbar(active){
    const toolbar=active?document.getElementById('block-search-toolbar'):null;
    if(toolbar===observedTools)return;
    toolsObserver?.disconnect();toolsObserver=null;observedTools=toolbar;
    if(toolbar&&typeof ResizeObserver!=='undefined'){
      toolsObserver=new ResizeObserver(()=>{document.body.style.setProperty('--workspace-tools-height',toolbar.getBoundingClientRect().height+'px');});
      toolsObserver.observe(toolbar);
    }
  }
  const locate=M.index(areas), membership=new Map();
  const traffic=M.histogram(cafeBlocks.rows.map(r=>r[cafeModel.field.inputs][cafeModel.input.weekdayTrafficContext]));
  let selected=null,expanded=false,returnFocus=null,records=new Map(),busy=false,areaLayer=null,areaMap=null,areaKey=null;
  const config=()=>areaExplorer.snapshot().settings;
  const areaNames=ids=>ids.map(id=>areas.find(f=>f.id===id)?.name).filter(Boolean);
  const neighborhoodsFor=b=>{if(!membership.has(b.id))membership.set(b.id,locate(b.pin));return membership.get(b.id)};
  const matchesNeighborhood=(pin,ids=config().neighborhoods)=>!ids.length||locate(pin).some(id=>ids.includes(id));
  const state=b=>{if(!records.has(b.id))records.set(b.id,{parcels:[],selected:new Map(),message:'',queried:false});return records.get(b.id)};
  const h=esc;
  function summaryMetrics(b){
    const values=b.cafe.inputs,at=name=>values[cafeModel.input[name]];
    const metrics=[['Weekday ped/hr','weekdayTrafficContext','count'],['Weekend ped/hr','weekendTrafficContext','count'],['Area median income','incomeMedianD5','money'],['Subway walk','transitWalkMinutesContext','minutes']];
    return '<dl class="block-summary-metrics">'+metrics.map(([label,name,kind])=>'<div><dt>'+label+'</dt><dd>'+h(cafeInputValue(at(name),kind))+'</dd></div>').join('')+'</dl><small class="block-summary-context">Traffic modeled · 8–9 a.m.</small>';
  }
  function cards(r){
    return displayedRadiusRecommendations(r).map(b=>'<article class="radius-card map-result" data-block-id="'+h(b.id)+'"><small>#'+num(r.recommendations.indexOf(b)+1)+(r.adjusted?' · Adjusted':'')+'</small><h4><button class="block-title" data-open-block="'+h(b.id)+'">'+h(b.name)+'</button></h4><p>'+h(b.bounds.join(' to '))+'</p>'+summaryMetrics(b)+'<div class="workspace-actions"><button class="primary" data-open-block="'+h(b.id)+'">Before you visit</button><button data-watch="'+h(savedBlockId(b)||b.id)+'" aria-pressed="'+!!savedBlockId(b)+'">'+(savedBlockId(b)?'Saved':'Save')+'</button></div></article>').join('');
  }
  function afterRender(){
    if(busy)return;busy=true;
    try{
      const active=view==='Discovery'||view==='Listing leads';
      const workspace=active||view==='Shortlist';
      document.body.classList.toggle('workspace-shell',workspace);
      document.body.classList.toggle('map-first',active);
      if(workspace&&previousView!==view)window.scrollTo?.(0,0);
      previousView=view;observeToolbar(active);
      if(view==='Shortlist')$('crumbs').hidden=true;
      document.body.classList.toggle('map-saved',view==='Shortlist');
      const persistentTabs=document.querySelector('.scout-tabs');if(persistentTabs&&persistentTabs.parentElement!==document.querySelector('main'))document.querySelector('main').append(persistentTabs);
      if(persistentTabs){persistentTabs.hidden=!(active||view==='Shortlist');persistentTabs.onclick=e=>handleJourney(e);}
      document.body.classList.toggle('map-list-open',active&&(view==='Listing leads'||config().mode==='list'));
      if(!active){document.getElementById('block-visit-drawer')?.remove();$('map-lead-dialog')?.close();window.mapRecommendations?.afterRender();return;}
      if(view==='Discovery')document.querySelector('.block-list>.explorer-listings')?.remove();
      const menu=document.querySelector('.app-tools>div');
      if(menu&&!menu.querySelector('[data-map-tools]'))menu.insertAdjacentHTML('beforeend','<div data-map-tools><button data-route="Locations">Check an address</button><button data-new-storefront>Add a storefront</button><button data-reset-search="all">Reset map search</button></div>');
      if(selected)selected=radiusSearch.result?.blocks.find(b=>b.id===selected.id)||null;
      if(!selected)$('block-visit-drawer')?.remove();
      const c=config(),count=radiusSearch.result?.count||0;
      const label=c.neighborhoods.length?areaNames(c.neighborhoods).join(' + '):c.mapBounds?'Selected map area':radiusSearch.center?.label||'Brooklyn';
      $('choose-area').innerHTML='<span aria-hidden="true">⌕</span><span><strong>'+h(label)+'</strong><small>'+(cafeModel.adjusted(radiusSearch.cafeWeights)?'Adjusted ranking':'Café model order')+' · '+(c.block?'Selected block':c.band==='all'?'All blocks':{'top10':'Top 10%','top20':'Top 20%','top50':'Top 50%'}[c.band])+' · '+num(count)+' blocks</small></span>';
      const n=c.neighborhoods.length+(c.presence.length?1:0)+(c.band!=='all'?1:0)+(c.minTraffic!==''?1:0)+(c.maxRent!==''?1:0);
      $('open-filters').innerHTML='<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M3 6h6m4 0h8M3 12h11m4 0h3M3 18h3m4 0h11"/><circle cx="11" cy="6" r="2"/><circle cx="16" cy="12" r="2"/><circle cx="8" cy="18" r="2"/></svg><span class="sr-only">Filters and ranking</span>'+(n?'<sup>'+n+'</sup>':'');
      $('open-filters').setAttribute('aria-label','Filters and ranking'+(n?', '+n+' active':''));
      $('open-filters').onclick=openFilters;
      document.querySelectorAll('.explorer-map-key').forEach(x=>x.remove());
      const tabs=document.querySelector('.scout-tabs');tabs?.querySelector('[data-route="Listing leads"]')?.remove();if(tabs&&!tabs.querySelector('[data-route="Shortlist"]'))tabs.insertAdjacentHTML('beforeend','<button data-route="Shortlist">Saved places</button>');
      tabs?.querySelector('[data-show-listing-leads]')?.replaceChildren(document.createTextNode('Listing leads'));
      const heading=document.querySelector('.block-list .list-heading');if(heading){heading.querySelector('h3').textContent=num(count)+' blocks';heading.querySelector('p').textContent=cafeModel.adjusted(radiusSearch.cafeWeights)?'Your adjusted order':'Café model order';}
      const leads=document.querySelector('.explorer-listings'),leadTitle=leads?.querySelector(':scope>h3');if(leadTitle){const n=leads.querySelector('.queue-counts')?.textContent.trim()||'';leadTitle.textContent='Listing leads'+(n?' · '+n.replace(' matching',''):'');}
      drawAreas();
      const map=document.querySelector('.browse-map');
      if(map){
        let layers=$('map-layers');if(!layers){layers=document.createElement('details');layers.id='map-layers';layers.innerHTML='<summary>Layers</summary><div><label><input type="checkbox" data-map-listing-layer> Listing leads</label><small>Recorded leads · availability unverified</small><button data-map-open-lead-list>View lead list</button></div>';map.append(layers);}
        layers.querySelector('[data-map-listing-layer]').checked=!!c.showLeads;
        if($('map-lead-dialog')?.open)renderLeadList();
        if(!map.querySelector('#ranked-list-toggle'))map.insertAdjacentHTML('beforeend','<button id="ranked-list-toggle" class="primary" data-map-list></button>');
        const toggle=$('ranked-list-toggle');toggle.textContent=c.mode==='list'?'Show map':'Ranked list · '+num(count);
        toggle.setAttribute('aria-expanded',String(c.mode==='list'));
        const list=document.querySelector('.block-list');list?.setAttribute('aria-label','Ranked blocks');
        if(list&&!list.querySelector('[data-map-list-close]'))list.insertAdjacentHTML('afterbegin','<button class="map-list-close" data-map-list-close>Show map ↓</button>');
        if(selected&&view==='Discovery')drawDrawer();
      }
      window.mapRecommendations?.afterRender();
    } finally{busy=false;}
  }
  function renderLeadList(){const d=$('map-lead-dialog'),focus=document.activeElement?.hasAttribute('data-show-research');d.querySelector('.map-lead-content').innerHTML=areaExplorer.listingsHTML({heading:false});if(focus)d.querySelector('[data-show-research]')?.focus();}
  function openLeadList(){let d=$('map-lead-dialog');if(!d){d=document.createElement('dialog');d.id='map-lead-dialog';d.setAttribute('aria-labelledby','map-lead-title');d.innerHTML='<div class="dialog-heading"><h3 id="map-lead-title">Listing leads</h3><button data-map-close-lead-list aria-label="Close listing leads">×</button></div><div class="map-lead-content"></div>';document.body.append(d);}renderLeadList();if(!d.open)d.showModal();}
  function drawAreas(){
    if(!browseMap)return;const ids=config().neighborhoods,key=ids.join('|');
    if(areaMap===browseMap&&areaKey===key)return;areaLayer?.remove();areaMap=browseMap;areaKey=key;
    if(ids.length)areaLayer=L.geoJSON({type:'FeatureCollection',features:areas.filter(a=>ids.includes(a.id)).map(a=>({type:'Feature',properties:{name:a.name},geometry:a.geometry}))},{style:()=>({color:'#b4541f',weight:2,fillOpacity:.04,interactive:false})}).addTo(browseMap);
  }
  function filterInfo(label,title,body){
    return '<details class="map-filter-info"><summary aria-label="'+h(title+' for '+label)+'">'+title+'</summary><div>'+body+'</div></details>';
  }
  function filterHTML(c,w){
    const checked=(a,v)=>a.includes(v)?' checked':'';
    const details=(label,body)=>filterInfo(label,'Details','<p>'+body+'</p>');
    return '<fieldset><legend>Café on the block</legend><div class="map-choices">'+[['none','No listed café'],['unclear','Unclear'],['listed','Café listed']].map(([v,l])=>'<label><input type="checkbox" name="presence" value="'+v+'"'+checked(c.presence,v)+'>'+l+'</label>').join('')+'</div>'+filterInfo('Café on the block','Source','<p>Select any that matter. Matches any selected option; no selection includes all. Catalogue records do not confirm current operation.</p><p>'+h(cafeBlocks.meta.sources.split(';')[0])+'.'+'</p><a href="licenses/NOTICE.txt" target="_blank" rel="noreferrer">Sources and licenses</a>')+'</fieldset>'+
      '<fieldset><legend>Blocks to show</legend><div class="map-choices">'+[['top10','Top 10%'],['top20','Top 20%'],['top50','Top 50%'],['all','All blocks']].map(([v,l])=>'<label><input type="radio" name="band" value="'+v+'"'+(c.band===v?' checked':'')+'>'+l+'</label>').join('')+'</div>'+details('Blocks to show','Of blocks matching this search, in the current ranking order.')+'</fieldset>'+
      '<fieldset><legend>Neighborhoods</legend><details class="map-neighborhoods"><summary>'+(c.neighborhoods.length?h(areaNames(c.neighborhoods).join(', ')):'All Brooklyn neighborhoods')+'</summary><label for="neighborhood-search">Find a neighborhood</label><input id="neighborhood-search" type="search" placeholder="Search neighborhoods"><div class="map-neighborhood-options">'+[...areas].sort((a,b)=>a.name.localeCompare(b.name)).map(a=>'<label data-neighborhood-name="'+h(a.name.toLowerCase())+'"><input type="checkbox" name="neighborhood" value="'+a.id+'"'+checked(c.neighborhoods,a.id)+'>'+h(a.name)+'</label>').join('')+'</div></details>'+filterInfo('Neighborhoods','Source','<p>NYC Planning 2020 NTAs. A block matches when its midpoint is inside a selected boundary. City boundaries approximate neighborhood names; a block on a boundary can match both.</p><a href="'+h(neighborhoodBoundaries.meta.source)+'" target="_blank" rel="noreferrer">NYC Planning boundaries</a>')+'</fieldset>'+
      '<fieldset><legend>Modeled weekday pedestrians per hour</legend><div class="map-range-heading"><small>8–9 a.m. · minimum</small><output id="map-traffic-value">'+(c.minTraffic!==''?h(c.minTraffic)+'+':'Any')+'</output></div>'+histogramHTML(c.minTraffic)+
      '<input id="map-min-traffic" type="range" min="0" max="'+traffic.max+'" step="10" value="'+(c.minTraffic||0)+'" aria-label="Minimum modeled weekday pedestrians per hour"><div class="range-ends"><span>0</span><span>'+num(traffic.max)+'</span></div><p class="map-traffic-reference">Average <strong>'+num(traffic.mean)+'/hr</strong> · median '+num(traffic.median)+'/hr</p>'+filterInfo('Modeled weekday pedestrians per hour','Source','<p>'+num(traffic.n)+' Brooklyn block faces · '+traffic.missing+' missing · 50-person bins. Export '+h(cafeBlocks.meta.generated)+'. NYCWalks 2018–19 weekday 8–9 a.m. model, not live counts. Full snapshot distribution; filters change results, not this reference chart.</p>')+'</fieldset>'+
      '<fieldset><legend>Monthly base rent limit</legend><label class="map-rent-input"><span>$</span><input id="map-rent-limit" aria-label="Maximum monthly base rent" type="number" min="0" step="any" placeholder="No limit" value="'+h(c.maxRent)+'"><span>/ month</span></label><label><input id="map-unknown-rent" type="checkbox"'+(c.includeUnknownRent?' checked':'')+'> Include undisclosed rent</label>'+details('Monthly base rent limit','Optional. Excludes occupancy extras. With undisclosed rent excluded, blocks need a recorded lead within the limit; nearby leads are not verified openings. Rent comes from recorded listing leads, whose sources are available with each lead.')+'</fieldset>'+
      '<details class="map-more-filters"><summary>More filters</summary>'+[['minIncome','Minimum household income ($)','Area household income, not a forecast of café sales.'],['minArea','Minimum indoor area (sq ft)','Uses recorded floor area; unknown areas follow the Include unknown floor area choice.'],['maxArea','Maximum indoor area (sq ft)','Uses recorded floor area; unknown areas follow the Include unknown floor area choice.']].map(([k,l,explanation])=>'<div class="map-extra-filter"><label>'+l+'<input type="number" min="0" step="any" data-map-extra="'+k+'" value="'+h(c[k])+'"></label>'+details(l,explanation)+'</div>').join('')+'<div class="map-extra-filter"><label><input id="map-unknown-area" type="checkbox"'+(c.includeUnknownArea?' checked':'')+'> Include unknown floor area</label>'+details('Include unknown floor area','Missing floor area does not establish that a storefront fits your space requirements.')+'</div><div class="map-extra-filter"><label><input id="map-saved-only" type="checkbox"'+(c.interestsOnly?' checked':'')+'> Saved blocks only</label>'+details('Saved blocks only','Show blocks saved in your workspace.')+'</div><div class="map-extra-filter"><label><input id="map-with-lead" type="checkbox"'+(c.withLead?' checked':'')+'> Blocks with recorded leads</label>'+details('Blocks with recorded leads','Recorded leads do not confirm current availability. Source evidence status remains '+h(c.evidence)+'. Missing evidence does not establish fit.')+'</div></details>'+
      '<details class="map-ranking"><summary>Adjust ranking <small>'+(cafeModel.adjusted(w)?'Customized':'Model default')+'</small></summary>'+details('Adjust ranking','All 1× restores the café model. Higher weights change the order, not which evidence is true. This is not a revenue forecast.')+cafeModel.groups.map(g=>'<label>'+h(cafeModel.groupLabels[g])+'<select data-map-weight="'+g+'">'+[0,.25,.5,.75,1,1.25,1.5,1.75,2].map(v=>'<option value="'+v+'"'+(w[g]===v?' selected':'')+'>'+(v===0?'Off':v+'×')+'</option>').join('')+'</select></label>').join('')+'<button type="button" data-map-restore-weights>Restore model order</button></details><p id="map-filter-error" role="alert"></p>';
  }
  function histogramHTML(min){
    return '<div id="map-histogram" class="map-histogram" role="img" aria-label="Modeled weekday morning pedestrian distribution. Average '+num(traffic.mean)+' per hour, median '+num(traffic.median)+'.">'+traffic.bins.map((n,i)=>'<i data-bin-end="'+((i+1)*traffic.width)+'" title="'+(i*traffic.width)+'–'+((i+1)*traffic.width)+': '+n+' block faces" style="height:'+(n?Math.max(2,n/Math.max(...traffic.bins)*100):0)+'%;opacity:'+((i+1)*traffic.width>Number(min||0)?1:.22)+'"></i>').join('')+'<span class="map-average" style="left:'+(traffic.mean/traffic.max*100)+'%"></span></div>';
  }
  function openFilters(){
    const dialog=$('filter-dialog'),form=$('filter-form');let original=config();
    $('filter-title').textContent='Filters & priorities';
    const fill=(c,w)=>{$('filter-fields').innerHTML=filterHTML(c,w);$('filter-fields').dataset.panel='';window.mapRecommendations?.filters();};
    fill(original,radiusSearch.cafeWeights);
    form.querySelector('.filter-footer').innerHTML='<button type="button" id="map-reset">Reset</button><output id="map-filter-count" aria-live="polite"></output><button class="primary">Show blocks</button>';
    form.oninput=form.onchange=()=>{
      const range=$('map-min-traffic');$('map-traffic-value').textContent=+range.value?range.value+'+':'Any';
      document.querySelectorAll('[data-bin-end]').forEach(x=>x.style.opacity=Number(x.dataset.binEnd)>+range.value?'1':'.22');
      const q=$('neighborhood-search').value.toLowerCase();document.querySelectorAll('[data-neighborhood-name]').forEach(x=>x.hidden=!x.dataset.neighborhoodName.includes(q));
      preview();
    };
    $('filter-fields').onclick=e=>{if(e.target.closest('[data-map-restore-weights]')){form.querySelectorAll('[data-map-weight]').forEach(x=>x.value='1');preview();}};
    $('filter-fields').oninput=$('filter-fields').onchange=null;
    function draft(){
      const c={...original,neighborhoods:[...form.querySelectorAll('[name=neighborhood]:checked')].map(x=>x.value),areas:[],presence:[...form.querySelectorAll('[name=presence]:checked')].map(x=>x.value),band:form.querySelector('[name=band]:checked').value,minTraffic:+$('map-min-traffic').value?$('map-min-traffic').value:'',maxRent:$('map-rent-limit').value,includeUnknownRent:$('map-unknown-rent').checked,includeUnknownArea:$('map-unknown-area').checked,interestsOnly:$('map-saved-only').checked,withLead:$('map-with-lead').checked,block:null};
      for(const x of form.querySelectorAll('[data-map-extra]'))c[x.dataset.mapExtra]=x.value;
      if(c.neighborhoods.length)c.mapBounds=null;
      listingSearch.filters(c);
      return c;
    }
    function weights(){return Object.fromEntries([...form.querySelectorAll('[data-map-weight]')].map(x=>[x.dataset.mapWeight,Number(x.value)]));}
    function preview(){
      try{const c=draft(),n=areaExplorer.previewMapFilters(c,weights()).length;
        $('map-filter-count').textContent=window.mapRecommendations?num(mapRecommendations.filterCount(c,weights()))+' recommended':num(n)+' café-model blocks';$('map-filter-error').textContent='';
      }catch(e){$('map-filter-error').textContent=e.message;$('map-filter-count').textContent='Check filters';}
    }
    form.onsubmit=e=>{e.preventDefault();if(!form.reportValidity())return;try{const c=draft();selected=null;const fit=c.neighborhoods.join('|')!==original.neighborhoods.join('|');if(c.neighborhoods.length){radiusSearch.center=null;if(fit)c.mapView=null;}dialog.close();areaExplorer.applyMapFilters(c,weights());if(fit&&c.neighborhoods.length){const coords=areas.filter(a=>c.neighborhoods.includes(a.id)).flatMap(a=>a.geometry.coordinates.flat(2)).map(p=>[p[1],p[0]]);browseMap?.fitBounds(coords,{padding:[80,30],animate:false});areaExplorer.captureViewport();areaExplorer.save();requestAnimationFrame(()=>{if($('search-map-area'))$('search-map-area').hidden=true;});}}catch(error){$('map-filter-error').textContent=error.message;}};
    $('map-reset').onclick=()=>{original={...original,areas:[],neighborhoods:[],presence:[],band:'top10',bandScopeVersion:2,minTraffic:'',minIncome:'',maxRent:'',minArea:'',maxArea:'',includeUnknownRent:true,includeUnknownArea:true,interestsOnly:false,withLead:false,evidence:'any'};fill(original,cafeModel.defaults());preview();};
    preview();dialog.showModal();
  }
  // Existing listing associations are proximity/census-group matches, never confirmed frontage.
  const nearLead=(i,b)=>i.record?i.group===b.geoid:i.lead?.capture?.corridor===corridorLabel(b)||(i.pin&&M.distanceToLine(i.pin,b.cafe.line)<=250);
  function inspect(b){
    selected=b;expanded=false;returnFocus=document.activeElement;
    if(view!=='Discovery')navigate('Discovery');
    drawDrawer();
    $('block-visit-drawer')?.querySelector('[data-map-expand]')?.focus({preventScroll:true});
  }
  function drawDrawer(){
    const map=document.querySelector('.browse-map');if(!map||!selected)return;
    let drawer=$('block-visit-drawer');if(!drawer){drawer=document.createElement('section');drawer.id='block-visit-drawer';map.append(drawer);}
    const b=selected,st=state(b),saved=savedBlockId(b);
    const prior=drawer.dataset.block===b.id?{scroll:drawer.querySelector('.visit-scroll')?.scrollTop||0,address:drawer.querySelector('#visit-address')?.value||'',details:new Map([...drawer.querySelectorAll('.visit-scroll details')].map(d=>[d.querySelector('summary')?.textContent,d.open]))}:null;drawer.dataset.block=b.id;
    drawer.className=expanded?'visit-drawer expanded':'visit-drawer';drawer.setAttribute('aria-label','Block preview: '+b.name);
    drawer.innerHTML='<div class="visit-heading"><div><small>'+'Brooklyn '+(radiusSearch.result?.adjusted?'adjusted':'model')+' rank '+num(b.cafe.rank)+' · '+h(cafeBandLabel(b))+'</small><h2>'+h(b.name)+'</h2><p>'+h(b.bounds.join(' to '))+'</p></div><button data-map-dismiss aria-label="Close block preview">×</button></div>'+
      (expanded?'<div class="visit-scroll"><h3 tabindex="-1">Before you visit</h3>'+visitHTML(b,st)+'</div>':'<p class="block-summary-neighborhood">'+h(areaNames(neighborhoodsFor(b)).join(' / '))+'</p>'+summaryMetrics(b))+
      '<div class="visit-actions"><button class="primary" data-map-expand>'+(expanded?'Collapse':'Before you visit')+'</button><button data-watch="'+h(saved||b.id)+'" aria-pressed="'+!!saved+'">'+(saved?'Saved':'Save')+'</button></div>';
    window.mapRecommendations?.afterDrawer();
    if(prior){const scroll=drawer.querySelector('.visit-scroll');if(scroll)scroll.scrollTop=prior.scroll;const address=drawer.querySelector('#visit-address');if(address)address.value=prior.address;drawer.querySelectorAll('.visit-scroll details').forEach(d=>{const key=d.querySelector('summary')?.textContent;if(prior.details.has(key))d.open=prior.details.get(key);});}
  }
  function visitHTML(b,st){
    const leads=areaExplorer.matchingListings([b],{blockScope:true});
    const businesses=(typeof brooklynPlaces==='undefined'?[]:placesAtBlock(b.pin)).filter(x=>M.distanceToLine([x.place.lon,x.place.lat],b.cafe.line)<=75).slice(0,20);
    return '<details><summary>Rating and source context</summary><p>'+h(cafeSentence(b))+'</p><p>Ranked commercial block face, not both sides of every street. Model export '+h(cafeBlocks.meta.generated)+'.</p></details>'+
      '<details open><summary>Spaces & leasing leads <span>'+leads.length+' nearby</span></summary><p class="meta">Recorded nearby or census-area associations; exact frontage and current availability require checking.</p>'+(leads.length?leads.slice(0,10).map(i=>'<div class="visit-row"><button data-explorer-listing="'+h(i.id)+'">'+h(i.name)+'</button><small>'+(i.monthly==null?'Rent undisclosed':money(i.monthly)+'/month base')+' · '+h(i.evidence)+'</small></div>').join(''):'<p>No matching leads recorded. This does not establish that no spaces are available.</p>')+'<button data-capture-on-block="'+h(b.id)+'">Add a storefront you found</button></details>'+
      '<details open><summary>Businesses recorded</summary>'+cafeListHTML(b)+'<details><summary>'+businesses.length+' nearby place records'+(businesses.length===20?' (first 20)':'')+'</summary><p class="meta">Within 75 m of this line · Overture '+h(brooklynPlaces.release)+'. Not confirmed frontage or current operation.</p><ul>'+businesses.map(x=>'<li>'+h(x.place.name)+' · '+h(x.place.category.replaceAll('_',' '))+'</li>').join('')+'</ul></details></details>'+
      '<section class="visit-parcels"><h4>Records for selected parcels</h4><p class="meta">Confirm parcels to inspect complaints, permits, food-service records and deed history. Candidate points alone do not establish frontage or complete coverage.</p><button data-map-find-parcels'+(st.loading?' disabled':'')+'>'+(st.loading?'Finding parcel candidates…':st.queried?'Refresh parcel candidates':'Find parcel candidates')+'</button><p role="status">'+h(st.message)+'</p>'+
      (st.parcels.length?'<details open><summary>Candidate parcels ('+st.parcels.length+')</summary><p class="meta">PLUTO primary addresses on this street within 80 m of the line. Corner-addressed parcels can be missing; points may be across the street or behind the frontage. Confirm against the parcel map.</p>'+st.parcels.map(p=>'<div class="visit-row"><strong>'+h(p.address||'Address not recorded')+'</strong><small>BBL '+h(String(Number(p.bbl)))+'</small><a href="https://zola.planning.nyc.gov/l/lot/3/'+Number(p.block)+'/'+Number(p.lot)+'" target="_blank" rel="noreferrer">View parcel map</a> <button data-map-parcel="'+h(String(Number(p.bbl)))+'"'+(st.selected.has(String(Number(p.bbl)))?' disabled':'')+'>'+(st.selected.has(String(Number(p.bbl)))?'Included':'Include this parcel')+'</button></div>').join('')+'</details>':'')+
      '<form id="visit-address-form"><label for="visit-address">Check another frontage address or Brooklyn BBL</label><div class="visit-address"><input id="visit-address" required maxlength="160" placeholder="Street number and name"><button>Find parcel</button></div></form><p class="meta">'+st.selected.size+' parcel(s) selected · block coverage incomplete. Public records are not unit-level availability.</p>'+
      [...st.selected.values()].map(p=>parcelHTML(p)).join('')+'</section>'+
      '<details><summary>Model inputs</summary>'+cafeInputRows(b)+'</details>'+
      (window.cafeSetup?.snapshot().address?'<button data-owner-scenario="'+h(b.id)+'">Compare with my café worksheet</button>':'')+'<p><a href="licenses/NOTICE.txt" target="_blank">Sources and licenses</a></p>';
  }
  function parcelHTML(item){
    const p=item.parcel;
    return '<details class="visit-parcel" open><summary>'+h(p.address||p.bbl)+'</summary><p class="meta">BBL '+h(String(Number(p.bbl)))+' · '+(item.checked?'checked '+h(new Date(item.checked).toLocaleString('en-US',{timeZone:'America/New_York'}))+' New York':'Not checked')+' · PLUTO '+h(p.version||'version not supplied')+'</p>'+(!item.confirmed?'<p>Confirm this is a relevant frontage parcel before loading records.</p><button data-map-confirm="'+h(String(Number(p.bbl)))+'">Confirm parcel and check records</button>':item.loading?'<p role="status">Checking public sources…</p>':['requests','jobs','permits','restaurants','deeds'].filter(k=>item.reports?.[k]).map(k=>{const v=item.reports[k];return '<details><summary>'+h({requests:'311 reported conditions',jobs:'DOB filings',permits:'Issued permits',restaurants:'Food-service inspection records',deeds:'Deed history'}[k])+(item.failures?.includes(k)?' · unavailable':'')+'</summary>'+v+'</details>';}).join('')+'<button data-map-recheck="'+h(String(Number(p.bbl)))+'">Recheck records</button>')+'<p class="meta">'+h(item.message||'')+'</p><small>Parcel-wide records. 311 reports are not confirmed violations; permits do not establish a business opening. Food-service inspections do not provide a complete tenant history.</small><p>'+blockParcelEvidence.buildingSources()+'</p><button data-map-remove-parcel="'+h(String(Number(p.bbl)))+'">Remove parcel</button></details>';
  }
  async function findParcels(){
    const b=selected,st=state(b);if(st.loading)return;st.loading=true;st.message='Querying NYC PLUTO…';drawDrawer();
    try{
      const line=b.cafe.line,x=line.map(p=>p[0]),y=line.map(p=>p[1]);
      const street=blockParcelEvidence.normalizeAddress('1 '+b.name).split(' ').slice(1).join(' ');
      const rows=await blockParcelEvidence.get(blockParcelEvidence.ids.parcel,{select:'bbl,address,block,lot,latitude,longitude,version',where:"borough='BK' and longitude between "+(Math.min(...x)-.0015)+' and '+(Math.max(...x)+.0015)+' and latitude between '+(Math.min(...y)-.0011)+' and '+(Math.max(...y)+.0011),order:'bbl',limit:251});
      st.parcels=[...new Map(rows.filter(p=>blockParcelEvidence.normalizeAddress(p.address||'').split(' ').slice(1).join(' ')===street&&/^3\d{9}$/.test(String(Number(p.bbl)))&&Number.isFinite(Number(p.longitude))&&Number.isFinite(Number(p.latitude))&&M.distanceToLine([Number(p.longitude),Number(p.latitude)],line)<=80).map(p=>[String(Number(p.bbl)),p])).values()];
      st.queried=true;st.message='PLUTO checked '+new Date().toLocaleString('en-US',{timeZone:'America/New_York'})+' New York'+'. '+(rows.length===251?'Candidate query capped at 251; some may be missing. ':'')+'Review candidates; coverage is incomplete.';
    }catch(error){st.message='Parcel lookup unavailable. '+(error.name==='AbortError'?'The source timed out.':error.message)+' Try again or enter a confirmed address.';}
    finally{st.loading=false;if(selected?.id===b.id&&expanded)drawDrawer();}
  }
  async function checkParcel(id){
    const b=selected,st=state(b),item=st.selected.get(id);if(!item||item.loading)return;
    item.confirmed=true;item.loading=true;item.reports={};item.failures=[];item.checked=null;item.message='';drawDrawer();
    const today=blockParcelEvidence.ymdNY();
    // Two source calls at a time. A failed source remains visible; successful sources survive it.
    const keys=['requests','jobs','permits','restaurants','deeds'];
    async function worker(){while(keys.length){const k=keys.shift();try{item.reports[k]=await blockParcelEvidence.detailReport(k,item.parcel,today);}catch{item.failures.push(k);item.reports[k]='<p>Lookup unavailable. Retry or open the source; this is not zero records.</p>';}}}
    await Promise.all([worker(),worker()]);item.loading=false;item.checked=new Date().toISOString();item.message=item.failures.length?item.failures.length+' sources unavailable.':'Five source queries responded; limited records shown, not an exhaustive history.';
    if(selected?.id===b.id&&st.selected.get(id)===item&&expanded)drawDrawer();
  }
  document.addEventListener('pointerdown',e=>{
    const layers=$('map-layers');if(layers?.open&&!e.target.closest('#map-layers'))layers.open=false;
  },true);
  document.addEventListener('click',e=>{
    const t=e.target.closest('button');if(!t)return;
    if(t.hasAttribute('data-map-open-lead-list')){openLeadList();return;}
    if(t.hasAttribute('data-map-close-lead-list')){$('map-lead-dialog')?.close();return;}
    if(t.dataset.explorerListing&&t.closest('#map-lead-dialog'))$('map-lead-dialog').close();
    if(t.closest('[data-map-tools]')&&(t.dataset.route||t.hasAttribute('data-new-storefront'))){e.preventDefault();e.stopImmediatePropagation();document.querySelector('.app-tools').open=false;handleJourney(e);return;}
    if(t.id==='choose-area'){e.preventDefault();e.stopImmediatePropagation();$('neighborhood-choices')?.remove();$('suggested-areas')?.replaceChildren();const suggested=$('suggested-areas');if(suggested){const p=suggested.previousElementSibling;if(p?.tagName==='P'){p.hidden=true;if(p.previousElementSibling?.tagName==='H4')p.previousElementSibling.hidden=true;}}const d=$('location-dialog');if(!d.querySelector('[data-map-neighborhood-search]'))d.insertAdjacentHTML('beforeend','<button data-map-neighborhood-search>Choose neighborhood boundaries</button><button data-map-all-brooklyn>Explore all Brooklyn</button>');d.showModal();return;}
    if(t.hasAttribute('data-map-neighborhood-search')){$('location-dialog').close();openFilters();return;}
    if(t.hasAttribute('data-map-all-brooklyn')){$('location-dialog').close();areaExplorer.resetArea();radiusSearch.center=null;areaExplorer.refresh();return;}
    if(t.dataset.openBlock){const b=lookupBrooklynBlock(t.dataset.openBlock,journeyOptions());if(b?.cafe){e.preventDefault();e.stopImmediatePropagation();inspect(b);if(t.textContent==='Before you visit'){expanded=true;drawDrawer();$('block-visit-drawer')?.querySelector('h3')?.focus({preventScroll:true});}}return;}
    if(t.hasAttribute('data-map-list')||t.hasAttribute('data-map-list-close')){e.preventDefault();e.stopImmediatePropagation();areaExplorer.applyMapFilters({mode:config().mode==='list'?'map':'list'},radiusSearch.cafeWeights);return;}
    if(t.hasAttribute('data-map-dismiss')){selected=null;$('block-visit-drawer')?.remove();(returnFocus?.isConnected?returnFocus:$('open-filters'))?.focus({preventScroll:true});return;}
    if(t.hasAttribute('data-map-expand')){expanded=!expanded;drawDrawer();$('block-visit-drawer').querySelector(expanded?'h3':'[data-map-expand]')?.focus({preventScroll:true});return;}
    if(t.hasAttribute('data-map-find-parcels')){findParcels();return;}
    if(t.dataset.mapParcel){const st=state(selected),p=st.parcels.find(p=>String(Number(p.bbl))===t.dataset.mapParcel);if(p&&st.selected.size<10){st.selected.set(t.dataset.mapParcel,{parcel:p,confirmed:false});drawDrawer();}else{st.message='Select up to ten parcels per block research session.';drawDrawer();}return;}
    if(t.dataset.mapConfirm||t.dataset.mapRecheck){checkParcel(t.dataset.mapConfirm||t.dataset.mapRecheck);return;}
    if(t.dataset.mapRemoveParcel){state(selected).selected.delete(t.dataset.mapRemoveParcel);drawDrawer();return;}
  },true);
  document.addEventListener('submit',async e=>{
    if(e.target.id==='location-search'){const q=$('area-query').value.trim().toLowerCase(),matched=areas.filter(a=>a.name.toLowerCase()===q||a.name.toLowerCase().split(/[-()]/).map(x=>x.trim()).includes(q));if(matched.length){e.preventDefault();e.stopImmediatePropagation();selected=null;areaExplorer.resetArea();radiusSearch.center=null;$('location-dialog').close();areaExplorer.applyMapFilters({neighborhoods:matched.map(a=>a.id),mode:'map',mapView:null},radiusSearch.cafeWeights);}return;}
    if(e.target.id!=='visit-address-form')return;e.preventDefault();
    const b=selected,st=state(b),value=$('visit-address').value;st.message='Finding address parcel…';
    try{const p=await blockParcelEvidence.matchParcel(value);if(!p)throw Error('No exact parcel matched. Check the address or use its Brooklyn BBL.');
      if(st.selected.size>=10&&!st.selected.has(String(Number(p.bbl))))throw Error('Select up to ten parcels at a time.');
      if(!st.selected.has(String(Number(p.bbl))))st.selected.set(String(Number(p.bbl)),{parcel:p,confirmed:false});st.message='Review the matched parcel address and map before confirming; this address was not automatically tied to the frontage.';
    }catch(error){st.message=error.message;}
    if(selected?.id===b.id)drawDrawer();
  },true);
  document.addEventListener('change',e=>{if(e.target.hasAttribute('data-map-listing-layer'))areaExplorer.setLeadLayer(e.target.checked);});
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&$('map-layers')?.open){$('map-layers').open=false;$('map-layers').querySelector('summary')?.focus();return;}if(e.key==='Escape'&&selected&&!document.querySelector('dialog[open]')){selected=null;$('block-visit-drawer')?.remove();returnFocus?.isConnected&&returnFocus.focus();}});
  return {dismiss:()=>{selected=null;window.mapRecommendations?.dismiss();$('block-visit-drawer')?.remove();},afterRender,cards,inspect,neighborhoodsFor,matchesNeighborhood,traffic};
})();
window.mapExperience=mapExperience;
areaExplorer.refresh();

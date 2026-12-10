// Native map lifecycle integration. No profile/scenario storage of its own.
(() => {
  'use strict';
  const M=window.mapRecommendationsModel,h=esc;
  let enabled=true,layer=null,attachedMap=null,selectedId=null,snapshot=null,projection=null,listClosePending=false,framedId=null,ended=false;
  let modelBlocks=[],rankingSource=null,comparisonSignature='',drawnKey=null,renderer=null,rendererMap=null,listLimit=20;
  const settings=()=>areaExplorer.snapshot().settings;
  function selection(result,c=settings(),weights=radiusSearch.cafeWeights){
    const blocks=areaExplorer.previewMapFilters({...c,block:null},weights);
    return M.shortlist(result,blocks);
  }
  function refreshData(){
    snapshot=window.cafeOpportunities.mapSnapshot();
    rankingSource=radiusSearch.result;
    modelBlocks=areaExplorer.previewMapFilters({...settings(),block:null},radiusSearch.cafeWeights);
    projection=snapshot?M.shortlist(snapshot.result,modelBlocks):{groups:[],contextGroups:[],rows:[],unassessed:0};
    const signature=projection.rows.map(r=>r.candidate.id+':'+r.signature+':'+r.score).join('|');
    if(signature!==comparisonSignature)listLimit=20;
    comparisonSignature=signature;
  }
  function renderList(){
    const list=document.querySelector('.block-list');if(!list)return;
    const byId=new Map(modelBlocks.map(b=>[b.id,b]));
    const groups=[...projection.groups.map(g=>g.rows),...projection.contextGroups];
    let remaining=listLimit;
    list.setAttribute('aria-label','Your recommendations');
    list.innerHTML='<button class="map-list-close" data-map-list-close>Show map ↓</button><div class="list-heading"><h3>Your recommendations</h3><p>'+projection.rows.length+' stretches · café-model shortlist, ordered by your priorities</p></div>'+groups.map(group=>{
      const shown=group.slice(0,Math.max(0,remaining));remaining-=shown.length;if(!shown.length)return '';
      const label=group[0].assessed.length?'Based on '+group[0].assessed.map(g=>window.cafeSetupModel.goals[g][0]).join(' · '):'Priorities still to assess · café-model order';
      return '<section class="owner-result-group"><p class="owner-priority-line">'+h(label)+'</p>'+shown.map(row=>{
        const b=byId.get(row.candidate.id),saved=savedBlockId(b);
        return '<article class="radius-card map-result" data-block-id="'+h(b.id)+'"><h4><button class="block-title" data-open-block="'+h(b.id)+'">'+h(b.name)+'</button></h4><p>'+h(b.bounds.join(' to '))+'</p><div class="workspace-actions"><button class="primary" data-open-block="'+h(b.id)+'">Details</button><button data-watch="'+h(saved||b.id)+'" aria-pressed="'+!!saved+'">'+(saved?'Saved':'Save')+'</button></div></article>';
      }).join('')+'</section>';
    }).join('')+(!projection.rows.length?'<p>No stretches match these filters. Try widening the search in Filters & priorities.</p>':'')+
      (projection.rows.length>listLimit?'<button data-owner-more>Show more recommendations</button><p class="owner-priority-line">Showing '+listLimit+' of '+projection.rows.length+'</p>':'');
  }
  function render(){
    if(ended)return;
    if(view!=='Discovery'){document.body.classList.remove('owner-model-hidden');layer?.remove();layer=null;return;}
    refreshData();
    const caption=document.querySelector('#choose-area small');if(caption)caption.textContent=projection.rows.length+' suggested stretches';
    $('open-filters')?.setAttribute('aria-label','Filters & priorities');
    $('ranked-list-toggle')?.remove();
    $('browse-map')?.setAttribute('aria-label','Your recommended street stretches');
    renderList();
    if(selectedId&&!$('block-visit-drawer')){const b=cafeModel.block(selectedId,radiusSearch.cafeWeights);if(b)mapExperience.inspect(b);}
    const layers=$('map-layers');
    if(layers&&!layers.querySelector('[data-owner-recommendations]')){
      layers.querySelector('div').insertAdjacentHTML('afterbegin','<label><input type="checkbox" data-owner-recommendations> Your recommendations</label><button data-map-list>View recommendations</button>');
    }
    const input=document.querySelector('[data-owner-recommendations]');if(input)input.checked=enabled;
    drawLayer();
    decorateDrawer();
  }
  function drawLayer(){
    if(ended||view!=='Discovery'||!browseMap)return;
    document.body.classList.toggle('owner-model-hidden',true);
    if(rankingSource!==radiusSearch.result||!projection)refreshData();
    const key=comparisonSignature+';'+enabled+';'+selectedId;
    // Panning/zooming does not change membership. Let the map clip the complete
    // geometry, rather than dropping stretches by their midpoint at the edge.
    if(layer&&attachedMap===browseMap&&drawnKey===key)return;
    if(rendererMap!==browseMap){renderer=typeof L.svg==='function'?L.svg({padding:.3}):null;rendererMap=browseMap;}
    const next=L.layerGroup();
    const byId=new Map(modelBlocks.map(b=>[b.id,b]));
    (enabled?projection.rows:[]).forEach(row=>{
      const b=byId.get(row.candidate.id),selected=b.id===selectedId;
      L.polyline(b.cafe.line.map(([lon,lat])=>[lat,lon]),{color:selected?'#ba4a00':'#245f98',weight:selected?8:5,opacity:1,renderer})
        .on('click',event=>{L.DomEvent.stopPropagation(event);mapExperience.inspect(b);}).addTo(next);
    });
    next.addTo(browseMap);
    layer?.remove();layer=next;attachedMap=browseMap;drawnKey=key;
    if(cafeLineLayer){cafeLineLayer.remove();cafeLineLayer=null;}
  }
  function recommendationHTML(b){
    const row=snapshot?.result.rows.find(r=>r.candidate.id===b.id),p=snapshot?.profile;
    if(!row||!p)return '';
    const x=M.explain(row,p,window.cafeSetupModel.goals),c=M.cafeStatus(b);
    const goals=p.order.filter(g=>p.goals.includes(g)).map(g=>window.cafeSetupModel.goals[g][0]);
    const used=x.drivers.slice(0,2).map(d=>{
      const customerSignals=p.customers.filter(k=>Number.isFinite(row.raw[k]));
      const label=d.goal==='sales'?'Morning activity':d.goal==='customers'?'Customer signals':d.label;
      const note=d.goal==='sales'?num(d.value)+' modeled pedestrians/hr':
        d.goal==='profit'?money(d.value)+'/month in your reviewed scenario':
        d.goal==='risk'?num(d.value*100)+'% break-even cushion':
        d.goal==='customers'?customerSignals.map(k=>num(row.raw[k])+' '+({residents:'nearby households',workers:'nearby jobs',weekend:'modeled weekend pedestrians/hr'}[k]||k)).join('; '):'';
      return '<li><strong>'+h(label)+':</strong> '+h(note)+'</li>';
    }).join('');
    const recommended=projection?.rows.some(r=>r.candidate.id===b.id);
    const heading=$('block-visit-drawer')?.querySelector('.visit-heading small');if(heading)heading.remove();
    const unknownLabels={profit:'profit',sales:'morning activity',risk:'financial risk',customers:'customer fit',staffing:'staffing',space:'space fit'};
    const pending=x.unknown.map(g=>unknownLabels[g.goal]||g.label);
    const expanded=$('block-visit-drawer')?.classList.contains('expanded');
    return '<div class="owner-recommendation-summary"><h3>Why this stretch</h3><ul>'+
      (used||'<li>Your selected priorities do not have enough evidence to rank this stretch.</li>')+'</ul>'+
      (!recommended?'<small>Outside your current recommendations.</small>':'')+
      (expanded?'<p class="owner-cafe-line"><strong>'+h(c.label)+'</strong> · '+h(c.detail)+'</p>'+
      '<small>Current café operation unconfirmed.</small>'+
      '<p class="owner-unknown-line"><strong>Still to check:</strong> '+h([...pending,'availability','rent','current foot traffic'].join(', '))+'.</p>'+
      '<details><summary>Recommendation evidence</summary><p>'+h(cafeRankLine(b))+'. Resemblance to streets with cafés; not a forecast of success.</p>'+
      '<p>Priorities: '+h(goals.join(' · ')||'None selected')+'.</p><ul>'+x.drivers.map(d=>'<li>'+h(d.label)+': '+num(d.share*100)+'% of this evidence group’s comparison.</li>').join('')+'</ul>'+
      '<p>The café model sets the shortlist; your priorities order stretches with comparable evidence. Missing priorities stay unassessed.</p>'+cafeListHTML(b)+
      '<p>Modeled traffic is from 2018–19, 8–9 a.m. Nearby households and jobs describe an area, not customers at this door.</p></details>':'')+'</div>';
  }
  function decorateDrawer(){
    const drawer=$('block-visit-drawer');if(!drawer)return;
    selectedId=drawer.dataset.block;
    // A selection returns to the map rather than stacking a preview over list cards.
    if(settings().mode==='list'&&!listClosePending){
      listClosePending=true;
      requestAnimationFrame(()=>{listClosePending=false;if($('block-visit-drawer'))areaExplorer.applyMapFilters({mode:'map'},radiusSearch.cafeWeights);});
    }
    const b=cafeModel.block(selectedId,cafeModel.defaults());if(!b)return;
    const content=drawer.querySelector('.visit-scroll');
    const expand=drawer.querySelector('[data-map-expand]');if(expand)expand.textContent=content?'Less detail':'Details';
    drawer.querySelector('.block-summary-neighborhood')?.remove();
    drawer.querySelector('.owner-tap-scroll')?.remove();
    drawer.querySelector('.owner-recommendation-summary')?.remove();
    if(content)content.insertAdjacentHTML('afterbegin',recommendationHTML(b));
    else{
      drawer.querySelector('.block-summary-metrics')?.remove();
      drawer.querySelector('.block-summary-context')?.remove();
      drawer.querySelector('.visit-actions').insertAdjacentHTML('beforebegin','<div class="owner-tap-scroll">'+recommendationHTML(b)+'</div>');
    }
    positionDrawer();
    if(framedId!==b.id&&!content)requestAnimationFrame(()=>frameSelection(b));
  }
  function frameSelection(b){
    if(selectedId!==b.id||framedId===b.id)return;
    const drawer=$('block-visit-drawer'),toolbar=document.querySelector('.search-toolbar');
    if(!drawer||drawer.classList.contains('expanded')||!browseMap||!toolbar)return;
    const r=browseMap.getContainer().getBoundingClientRect(),d=drawer.getBoundingClientRect(),t=toolbar.getBoundingClientRect();
    const phone=r.width<751,top=Math.max(24,t.bottom-r.top+12);
    const bottom=phone?Math.max(24,r.bottom-d.top+16):32,right=phone?28:Math.max(28,r.right-d.left+16);
    if(r.height-top-bottom<60||r.width-right-28<60)return;
    framedId=b.id;
    if(browseMap.native){
      const xs=b.cafe.line.map(p=>p[0]),ys=b.cafe.line.map(p=>p[1]);
      browseMap.native.fitBounds([[Math.min(...xs),Math.min(...ys)],[Math.max(...xs),Math.max(...ys)]],{padding:{top,bottom,left:28,right},maxZoom:16,duration:0});
    }else browseMap.fitBounds(b.cafe.line.map(([lon,lat])=>[lat,lon]),{maxZoom:17,padding:[40,40],animate:false});
    drawLayer();
  }
  function positionDrawer(){
    const map=document.querySelector('.browse-map'),drawer=$('block-visit-drawer'),toolbar=document.querySelector('.search-toolbar');
    if(!map||!drawer||!toolbar)return;
    const bounds=map.getBoundingClientRect(),search=toolbar.getBoundingClientRect();
    const top=Math.max(12,search.bottom-bounds.top+12);
    const bottom=document.body.classList.contains('workspace-shell')?108:12;
    drawer.style.setProperty('--owner-card-top',top+'px');
    drawer.style.setProperty('--owner-card-bottom',bottom+'px');
    drawer.style.setProperty('--owner-card-max',Math.max(0,bounds.height-top-bottom)+'px');
  }
  const positionOverlays=()=>{positionDrawer();};
  const geometryObserver=new ResizeObserver(positionOverlays);
  const toolbar=document.querySelector('.search-toolbar');if(toolbar)geometryObserver.observe(toolbar);
  window.addEventListener('resize',positionOverlays);
  window.visualViewport?.addEventListener('resize',positionOverlays);
  function editPriorities(){
    const dialog=$('filter-dialog');if(dialog?.open)dialog.close();
    window.cafeSetup.editPriorities(()=>{render();if(selectedId){const b=cafeModel.block(selectedId,cafeModel.defaults());if(b)mapExperience.inspect(b);}});
  }
  function filters(){
    const fields=$('filter-fields');if(!fields||fields.querySelector('[data-owner-priority-section]'))return;
    const profile=window.cafeSetup.snapshot(),labels=profile.order.filter(g=>profile.goals.includes(g)).map(g=>window.cafeSetupModel.goals[g][0]);
    fields.insertAdjacentHTML('afterbegin','<section data-owner-priority-section><h3>Your priorities</h3><p>'+h(labels.join(' · ')||'No priorities selected')+'</p><button type="button" data-owner-edit-priorities>Edit worksheet priorities</button><small>The same preferences you set in your worksheet.</small></section>');
    const ranking=fields.querySelector('.map-ranking>summary');if(ranking)ranking.firstChild.textContent='Café-model shortlist factors ';
    const band=fields.querySelector('[name=band]')?.closest('fieldset');
    if(band){band.querySelector('legend').textContent='Café-model shortlist';const detail=band.querySelector('.map-filter-info p');if(detail)detail.textContent='The café model selects this share of matching stretches. Your priorities order that shortlist on the map and in the list.';}
    $('filter-title').textContent='Filters & priorities';
  }
  document.addEventListener('change',e=>{
    if(e.target.matches('[data-owner-recommendations]')){enabled=e.target.checked;drawLayer();}
  });
  document.addEventListener('click',e=>{
    if(e.target.closest('[data-owner-more]')){listLimit+=20;renderList();}
    if(e.target.closest('[data-map-dismiss]'))dismiss();
    if(e.target.closest('[data-owner-adjust]')){e.preventDefault();$('open-filters').click();filters();const section=document.querySelector('[data-owner-priority-section]');section?.scrollIntoView({block:'start'});section?.querySelector('button')?.focus();}
    if(e.target.closest('[data-owner-edit-priorities]')){e.preventDefault();editPriorities();}
  });
  const dismiss=()=>{selectedId=null;framedId=null;drawLayer();};
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('block-visit-drawer'))dismiss();});
  window.mapRecommendations={selection,drawRecommendations:drawLayer,afterRender:render,afterDrawer:()=>{if(!ended){refreshData();decorateDrawer();drawLayer();}},dismiss,filters,filterCount:(c,weights=radiusSearch.cafeWeights)=>{
    const snap=window.cafeOpportunities.mapSnapshot();
    return snap?selection(snap.result,c,weights).rows.length:0;
  }};
  document.addEventListener('cafe-profile-change',render);
  document.addEventListener('cafe-opportunities-change',render);
  const previousEnd=window.endCafeSetupSession;
  window.endCafeSetupSession=()=>{ended=true;snapshot=null;projection=null;dismiss();layer?.remove();layer=null;document.body.classList.remove('owner-model-hidden');geometryObserver.disconnect();$('block-visit-drawer')?.remove();previousEnd?.();};
  render();
})();

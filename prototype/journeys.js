// All routes share the owner's existing local workspace and lead identifiers.
let activeLeadId=null, activeBlockId=null;
function journeyOptions(){
  return {rush:Number(s.discovery?.rush??55),purchasing:Number(s.discovery?.purchasing??10),day:s.discovery?.day==='weekend'?'weekend':'weekday'};
}
function routeButton(label,route,primary=false){
  return '<button type="button" data-route="'+route+'" class="'+(primary?'primary':'')+'">'+label+'</button>';
}
function navigate(route){
  view=route;render();window.scrollTo(0,0);
  const heading=$('heading');if(!heading.parentElement.hidden)heading.focus({preventScroll:true});
}
function homePanel(){
  return '<section class="home-grid"><div><span class="overline">LONG SHADOW COFFEE · BROOKLYN</span><h1>Where are you starting?</h1><p class="intro">Find a block for your next coffee shop, or work through a storefront you already have in mind.</p>'+
    '<button class="entry-choice" data-route="Discovery"><span><strong>Help me find a block</strong><small>Explore morning traffic, nearby households and potential openings.</small></span><span class="arrow">→</span></button>'+
    '<button class="entry-choice" data-new-storefront><span><strong>I have a storefront in mind</strong><small>Start with an address, a description or a photo of a lease sign.</small></span><span class="arrow">→</span></button></div>'+
    '<figure class="map-preview"><img src="park-slope-map.png" alt="The Seventh Avenue corridor in the Park Slope street grid"><figcaption class="map-caption">Seventh Avenue, Park Slope · Census street geometry</figcaption></figure></section>'+
    '<div class="entry-note">'+routeButton('Revisit storefront leads','Storefronts')+' '+routeButton('Saved blocks and shortlist','Shortlist')+'</div>';
}
function num(value,digits=0){return Number.isFinite(value)?value.toLocaleString('en-US',{maximumFractionDigits:digits}):'Unknown'}
function corridorLabel(b){return b.name+' · '+b.bounds.join(' to ')}
function corridorSignals(b){
  const d=b.signals,o=journeyOptions();
  return '<div class="journey-data"><div><strong>'+num(o.day==='weekday'?b.am:b.weekend)+'</strong><small>Modeled pedestrians · 8–9 a.m.</small></div><div><strong>'+num(d.households)+'</strong><small>Estimated households within 400 m</small></div><div><strong>'+num(d.jobs)+'</strong><small>Primary jobs within 400 m</small></div></div>';
}
function corridorMethod(b){
  const d=b.signals,w=b.weights;
  return '<details><summary>Why this block ranked here</summary><p>Brooklyn percentile scores are weighted for traffic ('+num(100*w.traffic)+'%), nearby regulars ('+num(100*w.regulars)+'%) and purchasing power ('+num(100*w.purchasing)+'%). This block scored '+num(b.components.traffic)+' for traffic, '+num(b.components.regulars)+' for regulars and '+num(b.components.purchasing)+' for purchasing power.</p>'+
  '<p>Median household income in the surrounding Census block group: '+(Number.isFinite(d.medianIncome)?(d.medianIncome===250001?'$250,000 or more':money(d.medianIncome)):'Unknown')+(Number.isFinite(d.incomeMoe)?' ± '+money(d.incomeMoe):'')+'. Households earning $100,000 or more: '+num(d.highIncomeShare,1)+'%. Renters spending at least 30% of income on rent: '+num(d.rentBurdenShare,1)+'%. These figures describe residents. Purchases at this door need separate evidence.</p>'+
  '<small>MIT traffic uses the 2018–19 baseline; ACS uses 2020–24 estimates; Census job counts are from 2023. The 400 m catchment is straight-line distance. Households are allocated by area. Missing signals receive a neutral percentile. <a href="https://cityform.mit.edu/projects/nycwalks">MIT NYCWalks</a> · <a href="https://data.census.gov/table/ACSDT5Y2024.B19001">Census ACS</a> · <a href="https://lehd.ces.census.gov/data/">LODES</a></small></details>';
}
function blockActions(b){
  return '<button data-open-block="'+esc(b.id)+'">Inspect block and openings</button>';
}
function rankedCards(){
  const choices=rankBrooklynBlocks({...journeyOptions(),limit:3});
  return choices.map(b=>{
    const signals=[['morning foot traffic',b.components.traffic*b.weights.traffic],['nearby households and jobs',b.components.regulars*b.weights.regulars],['household income and housing costs',b.components.purchasing*b.weights.purchasing]];
    if(journeyOptions().day==='weekend')signals[1][0]='nearby households';
    signals.sort((a,b)=>b[1]-a[1]);
    return '<article class="card"><h3>'+esc(corridorLabel(b))+'</h3><p>With your priorities, <b>'+signals[0][0]+'</b> contributes most to this block’s rank.</p>'+corridorSignals(b)+corridorMethod(b)+'<p>Check which sidewalk is busy during your hours and whether nearby cafés offer room to sit.</p>'+blockActions(b)+'</article>'}).join('');
}
function discoveryPage(){
  if(!s.reveal)return '<section class="card"><h3>Which streets are already on your radar?</h3><p>For the pilot, tell the facilitator where you would look first. Then uncover three Brooklyn blocks to investigate.</p><button class="primary" data-reveal-ranks>Show block recommendations</button></section>';
  const o=journeyOptions();
  return '<div class="discovery-layout"><section class="card priorities"><h3>What matters for your next coffee shop?</h3><label>Morning<select data-priority="day"><option value="weekday">Weekday · 8–9 a.m.</option><option value="weekend" '+(o.day==='weekend'?'selected':'')+'>Weekend · 8–9 a.m.</option></select></label>'+
    '<label>Nearby households ↔ Morning foot traffic <output id="rush-value">'+o.rush+'% toward rush</output><input type="range" min="0" max="100" step="5" value="'+o.rush+'" data-priority="rush"></label>'+
    '<label>Weight for estimated purchasing power <output id="purchasing-value">'+o.purchasing+'%</output><input type="range" min="0" max="100" step="5" value="'+o.purchasing+'" data-priority="purchasing"></label></section>'+
    '<section><h2>Three blocks to investigate</h2><div id="ranked-blocks">'+rankedCards()+'</div></section></div><p>'+routeButton('Manage other blocks on your radar','Blocks')+'</p><details><summary>Explore the traffic map and original pilot blocks</summary>'+scouting()+'</details>';
}
function getActiveLead(){return all().find(l=>l.id===activeLeadId && l.kind==='Storefronts')}
function recordsWithin(b){
  return all().filter(l=>{
    if(l.kind!=='Storefronts')return false;
    if(l.capture?.corridor===corridorLabel(b))return true;
    const pin=frontagePin(l).coords;
    return pin && Math.hypot((pin[0]-b.pin[0])*84500,(pin[1]-b.pin[1])*111100)<=250;
  });
}
function leadLink(l){return '<p><button class="text-button" data-assess="'+esc(l.id)+'">'+esc(l.name)+'</button> · '+esc(l.evidence||'Owner lead · availability unconfirmed')+'</p>'}
function blockPage(b){
  const leads=recordsWithin(b),watched=(s.watchedBlocks||[]).includes(b.id);
  return '<section class="card"><h3>'+esc(corridorLabel(b))+'</h3>'+corridorSignals(b)+corridorMethod(b)+
    '<div class="workspace-actions"><button data-watch="'+esc(b.id)+'">'+(watched?'Remove from saved blocks':'Save this block')+'</button></div></section>'+
    '<section class="card"><h3>Storefront leads nearby</h3><p>Owner-linked leads and pinned spaces within 250 m of the corridor midpoint.</p>'+(leads.length?leads.map(leadLink).join(''):'<p>No matching storefront leads in this workspace. Walk the block and capture a lease sign or save a tip.</p>')+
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
    records+'<section class="card"><h3>Neighborhood and foot traffic</h3><div id="lead-block-context">'+blockContext(l)+'</div><div class="workspace-actions"><button data-model-pin="'+esc(l.id)+'">Set entrance pin</button>'+countButton(l)+'</div></section>'+
    '<section class="card"><h3>Does this space work financially?</h3><p>'+ (base(l)==null?'Asking rent is unknown. Confirm the base rent and additional charges.':'Monthly base rent '+money(base(l))+'. Confirm the terms before touring.')+'</p>'+
    '<div class="workspace-actions">'+'<button data-compare-from="'+esc(l.id)+'">Compare with another storefront</button>'+routeButton('See saved entrance counts','Field counts')+'</div><label>Your next step<input data-note="'+esc(l.id)+'" value="'+esc(s.notes[l.id])+'" placeholder="What would you check before a tour?"></label></section>';
}
function afterStorefrontLeadSaved(lead){activeLeadId=lead.id;view='Assessment';render();window.scrollTo(0,0)}
function layoutJourney(){
  const home=view==='Home', tool=['Compare','Assessment','Field counts'].includes(view);
  document.querySelector('.grid').className='grid '+(home?'home':tool?'':'single');
  document.querySelector('aside').hidden=!tool;$('crumbs').hidden=home;$('heading').parentElement.hidden=home;
  $('add').hidden=!['Storefronts','Blocks'].includes(view);
  $('add').textContent=view==='Blocks'?'Add a block':'Add a storefront lead';
  $('heading').textContent=({Discovery:'Find a block',Storefronts:'Your storefronts',Assessment:'Assess a storefront',Shortlist:'Saved places','Block detail':'Explore a block'})[view]||view;
  $('reveal').hidden=true;
  const back=['Assessment','Compare','Field counts'].includes(view)?'Storefronts':view==='Block detail'?'Discovery':'';
  $('crumbs').innerHTML=routeButton('Workspace','Home')+(back?' / '+routeButton(back==='Discovery'?'Find a block':'Storefronts',back):'');
}
function handleJourney(e){
  const t=e.target.closest('button');if(!t)return false;
  if(t.hasAttribute('data-new-storefront')){navigate('Storefronts');openStorefrontLead();return true}
  if(t.dataset.route){navigate(t.dataset.route);return true}
  if(t.hasAttribute('data-reveal-ranks')){s.reveal=true;persist();render();return true}
  if(t.dataset.compareFrom){pairIds=[t.dataset.compareFrom];navigate('Storefronts');return true}
  if(t.dataset.assess){activeLeadId=t.dataset.assess;navigate('Assessment');return true}
  if(t.dataset.openBlock){activeBlockId=t.dataset.openBlock;navigate('Block detail');return true}
  if(t.dataset.watch){
    const current=new Set(s.watchedBlocks||[]);
    if (window.changeSyncedBlock) {
      window.changeSyncedBlock(t.dataset.watch,!current.has(t.dataset.watch),t);
      return true;
    }
    if(current.has(t.dataset.watch))current.delete(t.dataset.watch);else current.add(t.dataset.watch);
    s.watchedBlocks=[...current];persist();render();return true;
  }
  if(t.hasAttribute('data-capture-block')){
    const b=lookupBrooklynBlock(activeBlockId,journeyOptions());
    openStorefrontLead({area:corridorLabel(b),corridor:corridorLabel(b)});return true;
  }
  if(t.dataset.editCapture){openStorefrontLead({leadId:t.dataset.editCapture});return true}
  return false;
}
function adjustPriority(t){
  const k=t.dataset.priority;if(!k)return false;
  s.discovery={...journeyOptions(),[k]:k==='day'?t.value:Number(t.value)};
  if(k!=='day')$(k+'-value').textContent=t.value+(k==='rush'?'% toward rush':'%');
  $('ranked-blocks').innerHTML=rankedCards();persist();return true;
}

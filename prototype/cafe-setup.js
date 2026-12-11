// Milestone 2: owner-controlled setup. Discovery weighting is deliberately not changed here.
(() => {
  'use strict';
  const M=window.cafeSetupModel, root=document.documentElement.dataset;
  const scope=root.scope || 'offline', draftKey='site-selector-cafe-setup-session-v1';
  const personal=root.profileFigures==='enabled' && !!root.scope && root.owner!=='guest';
  // A browser preference only: no café address, finances or worksheet contents.
  const entryKey='site-selector-cafe-entry-seen-v1:'+(!root.scope?'offline':personal?'owner:'+root.owner:'session:'+scope);
  let entrySeen=false;try{entrySeen=localStorage.getItem(entryKey)==='1';}catch{}
  const shell=document.getElementById('cafe-setup');
  const escape=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const currency=n=>new Intl.NumberFormat('en-US',{style:'currency',currency:'USD',minimumFractionDigits:Math.round(Math.abs(Number(n))*100)%100===0?0:2,maximumFractionDigits:2}).format(n);
  const labels={sales:'Monthly sales',variable:'Variable costs',staffing:'Staffing',ownerPay:'Your own pay',other:'Other operating costs',rent:'Current base rent',extras:'Current occupancy extras',target:'Desired monthly business profit',ownerPayIncluded:'Whether your pay is included in staffing'};
  const titles={location:'Your café',hours:'Opening hours',sales:'Monthly sales',costs:'Monthly costs',target:'Profit target',goals:'Your priorities',customers:'Customers you want',space:'Space you need',review:'Review your café'};
  const customers={residents:'Nearby residents',workers:'Nearby workers',commuters:'Commuters',weekend:'Weekend visitors'};
  const streets=discoveryCorridors.map(([name,start,end,lon,lat])=>({id:[name,start,end,lon,lat].join('|'),name,bounds:[start,end],pin:[lon,lat]}));
  const streetsById=new Map(streets.map(c=>[c.id,c]));
  let data=M.blank(), step='entry', editing=false, revision=0, busy=false, ended=false, message='', storageError=false;
  let hoursReturn=null,priorityReturn=null,worksheetReturn=null,locationMap=null,mapReady=false;
  let info=null, futureTab=false, suggestions=[], loadedLegacy=null, settingsButton=null, startupPending=false;
  const backgrounds=new Map();
  function active(on){
    if(on)window.areaExplorer?.closeCalculator();
    for(const node of document.body.children){
      if(node===shell || node.tagName==='SCRIPT')continue;
      if(on){if(!backgrounds.has(node))backgrounds.set(node,{inert:node.inert,hidden:node.getAttribute('aria-hidden')});node.inert=true;node.setAttribute('aria-hidden','true');}
      else if(backgrounds.has(node)){const before=backgrounds.get(node);node.inert=before.inert;if(before.hidden===null)node.removeAttribute('aria-hidden');else node.setAttribute('aria-hidden',before.hidden);}
    }
  }
  try {
    const saved=JSON.parse(sessionStorage.getItem(draftKey));
    if(saved && (saved.scope===scope || saved.carry && saved.scope===root.carry) && M.validDraft(saved.data)){data=saved.data;entrySeen=entrySeen||saved.entrySeen!==false;}
    else sessionStorage.removeItem(draftKey);
  } catch {storageError=true;}
  const copy=x=>JSON.parse(JSON.stringify(x));
  function remember() {
    revision++;
    if(settingsButton)settingsButton.textContent=data.address.trim()?'Edit my café':'Add my café';
    try{sessionStorage.setItem(draftKey,JSON.stringify({scope,data,entrySeen}));storageError=false;}
    catch{storageError=true;status('Tab saving is unavailable. Keep this page open; your current entries are still here.');}
  }
  function status(text){message=text;const node=shell.querySelector('#setup-status');if(node)node.textContent=text;}
  function update(patch){Object.assign(data,patch);data.complete=false;remember();}
  function selected(){return data.order.filter(g=>data.goals.includes(g));}
  function input(id,label,value,hint='',type='text',unit='') {
    const description=[unit?id+'-unit':'',hint?id+'-hint':''].filter(Boolean).join(' ');
    const control='<input id="'+id+'" type="'+type+'" value="'+escape(value??'')+'" '+
      (description?'aria-describedby="'+description+'" ':'')+
      (type==='number'?'min="0" max="1000000000" step="0.01" inputmode="decimal"':'maxlength="160"')+'>';
    return '<label for="'+id+'">'+escape(label)+'</label>'+(unit?'<div class="money-input"><span id="'+id+'-unit">'+escape(unit)+'</span>'+control+'</div>':control)+
      (hint?'<small id="'+id+'-hint">'+escape(hint)+'</small>':'');
  }
  function cash(k,hint=''){return input('setup-money-'+k,labels[k],data.money[k],hint,'number','$/month');}
  function radio(name,value,label,checked){return '<label class="setup-choice"><input type="radio" name="'+name+'" value="'+value+'" '+(checked?'checked':'')+'>'+escape(label)+'</label>';}
  function check(id,label,checked){return '<label class="setup-choice"><input type="checkbox" id="'+id+'" '+(checked?'checked':'')+'>'+escape(label)+'</label>';}
  function note(text){return '<p class="setup-note">'+escape(text)+'</p>';}
  function render(focus=true) {
    locationMap?.destroy();locationMap=null;mapReady=false;
    const steps=M.steps(data), at=steps.indexOf(step);
    shell.hidden=false;document.body.style.overflow='hidden';active(true);
    shell.innerHTML='<div class="setup-bar">'+(step!=='entry'?'<button class="setup-back" data-action="back" aria-label="Previous screen">←</button>':'')+'<strong>Next Block</strong></div>'+
      '<div class="setup-content">'+(at>=0?'<div class="setup-progress" aria-label="Step '+(at+1)+' of '+steps.length+'">'+steps.map((_,i)=>'<i class="'+(i<=at?'done':'')+'"></i>').join('')+'</div>':'')+
      '<h1 tabindex="-1">'+escape(titles[step] || 'Do you have a current café location?')+'</h1>'+content()+
      '<p id="setup-error" class="setup-error" role="alert"></p><p id="setup-status" role="status">'+escape(message)+'</p>'+
      (step!=='entry'?'<div class="setup-footer"><button class="setup-primary" data-action="next">'+(priorityReturn?(step===prioritySteps().at(-1)?'Apply priorities & return to map':'Next'):hoursReturn?'Return to opportunities':worksheetReturn&&step==='review'?'Return to scenario':editing?'Return to review':step==='review'?'Find opportunities':'Next')+'</button>'+
        '<button class="setup-secondary" data-action="explore">'+(worksheetReturn?'Return without finishing':'Explore without finishing')+'</button><small>Unsaved entries stay in this tab. Save a private profile copy where available.</small></div>':'')+'</div>';
    if(step==='location')mountLocationMap();
    if(storageError)status('Tab saving is unavailable. Keep this page open; your entries are still here.');
    if(focus){shell.scrollTop=0;shell.querySelector('h1').focus();}
  }
  function content(){
    switch(step){
      case 'entry':return '<p>Use your current café as a starting point, or look around first.</p>'+
        '<button class="setup-primary" data-action="start">'+(data.address?'Review my café':'Yes, I have a café')+'</button>'+
        '<button class="setup-secondary" data-action="explore">'+(worksheetReturn?'Return to scenario':'No, let me explore')+'</button>'+
        (personal?'<button class="setup-secondary" data-action="load">Open saved setup</button>':'')+
        '<small>You can add your café later without losing your exploration.</small>';
      case 'location':return '<p>Find your street, then move the map pin onto your café.</p>'+
        input('setup-address','Current café address or intersection',data.address)+
        '<button class="setup-secondary" data-action="lookup">Find on map</button>'+
        '<div class="setup-location-frame"><div id="setup-location-map" role="region" aria-label="Confirm current café location"></div><svg class="setup-location-pin" viewBox="0 0 24 32" aria-hidden="true"><path d="M12 31C10 26 1 18 1 12a11 11 0 0 1 22 0c0 6-9 14-11 19Z"/><circle cx="12" cy="12" r="4"/></svg></div>'+
        '<p id="setup-location-status" role="status"></p><button class="setup-secondary" data-action="confirm-location" disabled>Confirm café location</button>'+
        '<details class="setup-location-evidence"><summary>Nearby model evidence</summary><div id="setup-matches">'+
        (data.origin?'<p>Selected: '+escape(originLabel())+'</p>':'<small>Choose a nearby street stretch for model comparisons. The map pin does not verify traffic at your door.</small>')+'</div></details>'+
        (Object.keys(rentScenario.shopValues()).length?'<button class="setup-secondary" data-action="import">Review existing calculator figures</button>':'');
      case 'hours':return hoursContent();
      case 'sales':return '<p>Use one month that represents your current café. Enter your actual figures; blank means unknown.</p>'+
        cash('sales')+cash('variable','Ingredients, packaging and card fees. Exclude staffing, rent and costs entered elsewhere.')+
        '<p id="setup-ratio" class="muted">'+ratioText()+'</p>'+legacyNote();
      case 'costs':return '<p>Enter current monthly costs. Each cost should appear once.</p>'+cash('staffing','Include employer payroll costs.')+
        '<fieldset><legend>Is your own pay included in staffing?</legend>'+
        radio('owner-pay','yes','Yes',data.ownerInStaffing===true)+radio('owner-pay','no','No',data.ownerInStaffing===false)+'</fieldset>'+
        '<div id="setup-owner-pay" '+(data.ownerInStaffing!==false?'hidden':'')+'>'+cash('ownerPay')+'</div>'+
        cash('other','Insurance, utilities and repairs. Exclude costs already entered.')+
        '<div class="setup-pair"><div>'+cash('rent')+'</div><div>'+cash('extras','Charges on top of base rent.')+'</div></div>'+legacyNote();
      case 'target':return '<p>What would you like the new café to earn after paying operating costs, rent and your own pay?</p>'+
        baselineContent()+cash('target','Monthly business profit after owner pay. This is a target, not predicted revenue.')+
        note('A higher-rent location may still be worth investigating. No rent ceiling is applied during setup.');
      case 'goals':return goalsContent();
      case 'customers':return '<p>Choose the groups you want to serve. Their presence does not establish café demand.</p>'+
        Object.entries(customers).map(([k,v])=>check('setup-customer-'+k,v,data.customers.includes(k))).join('')+
        note('The café model sets the shortlist. Your priorities order it using supported customer evidence; commuters remain unassessed.');
      case 'space':return '<p>These needs will become questions to check against actual storefront facts. Unknown details are not assumed to match.</p>'+
        input('setup-area','Minimum usable indoor area (sq ft)',data.space.area,'Optional; this is a requirement, not a verified listing size.','number')+
        check('setup-space-kitchen','Kitchen ventilation',data.space.kitchen)+check('setup-space-restroom','Customer restroom',data.space.restroom)+check('setup-space-stepFree','Step-free entrance',data.space.stepFree);
      case 'review':return reviewContent();
      default:return '';
    }
  }
  function locationStatus(text){
    const node=shell.querySelector('#setup-location-status'),button=shell.querySelector('[data-action="confirm-location"]');
    if(!node||!button)return;
    node.textContent=text||(data.location?.confirmed?'Location confirmed on map.':data.location?'Move the map to adjust the pin, then confirm.':'Search for your street or move the map to place the pin.');
    button.disabled=!mapReady||!data.address.trim()||!data.location||data.location.confirmed;
    button.textContent=data.location?.confirmed?'Location confirmed':'Confirm café location';
  }
  function mountLocationMap(){
    const target=shell.querySelector('#setup-location-map');if(!target||!window.createCafeLocationMap)return;
    const initial=data.location?.pin||streetsById.get(data.origin)?.pin||null;
    locationMap=window.createCafeLocationMap({target,provider:window.mapboxgl,token:window.siteMapboxToken,point:initial,
      onMove:pin=>{update({location:{pin,confirmed:false},origin:''});locationStatus();suggestions=nearbyStreets(pin).slice(0,5);showMatches();},
      onReady:()=>{mapReady=true;if(!data.location&&initial)update({location:{pin:[...initial],confirmed:false}});locationStatus();},
      onError:()=>{mapReady=false;locationStatus('Map unavailable. Your address is kept; you can continue and confirm on the map later.');}});
  }
  function nearbyStreets(point){return [...streets].sort((a,b)=>Math.hypot((a.pin[0]-point[0])*0.76,a.pin[1]-point[1])-Math.hypot((b.pin[0]-point[0])*0.76,b.pin[1]-point[1]));}
  function showMatches(){
    shell.querySelector('#setup-matches').innerHTML=suggestions.length?'<small>Nearby modeled stretches; choose the one relevant to your café.</small>'+
      suggestions.map((c,i)=>'<div class="setup-result"><button data-origin="'+i+'">'+escape(c.name+' · '+c.bounds.join(' to '))+'</button></div>').join(''):
      '<small>No modeled stretch selected. A confirmed map pin is kept separately.</small>';
  }
  function originLabel(){
    const c=streetsById.get(data.origin);
    return c?c.name+' · '+c.bounds.join(' to '):'Street stretch needs confirmation';
  }
  function ratioText(){return data.money.sales>0 && data.money.variable!==null ?
    'Variable costs are '+(100*data.money.variable/data.money.sales).toFixed(1)+'% of sales. This is derived, not an additional cost.':
    'Enter positive sales and variable costs to calculate their share of sales.';}
  function legacyNote(){return loadedLegacy?.costs!==undefined ?
    note('Existing combined non-rent costs: '+monthly(loadedLegacy.costs)+'. Split this between variable and other operating costs yourself; it has not been entered twice.') : '';}
  function hoursContent(){
    const active=futureTab?data.futureHours:data.hours;
    return '<p>Set each day separately. Not entered is different from closed.</p>'+
      (data.futureMode==='different'?'<div class="setup-actions"><button data-action="current-hours" aria-pressed="'+!futureTab+'">Current café</button><button data-action="future-hours" aria-pressed="'+futureTab+'">New location</button></div>':'')+
      '<div aria-label="'+(futureTab?'New location':'Current café')+' hours">'+M.days.map((day,i)=>{
        const [open,from,to]=active[i];
        return '<div class="setup-day"><div class="setup-day-head"><strong>'+day.slice(0,3)+'</strong><span>'+(open===null?'Not entered':open?'Open':'Closed')+'</span>'+
          '<button data-open="'+i+'" aria-label="Open on '+day+'">Open</button><button data-closed="'+i+'" aria-label="Closed on '+day+'">Closed</button></div>'+
          (open?'<div class="setup-times"><input type="time" data-time="'+i+'-1" aria-label="'+day+' opening time" value="'+time(from)+'"><input type="time" data-time="'+i+'-2" aria-label="'+day+' closing time" value="'+time(to)+'"><button data-copy="'+i+'">Copy</button></div>':'')+
          '<div id="setup-copy-'+i+'"></div></div>';
      }).join('')+'</div><fieldset><legend>Hours at a new location</legend>'+
      radio('future-mode','same','Same as now',data.futureMode==='same')+
      radio('future-mode','different','Different',data.futureMode==='different')+
      radio('future-mode','unknown','I don’t know yet',data.futureMode==='unknown')+'</fieldset>'+
      '<div id="setup-coverage">'+coverageContent()+'</div><small>Hours must open and close on the same day. Overnight or split shifts need a later extension.</small>';
  }
  function coverageContent(){
    const c=M.coverage(data);
    const assumption=data.futureMode==='unknown'?'Using your current café hours for now. ':'';
    if(c.unentered.length)return note(assumption+'Some '+(data.futureMode==='different'?'new-location':'current café')+' hours are not entered. Add them to compare morning traffic.');
    return note(assumption+'Available modeled traffic covers weekday/weekend 8–9 a.m. Full overlap: '+(c.full.map(i=>M.days[i].slice(0,3)).join(', ')||'none')+
      '. Partial: '+(c.partial.map(i=>M.days[i].slice(0,3)).join(', ')||'none')+'. Other open hours are unmeasured, not zero demand.');
  }
  function time(n){return n===null?'':String(Math.floor(n/60)).padStart(2,'0')+':'+String(n%60).padStart(2,'0');}
  function baselineContent(){
    const b=M.baseline(data);
    return b.profit===null?note('Current café result is incomplete. Still needed: '+b.missing.map(k=>labels[k]).join(', ')+'. Enter 0 only when the cost really is zero.'):
      '<div class="setup-summary">After entered costs and your pay, your café makes<strong>'+currency(b.profit)+'/month</strong><small>Taxes, debt payments, reserves and capital recovery are excluded unless included in your entered costs.</small></div>';
  }
  function goalsContent(){
    const picked=selected(), unpicked=data.order.filter(g=>!data.goals.includes(g));
    return '<p>Pick what matters, then order your selections here. Higher priorities will have more influence.</p><ul class="setup-goals">'+
      [...picked,...unpicked].map(g=>{
        const on=picked.includes(g),i=picked.indexOf(g),label=M.goals[g][0];
        return '<li class="setup-goal '+(on?'selected':'')+'"><div class="setup-goal-row"><input type="checkbox" id="setup-goal-'+g+'" '+(on?'checked':'')+'><label for="setup-goal-'+g+'">'+(on?(i+1)+'. ':'')+escape(label)+'</label>'+
          '<button data-info="'+g+'" aria-label="About '+escape(label)+'" aria-expanded="'+(info===g)+'">ⓘ</button>'+
          (on?'<button data-move="'+g+'-up" aria-label="Move '+escape(label)+' up" '+(i===0?'disabled':'')+'>↑</button><button data-move="'+g+'-down" aria-label="Move '+escape(label)+' down" '+(i===picked.length-1?'disabled':'')+'>↓</button>':'')+'</div>'+
          (info===g?'<p>'+escape(M.goals[g][1])+'</p>':'')+'</li>';
      }).join('')+'</ul><p class="muted">We’ll ask for customer and space details on the next screens when those goals are selected.</p>'+
      '<details '+(data.otherGoal?'open':'')+'><summary>Something else matters?</summary><label for="setup-other-goal">Your own goal</label>'+
      '<textarea id="setup-other-goal" maxlength="240" rows="3">'+escape(data.otherGoal)+'</textarea><small>Kept privately with this setup. It does not affect recommendations yet.</small>'+
      '<button data-action="feedback">Preview a separate feedback note</button><div id="setup-feedback"></div></details>'+
      note('The café model sets the shortlist; your priorities order it using supported evidence. The map and list show the same recommendations. Missing goals stay unassessed.');
  }
  function reviewSection(key,html){return '<section class="setup-review"><div class="setup-review-head"><h2>'+titles[key]+'</h2><button data-edit="'+key+'" aria-label="Edit '+titles[key]+'">Edit</button></div>'+html+'</section>';}
  function reviewRows(rows){return '<dl class="setup-values">'+rows.map(([label,value])=>'<div><dt>'+escape(label)+'</dt><dd>'+escape(value)+'</dd></div>').join('')+'</dl>';}
  function monthly(value){return value===null?'Unknown':currency(value)+'/month';}
  function reviewHours(hours){
    const groups=new Map();hours.forEach(([open,from,to],i)=>{
      const text=open===null?'Unknown':!open?'Closed':(from===null?'Opening unknown':time(from))+'–'+(to===null?'closing unknown':time(to));
      groups.set(text,[...(groups.get(text)||[]),M.days[i].slice(0,3)]);
    });return reviewRows([...groups].map(([text,days])=>[days.join(', '),text]));
  }
  function reviewContent(){
    const m=data.money,ratio=m.sales>0&&m.variable!==null?(100*m.variable/m.sales).toFixed(1)+'% · derived':'Unknown';
    const ownPay=data.ownerInStaffing===true?'Included in staffing':data.ownerInStaffing===false?monthly(m.ownerPay):'Inclusion not specified'+(m.ownerPay===null?'':' · separate entry '+monthly(m.ownerPay));
    return baselineContent()+reviewSection('location',reviewRows([['Address',data.address||'Unknown'],['Map location',data.location?.confirmed?'Confirmed':'Not confirmed'],['Modeled stretch',data.origin?originLabel():'Not selected']]))+
      reviewSection('hours','<p class="review-caption">Current café</p>'+reviewHours(data.hours)+'<p>New location: '+(data.futureMode==='unknown'?'Unknown · using current café hours for now':data.futureMode==='same'?'Same as current café':'Different hours')+'</p>'+(data.futureMode==='different'?reviewHours(data.futureHours):''))+
      reviewSection('sales',reviewRows([['Sales',monthly(m.sales)],['Variable costs',monthly(m.variable)],['Share of sales',ratio]]))+
      reviewSection('costs',reviewRows([['Staffing',monthly(m.staffing)],['Your own pay',ownPay],['Other operating costs',monthly(m.other)],['Current base rent',monthly(m.rent)],['Current occupancy extras',monthly(m.extras)]]))+
      reviewSection('target',reviewRows([['After owner pay',monthly(m.target)]]))+
      reviewSection('goals','<ol>'+selected().map(g=>'<li>'+escape(M.goals[g][0])+'</li>').join('')+'</ol>'+(data.otherGoal?'<p>Other: '+escape(data.otherGoal)+'</p><small>This goal is saved privately and is not assessed.</small>':''))+
      (data.goals.includes('customers')?reviewSection('customers','<p>'+escape(data.customers.map(k=>customers[k]).join(', ')||'None selected')+'</p>'):'')+
      (data.goals.includes('space')?reviewSection('space',reviewRows([['Usable indoor area',data.space.area===null?'Unknown':data.space.area.toLocaleString('en-US')+' sq ft'],['Kitchen ventilation',data.space.kitchen?'Requested':'Not selected'],['Customer restroom',data.space.restroom?'Requested':'Not selected'],['Step-free entrance',data.space.stepFree?'Requested':'Not selected']])+'<small>Requirements only; storefront facts still need confirmation.</small>'):'')+
      '<fieldset><legend>At the new location</legend>'+radio('setup-format','same','Another café like my current one',data.format==='same')+
      radio('setup-format','change','Change the format',data.format==='change')+'</fieldset>'+
      (data.format==='change'?note('Review sales, staffing and operating costs for the changed format before relying on a location scenario.'):'')+
      '<details class="review-coverage"><summary>Modeled 8–9 a.m. coverage</summary>'+coverageContent()+'</details>'+legacyNote()+'<div class="setup-actions">'+(personal?'<button data-action="save">Save setup to my private profile</button><button data-action="load">Open saved setup</button>':
      root.scope && root.profileFigures==='enabled'?'<a id="setup-signin" href="/account">Sign in to save to a private profile</a>':'<small>Private profile saving is not enabled here. Entries remain in this tab.</small>')+
      '</div>'+(personal?'<button class="setup-secondary" data-action="delete-profile">'+M.profileRemoval.label+'</button>':'')+
      '<details class="setup-data"><summary>Tab data</summary><button data-action="clear">Clear this tab’s setup and scenarios</button></details>';
  }
  function validateStep(){
    const form=shell.querySelector('.setup-content');
    for(const el of form.querySelectorAll('input,textarea'))if(!el.checkValidity()){el.reportValidity();return false;}
    if(step==='location'&&!data.address.trim())return fail('Enter your café address or intersection, or choose Explore without finishing.');
    if(step==='hours'){
      const errors=M.intervalErrors(data);
      if(errors.length)return fail('Closing time must be later than opening time on the same day. Check '+errors.join(', ')+'.');
    }
    if(step==='goals'&&!data.goals.length&&!data.otherGoal.trim())return fail('Select at least one goal, or describe your own.');
    if(!M.validDraft(data))return fail('Check the entries. Money accepts non-negative amounts with up to two decimal places.');
    return true;
  }
  function fail(text){shell.querySelector('#setup-error').textContent=text;return false;}
  function moveTo(next){step=next;message='';render();}
  function explore(){
    worksheetReturn=null;
    priorityReturn=null;
    locationMap?.destroy();locationMap=null;mapReady=false;hoursReturn=null;startupPending=false;entrySeen=true;try{localStorage.setItem(entryKey,'1');}catch{};remember();shell.hidden=true;document.body.style.overflow='';active(false);
    requestAnimationFrame(()=>{if(typeof browseMap!=='undefined'&&browseMap)browseMap.invalidateSize?.();});
    document.dispatchEvent?.(new Event('cafe-profile-change'));
  }
  const prioritySteps=()=>['goals',...(data.goals.includes('customers')?['customers']:[]),...(data.goals.includes('space')?['space']:[])];
  function returnFromPriorities(){const resume=priorityReturn;editing=false;explore();resume?.();}
  function returnFromHours(){const resume=hoursReturn;editing=false;explore();resume?.();}
  function returnFromWorksheet(){const resume=worksheetReturn;editing=false;explore();resume?.();}
  function lookup(){
    const q=data.address.trim();
    let rows=streets.filter(c=>(c.name+' '+c.bounds.join(' ')).toLowerCase().includes(q.toLowerCase()));
    const point=brooklynLocationSearch.resolve(q)[0]?.pin;
    if(point && !rows.length)rows=nearbyStreets(point);
    suggestions=rows.slice(0,5);showMatches();
    const pin=point||suggestions[0]?.pin;
    if(pin&&locationMap?.available){locationMap.show(pin);locationStatus(mapReady?undefined:'Map is loading. The nearby street suggestions remain available.');}
    else if(!pin)locationStatus('No address match. Try a street or intersection, or place the pin on the map.');
  }

  function changeHours(i,open){
    const hours=copy(futureTab?data.futureHours:data.hours);hours[i][0]=open;
    update({[futureTab?'futureHours':'hours']:hours});render(false);
  }
  function saveTime(el){
    const [day,which]=el.dataset.time.split('-').map(Number),hours=copy(futureTab?data.futureHours:data.hours);
    hours[day][which]=M.parseTime(el.value);
    update({[futureTab?'futureHours':'hours']:hours});
    shell.querySelector('#setup-coverage').innerHTML=coverageContent();
  }
  function copySource(from){
    const opening=shell.querySelector('[data-time="'+from+'-1"]'),closing=shell.querySelector('[data-time="'+from+'-2"]');
    const start=M.parseTime(opening.value),end=M.parseTime(closing.value);
    if(start===null || end===null || end<=start){
      fail(start===null || end===null?'Enter complete opening and closing times, including AM or PM, before copying. Existing hours have not been changed.':
        'Closing time must be later than opening time on the same day before copying. Existing hours have not been changed.');
      (start===null?opening:closing).focus();return null;
    }
    shell.querySelector('#setup-error').textContent='';
    return [opening.value,closing.value];
  }
  shell.addEventListener('input',event=>{
    const el=event.target;
    if(el.id.startsWith('setup-money-')){
      if(!el.checkValidity()){status('Check this amount. Your previous valid value is kept until you correct it.');return;}
      const name=el.id.slice(12);
      data.money[name]=el.value===''?null:Number(el.value);data.complete=false;remember();
      const ratio=shell.querySelector('#setup-ratio');if(ratio)ratio.textContent=ratioText();
    }else if(el.id==='setup-address'){
      update({address:el.value,origin:'',location:data.location?{pin:[...data.location.pin],confirmed:false}:null});locationStatus();
      shell.querySelector('#setup-matches').textContent='Address changed. Confirm its street stretch if needed.';
    }else if(el.id==='setup-other-goal')update({otherGoal:el.value});
    else if(el.id==='setup-area'){
      if(!el.checkValidity()){status('Check the area. Your previous valid value is kept until you correct it.');return;}
      update({space:{...data.space,area:el.value===''?null:Number(el.value)}});
    }
    else if(el.dataset.time){
      saveTime(el);
    }
  });
  shell.addEventListener('change',event=>{
    const el=event.target;
    if(el.dataset.time){saveTime(el);return;}
    if(el.name==='future-mode'){update({futureMode:el.value});futureTab=el.value==='different';render(false);}
    else if(el.name==='owner-pay'){update({ownerInStaffing:el.value==='yes'});shell.querySelector('#setup-owner-pay').hidden=data.ownerInStaffing!==false;}
    else if(el.name==='setup-format'){update({format:el.value});render(false);}
    else if(el.id.startsWith('setup-goal-')){
      const g=el.id.slice(11);update({goals:el.checked?[...data.goals,g]:data.goals.filter(x=>x!==g)});render(false);
      shell.querySelector('#setup-goal-'+g)?.focus();
    }else if(el.id.startsWith('setup-customer-')){
      const k=el.id.slice(15);update({customers:el.checked?[...data.customers,k]:data.customers.filter(x=>x!==k)});
    }else if(el.id.startsWith('setup-space-'))update({space:{...data.space,[el.id.slice(12)]:el.checked}});
  });
  shell.addEventListener('click',event=>{
    const button=event.target.closest('button');
    if(!button)return;
    event.preventDefault();
    if(button.dataset.origin!==undefined){
      const street=suggestions[Number(button.dataset.origin)];if(!street)return;
      if(!data.location?.confirmed)locationMap?.show(street.pin);
      update({origin:street.id});shell.querySelector('#setup-matches').innerHTML='<p>Selected: '+escape(originLabel())+'</p>';return;
    }
    if(button.dataset.open!==undefined)return changeHours(Number(button.dataset.open),true);
    if(button.dataset.closed!==undefined)return changeHours(Number(button.dataset.closed),false);
    if(button.dataset.copy!==undefined){
      const from=Number(button.dataset.copy),slot=shell.querySelector('#setup-copy-'+from);
      if(!copySource(from))return;
      slot.innerHTML='<fieldset><legend>Copy '+M.days[from]+' to selected days</legend>'+
        M.days.map((d,i)=>i===from?'':check('setup-copy-day-'+from+'-'+i,d,false)).join('')+
        '<button data-apply-copy="'+from+'">Apply to selected days</button></fieldset>';return;
    }
    if(button.dataset.applyCopy!==undefined){
      const from=Number(button.dataset.applyCopy),source=copySource(from);
      if(!source)return;
      const slot=shell.querySelector('#setup-copy-'+from);
      const targets=Array.from(slot.querySelectorAll('[id^="setup-copy-day-"]:checked'),el=>Number(el.id.split('-').at(-1)));
      if(!targets.length){fail('Select at least one day to copy these hours to.');return;}
      const hours=M.copyHours(futureTab?data.futureHours:data.hours,from,targets,...source);
      if(!hours)return;
      update({[futureTab?'futureHours':'hours']:hours});render(false);return;
    }
    if(button.dataset.info){info=info===button.dataset.info?null:button.dataset.info;render(false);shell.querySelector('[data-info="'+button.dataset.info+'"]').focus();return;}
    if(button.dataset.move){
      const [g,dir]=button.dataset.move.split('-'),p=selected(),other=p[p.indexOf(g)+(dir==='up'?-1:1)],order=[...data.order];
      if(other){const a=order.indexOf(g),b=order.indexOf(other);[order[a],order[b]]=[order[b],order[a]];update({order});render(false);shell.querySelector('#setup-goal-'+g).focus();}return;
    }
    if(button.dataset.edit){editing=true;moveTo(button.dataset.edit);return;}
    const action=button.dataset.action;
    if(action==='start'){editing=false;moveTo(data.complete?'review':'location');}
    else if(action==='explore'){if(worksheetReturn)returnFromWorksheet();else explore();}
    else if(action==='lookup')lookup();
    else if(action==='confirm-location'){if(mapReady&&data.location&&data.address.trim()){update({location:{pin:[...data.location.pin],confirmed:true}});locationStatus();suggestions=nearbyStreets(data.location.pin).slice(0,5);showMatches();}}
    else if(action==='back'){
      if(priorityReturn){const flow=prioritySteps(),index=flow.indexOf(step);if(index>0)moveTo(flow[index-1]);else returnFromPriorities();return;}
      if(hoursReturn){returnFromHours();return;}
      if(worksheetReturn&&step==='review'){returnFromWorksheet();return;}
      if(editing){editing=false;moveTo('review');}
      else{const steps=M.steps(data),i=steps.indexOf(step);moveTo(i>0?steps[i-1]:'entry');}
    }else if(action==='next'){
      if(!validateStep())return;
      if(priorityReturn){const flow=prioritySteps(),index=flow.indexOf(step);if(index<flow.length-1)moveTo(flow[index+1]);else returnFromPriorities();return;}
      if(hoursReturn){returnFromHours();return;}
      if(step==='review'){data.complete=true;remember();if(worksheetReturn)returnFromWorksheet();else{explore();window.cafeOpportunities?.open();}return;}
      if(editing){editing=false;moveTo('review');}
      else{const steps=M.steps(data);moveTo(steps[steps.indexOf(step)+1]||'review');}
    }else if(action==='current-hours'){futureTab=false;render(false);}
    else if(action==='future-hours'){futureTab=true;render(false);}
    else if(action==='import'){
      loadedLegacy=rentScenario.shopValues();const imported=M.fromLegacy(loadedLegacy);
      for(const k of M.moneyKeys)if(data.money[k]===null&&imported.money[k]!==null)data.money[k]=imported.money[k];
      remember();status('Existing sales, staffing and rent copied where available. Review them; the cost split and owner pay remain unanswered. Your selected location has not changed.');
    }else if(action==='save'||action==='load')profile(action);
    else if(action==='delete-profile')profile('delete');
    else if(action==='clear'&&confirm('Clear this tab’s café setup and location scenarios? Your profile copy and saved places will remain.')){hoursReturn=null;priorityReturn=null;worksheetReturn=null;data=M.blank();entrySeen=false;try{localStorage.removeItem(entryKey);}catch{};window.cafeOpportunities?.clear();remember();moveTo('entry');}
    else if(action==='feedback'){
      const slot=shell.querySelector('#setup-feedback');
      slot.replaceChildren();const p=document.createElement('p');p.textContent=data.otherGoal||'Enter your goal first.';slot.append(p);
      const detail=document.createElement('p');detail.className='setup-note';detail.textContent='Feedback delivery is not connected yet. Nothing has been sent. Only your goal text would be shared after separate permission; no address or financial figures.';slot.append(detail);
    }
  });
  shell.addEventListener('click',event=>{
    if(event.target.closest('#setup-signin')){
      try{sessionStorage.setItem(draftKey,JSON.stringify({scope,data,entrySeen,carry:true}));}catch{}
    }
  });
  async function profile(action){
    if(busy||!personal||ended)return;
    if(action==='save' && !validateStep())return;
    if(action==='save' && M.intervalErrors(data).length){status('Review opening and closing times before saving: '+M.intervalErrors(data).join(', '));return;}
    if(action==='save'&&!confirm('Save your café setup and financial inputs to your private profile? This does not share your Other goal as feedback.'))return;
    if(action==='load'&&!confirm('Open your saved profile setup? This will replace this tab’s setup, unless you edit while it loads.'))return;
    if(action==='delete'&&!confirm(M.profileRemoval.confirmation))return;
    const start=revision, snapshot=copy(data);busy=true;status(action==='save'?'Saving private setup…':action==='delete'?'Deleting saved profile copy…':'Opening saved setup…');
    try{
      const response=await fetch('/api/worksheet',{method:action==='save'?'PUT':action==='delete'?'DELETE':'GET',cache:'no-store',
        headers:{'Content-Type':'application/json','X-Preview-Scope':scope},
        body:action==='save'?JSON.stringify({scenario:{setup:snapshot}}):undefined});
      if(ended)return;
      if(response.status===401){endSession();location.replace('/');return;}
      if(!response.ok)throw Error(response.status===413?'Setup is too long for the existing profile. Shorten the address or custom goal and retry.':'Could not '+action+' your setup. Your tab entries are still here.');
      if(action==='load'){
        if(response.status===204){status('No saved setup found.');return;}
        const row=await response.json();
        if(ended)return;
        if(revision!==start){status('Your newer edits are still here. Open saved setup again if you want to replace them.');return;}
        if(M.valid(row.scenario?.setup))data=row.scenario.setup;
        else if(row.scenario){loadedLegacy=row.scenario;data=M.fromLegacy(row.scenario);status('Older calculator figures opened. Review the imported sales, staffing and rent; complete the cost split and owner pay.');}
        else {status('No saved setup found.');return;}
        remember();editing=false;step='review';render();
      }else if(action==='delete')status(M.profileRemoval.success);
      else status(revision===start?'Setup saved to your private profile.':'The earlier setup was saved. Your newer edits remain in this tab.');
    }catch(error){status(error instanceof TypeError?'Connection unavailable. Your setup remains in this tab.':error.message);}
    finally{busy=false;}
  }
  function endSession(){locationMap?.destroy();locationMap=null;mapReady=false;hoursReturn=null;priorityReturn=null;worksheetReturn=null;ended=true;data=M.blank();try{sessionStorage.removeItem(draftKey);}catch{};shell.replaceChildren();}
  const previousEnd=window.endCafeSetupSession;
  window.endCafeSetupSession=()=>{previousEnd?.();endSession();};
  window.cafeSetup={open:()=>{if(!ended){hoursReturn=null;priorityReturn=null;worksheetReturn=null;startupPending=false;step=data.address.trim()?'review':'entry';editing=false;render();}},
    editPriorities:onReturn=>{if(!ended){hoursReturn=null;worksheetReturn=null;priorityReturn=typeof onReturn==='function'?onReturn:null;startupPending=false;step='goals';editing=true;render();}},
    editHours:onReturn=>{if(!ended){worksheetReturn=null;priorityReturn=null;startupPending=false;step='hours';editing=true;futureTab=false;hoursReturn=typeof onReturn==='function'?onReturn:null;render();}},
    editWorksheet:onReturn=>{if(!ended){hoursReturn=null;priorityReturn=null;worksheetReturn=typeof onReturn==='function'?onReturn:null;startupPending=false;step=data.address.trim()?'review':'entry';editing=false;render();}},
    snapshot:()=>copy(data),hasDraft:()=>!!data.address||M.moneyKeys.some(k=>data.money[k]!==null)};
  const tools=document.querySelector('.app-tools>div');
  if(tools){settingsButton=document.createElement('button');settingsButton.type='button';settingsButton.textContent=data.address.trim()?'Edit my café':'Add my café';settingsButton.onclick=()=>window.cafeSetup.open();tools.prepend(settingsButton);tools.parentElement.querySelector('summary').textContent='Settings';}
  const oldEdit=document.getElementById('edit-shop');
  if(oldEdit){const button=document.createElement('button');button.textContent='Open new café setup';button.type='button';button.onclick=()=>window.cafeSetup.open();oldEdit.after(button);}
  function enterExplore(){
    explore();
    if(typeof navigate==='function'&&(typeof view==='undefined'||view!=='Discovery'))navigate('Discovery');
  }
  function initialScreen(){if(entrySeen)enterExplore();else render(false);}
  async function start(){
    if(data.address.trim()){enterExplore();return;}
    // Preserve every local draft. Only an otherwise blank, personal session reads its saved profile.
    if(!personal||JSON.stringify(data)!==JSON.stringify(M.blank())){initialScreen();return;}
    startupPending=true;active(true);
    const startRevision=revision,controller=new AbortController(),timer=setTimeout(()=>controller.abort(),8000);
    try{
      const response=await fetch('/api/worksheet',{method:'GET',cache:'no-store',headers:{'X-Preview-Scope':scope},signal:controller.signal});
      if(ended||!startupPending||revision!==startRevision)return;
      if(response.status===401){endSession();location.replace('/');return;}
      if(!response.ok)throw Error('Saved café unavailable');
      const row=response.status===204?null:await response.json();
      if(ended||!startupPending||revision!==startRevision)return;
      if(M.valid(row?.scenario?.setup)){
        data=row.scenario.setup;remember();
        if(data.address.trim()){startupPending=false;enterExplore();return;}
      }
      startupPending=false;initialScreen();
    }catch{
      if(!ended&&startupPending&&revision===startRevision){startupPending=false;message='Could not open your saved café. You can retry with Open saved setup.';initialScreen();}
    }finally{clearTimeout(timer);}
  }
  start();
})();

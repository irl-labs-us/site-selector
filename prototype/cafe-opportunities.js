// Owner-led comparisons. Financial assumptions stay in scoped tab storage, never the map score.
(() => {
  'use strict';
  const M=window.cafeSetupModel,scope=document.documentElement.dataset.scope||'offline';
  const storageKey='site-selector-opportunity-session-v1';
  const shell=document.createElement('section');shell.className='setup-app opportunity-app';shell.hidden=true;
  shell.setAttribute('aria-label','Your location opportunities');document.body.append(shell);
  const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const cash=n=>new Intl.NumberFormat('en-US',{style:'currency',currency:'USD',minimumFractionDigits:Math.round(Math.abs(Number(n))*100)%100===0?0:2,maximumFractionDigits:2}).format(n);
  const number=n=>Number.isFinite(n)?new Intl.NumberFormat('en-US',{maximumFractionDigits:0}).format(n):'Unknown';
  const names={sales:'Monthly sales',variableRate:'Variable costs (% of sales)',staffing:'Monthly staffing costs',ownerPay:'Owner pay, separate from staffing',other:'Other monthly operating costs',target:'Desired monthly business profit',extras:'Monthly occupancy extras',askingRent:'Monthly asking base rent',lowerSales:'Lower-sales scenario',higherSales:'Higher-sales scenario'};
  let profile,universe=null,byId=new Map(),drafts={},storefrontDrafts={},active=null,page='list',ended=false,storageError=false;
  const refreshedStorefronts=new Set();
  let storefrontReturn=false;
  const backgrounds=new Map(),limits=new Map();
  const stamp=()=>JSON.stringify([profile.money,profile.ownerInStaffing,profile.format,profile.futureMode,profile.hours,profile.futureHours,
    ...(profile.futureMode==='unknown'?['current-hours-fallback-v2']:[])]);
  const isStorefront=id=>typeof id==='string'&&id.startsWith('storefront:');
  const stampFor=id=>isStorefront(id)?JSON.stringify([stamp(),storefrontDrafts[id]?.identity,refreshedStorefronts.has(id)]):stamp();
  function lock(on){
    for(const node of document.body.children){if(node===shell||node.tagName==='SCRIPT')continue;
      if(on){if(!backgrounds.has(node))backgrounds.set(node,{inert:node.inert,hidden:node.getAttribute('aria-hidden')});node.inert=true;node.setAttribute('aria-hidden','true');}
      else if(backgrounds.has(node)){const before=backgrounds.get(node);node.inert=before.inert;if(before.hidden===null)node.removeAttribute('aria-hidden');else node.setAttribute('aria-hidden',before.hidden);}
    }
    if(!on)backgrounds.clear();
  }
  function catalog(){
    if(universe)return;
    universe=cafeModel.search({weights:cafeModel.defaults()}).blocks.map(b=>{
      const link=b.cafe.link,mit=link?.mit;
      return {id:b.id,label:b.name+' · '+b.bounds.join(' to '),pin:b.pin,modelRank:b.cafe.modelRank,
        weekday:mit?.am??null,weekend:mit?.weekend??null,households:mit?.signals.households??null,jobs:mit?.signals.jobs??null,
        income:mit?.signals.medianIncome??null,incomeMoe:mit?.signals.incomeMoe??null,link};
    });
    byId=new Map(universe.map(c=>[c.id,c]));
    try{
      const stored=JSON.parse(sessionStorage.getItem(storageKey));
      if(stored?.scope===scope && stored.drafts && typeof stored.drafts==='object' && !Array.isArray(stored.drafts)){
        for(const [id,d] of Object.entries(stored.drafts).slice(0,100))if(byId.has(id)&&validDraft(d))drafts[id]=d;
      }
      if(stored?.scope===scope&&stored.storefrontDrafts&&typeof stored.storefrontDrafts==='object'&&!Array.isArray(stored.storefrontDrafts)){
        for(const [id,d] of Object.entries(stored.storefrontDrafts).slice(0,100))if(isStorefront(id)&&id.length<=256&&validDraft(d)&&
          typeof d.label==='string'&&d.label.length<=500&&typeof d.identity==='string'&&d.identity.length<=2000)storefrontDrafts[id]=d;
      }
    }catch{storageError=true;}
  }
  function validDraft(d){
    return d && typeof d==='object' && Object.keys(M.scenarioDefaults(M.blank())).every(k=>d[k]===null || typeof d[k]==='number'&&Number.isFinite(d[k])&&d[k]>=0&&d[k]<=1e9) &&
      typeof d.reviewed==='boolean' && typeof d.reviewStamp==='string' && ['unknown','assumption','quote'].includes(d.rentSource);
  }
  function remember(){
    try{sessionStorage.setItem(storageKey,JSON.stringify({scope,drafts,storefrontDrafts}));storageError=false;}
    catch{storageError=true;}
  }
  function draft(id){
    if(isStorefront(id))return storefrontDrafts[id]||null;
    if(!drafts[id]){
      if(Object.keys(drafts).length>=100)return null;
      drafts[id]={...M.scenarioDefaults(profile),reviewed:false,reviewStamp:'',rentSource:'unknown'};
      remember();
    }
    return drafts[id];
  }
  const ready=(d,id=active)=>!!d?.reviewed && d.reviewStamp===stampFor(id);
  const ranked=()=>M.rankOpportunities(profile,universe,Object.fromEntries(Object.entries(drafts).map(([id,d])=>[id,{...d,reviewed:ready(d,id)}])));
  function scopedRanking(){
    const result=ranked(),selection=window.mapRecommendations?.selection(result);
    if(selection)return {result,groups:[...selection.groups.map(g=>g.rows),...selection.contextGroups],count:selection.eligibleCount};
    // Standalone/older hosts can still open the worksheet without the map module.
    const visible=new Set((radiusRanking().blocks||[]).map(b=>b.id));
    return {result,groups:result.groups.map(g=>g.filter(r=>visible.has(r.candidate.id))).filter(g=>g.length),count:visible.size};
  }
  function close(){shell.hidden=true;document.body.style.overflow='';lock(false);requestAnimationFrame(()=>{if(typeof browseMap!=='undefined'&&browseMap)browseMap.invalidateSize?.();});document.dispatchEvent?.(new Event('cafe-opportunities-change'));}
  function open(id){
    if(ended)return;
    storefrontReturn=false;
    profile=window.cafeSetup.snapshot();
    catalog();
    if(!profile.address.trim()&&(id||!Object.keys(storefrontDrafts).length)){window.cafeSetup.open();return;}
    page=id&&byId.has(id)?'scenario':'list';active=page==='scenario'?id:null;
    shell.hidden=false;document.body.style.overflow='hidden';lock(true);render();
  }
  function resume(id){
    if(ended)return;
    if(!isStorefront(id)){open(id);return;}
    profile=window.cafeSetup.snapshot();catalog();
    if(!storefrontDrafts[id]){open();return;}
    active=id;page='scenario';shell.hidden=false;document.body.style.overflow='hidden';lock(true);render();
  }
  function openStorefront(lead){
    if(ended||!lead||typeof lead.id!=='string'||!lead.id||lead.id.length>245||lead.googlePlaceId)return false;
    profile=window.cafeSetup.snapshot();catalog();
    const id='storefront:'+lead.id,unit=String(lead.unit||lead.leaseDetails?.unit||lead.capture?.unit||'');
    const name=String(lead.name||lead.address||'Saved storefront'),label=(unit&&!name.endsWith(' · '+unit)?name+' · '+unit:name).slice(0,500);
    // Stable source IDs keep units separate. Never match by address or adopt a source's rent.
    const identity=JSON.stringify([lead.address||lead.capture?.address||'',lead.unit||lead.leaseDetails?.unit||lead.capture?.unit||'']).slice(0,2000);
    if(!storefrontDrafts[id]){
      if(Object.keys(storefrontDrafts).length>=100)return false;
      storefrontDrafts[id]={...M.scenarioDefaults(profile),reviewed:false,reviewStamp:'',rentSource:'unknown',label,identity};
    }else{
      if(storefrontDrafts[id].identity!==identity)storefrontDrafts[id].reviewed=false;
      Object.assign(storefrontDrafts[id],{label,identity});
    }
    storefrontReturn=true;refreshedStorefronts.add(id);remember();resume(id);return true;
  }
  function render(focus=true){
    const sourceBack=page==='scenario'&&isStorefront(active)&&storefrontReturn;
    shell.innerHTML='<div class="setup-bar"><button data-op="'+(sourceBack?'source':page==='list'?'map':'back')+'" aria-label="'+(sourceBack?'Back to storefront':page==='list'?'Back to map':'Back to opportunities')+'">←</button><strong>Next Block</strong>'+(page==='scenario'?'<button data-op="map">Map</button>':'')+'</div><div class="setup-content">'+
      (page==='list'?listContent():scenarioContent())+'<p id="op-status" role="status">'+(storageError?'Tab saving is unavailable. Keep this page open to retain your edits.':'')+'</p></div>';
    if(focus){shell.scrollTop=0;shell.querySelector('h1').focus();}
  }
  function coverageText(){
    const c=M.coverage(profile),weights=M.morningWeights(profile);
    const assumption=profile.futureMode==='unknown'?'Using your current café hours for now. ':'';
    if(c.unentered.length)return assumption+'Add the missing '+(profile.futureMode==='different'?'new-location':'current café')+' hours to compare morning traffic. Blank days are not treated as closed.';
    if(!weights)return 'The 8–9 a.m. model does not cover a full open hour in this schedule. Sales opportunity is not assessed.';
    return assumption+weights.weekday+' weekday and '+weights.weekend+' weekend mornings cover 8–9 a.m. These set the traffic shares.'+
      (c.partial.length?' Partial mornings are shown as gaps and excluded from this calculation.':'')+' All other hours are unmeasured.';
  }
  function scheduleAssumption(){
    const missing=M.coverage(profile).unentered.length;
    if(profile.futureMode!=='unknown'&&!missing)return '';
    return '<div class="setup-note op-hours"><span>'+(profile.futureMode==='unknown'?'Using your current café hours for now.':'')+
      (missing?' '+(profile.futureMode==='different'?'Add the missing new-location hours':'Add your current café hours')+' to compare morning traffic.':'')+
      '</span><button data-op="hours">Edit hours</button></div>';
  }
  function listContent(){
    if(!profile.address.trim())return '<h1 tabindex="-1">Your storefront scenarios</h1><p>You can enter location assumptions without a current café. Add your café to use its figures as a starting point for new scenarios.</p><button data-op="worksheet">Edit café worksheet</button>'+savedStorefronts();
    const {result,groups,count}=scopedRanking();
    const chosen=profile.order.filter(g=>profile.goals.includes(g)),total=Object.values(result.weights).reduce((a,b)=>a+b,0);
    return '<h1 tabindex="-1">Your recommendations</h1><p>Look for improvements on your current café. Your address is a reference, not a similarity target.</p>'+
      scheduleAssumption()+
      '<div class="setup-actions"><button data-op="worksheet">Edit café worksheet</button></div>'+
      '<details><summary>How your priorities affect this list</summary><ol>'+chosen.map(g=>'<li>'+esc(M.goals[g][0])+' · '+Math.round(100*result.weights[g]/total)+'% preference</li>').join('')+'</ol>'+
      '<p>Provisional descending weights, not a calibrated business-success model. Scores use tied evidence percentiles among the '+number(universe.length)+' café-model block faces, where data exists. Missing evidence is never replaced with an average.</p>'+
      '<p>Only locations with the same assessed priorities are ordered together. Within a partial group, weights are redistributed over its assessed priorities. Groups are separate comparisons, not a single overall rank. The café model selects the shortlist; your priorities order stretches with comparable evidence. Scenario percentiles use only reviewed scenarios.</p><p>'+esc(coverageText())+'</p>'+
      '<p>Selected customer groups have equal influence. Weekend traffic is a proxy, not an identified visitor count. Commuters, staffing feasibility and storefront fit stay unassessed without evidence. Household income is context, never automatically “better”.</p></details>'+
      (profile.otherGoal?'<p class="setup-note">Your Other goal is saved privately in the worksheet and does not affect this order.</p>':'')+
      '<p class="muted">'+number(count)+' eligible block '+(count===1?'face':'faces')+' in the current map area and filters. No setup rent ceiling is applied.</p>'+
      (!groups.length?'<p>No locations match the current filters. Open the map to adjust them.</p>':groups.map((group,i)=>{
        const first=group[0],label=!first.assessed.length?'More places to explore':'Places to explore';
        return '<section><h2>'+label+'</h2><p class="muted">'+(first.assessed.length?'Based on: '+first.assessed.map(g=>esc(M.goals[g][0])).join(', ')+'.':'Café-model order; your priorities still need checking.')+'</p>'+
          group.slice(0,limits.get(first.signature)||3).map(row=>card(row)).join('')+(group.length>(limits.get(first.signature)||3)?'<button data-op-more="'+i+'">Show 3 more in this evidence group</button><p class="muted">Showing '+(limits.get(first.signature)||3)+' of '+number(group.length)+'.</p>':'')+'</section>';
      }).join(''))+savedStorefronts();
  }
  function savedStorefronts(){
    const entries=Object.entries(storefrontDrafts);
    return entries.length?'<section><h2>Saved storefront scenarios</h2><p>Separate financial what-ifs. These do not enter the block recommendations.</p>'+entries.map(([id,d])=>'<article class="op-card"><h3>'+esc(d.label)+'</h3><button data-op-scenario="'+esc(id)+'">Sales & rent scenario</button></article>').join('')+'</section>':'';
  }
  function card(row){
    const c=row.candidate,first=row.assessed[0],f=row.financial;
    const reason=first==='profit'?'Scenario profit '+cash(f.central.profit)+'/month after owner pay.':
      first==='risk'?'Operating break-even sales cushion: '+Math.round(row.raw.risk*100)+'%.':
      first==='sales'?'Modeled morning activity: '+number(row.raw.sales)+'/hour across your fully covered mornings.':
      first==='customers'?'Customer signals: '+profile.customers.filter(k=>k!=='commuters'&&Number.isFinite(row.raw[k])).map(k=>({residents:'nearby residents',workers:'nearby workers',weekend:'weekend activity (traffic proxy)'}[k])).join(', ')+'.':
      'Add evidence or a reviewed scenario to assess your priorities.';
    const pending=profile.order.filter(g=>profile.goals.includes(g)&&row.states[g]!=='assessed');
    return '<article class="op-card"><h3>'+esc(c.label)+'</h3><p>'+esc(reason)+'</p>'+
      '<div class="setup-actions"><button class="primary" data-op-block="'+esc(c.id)+'">Inspect block</button><button data-op-scenario="'+esc(c.id)+'">Sales & rent scenario</button></div>'+
      '<details><summary>Evidence and priority details</summary>'+(pending.length?'<p>Still to check: '+pending.map(g=>esc(M.goals[g][0])).join(', ')+'.</p>':'')+goalLines(row)+'</details></article>';
  }
  function goalLines(row){
    const c=row.candidate,origin=discoveryEvidence.lookup(profile.origin,{});
    const compare=(value,base,unit)=>!Number.isFinite(value)?'Unknown':number(value)+unit+(Number.isFinite(base)?' vs '+number(base)+unit+' at your selected stretch':' · current-stretch evidence unknown');
    return '<ul class="op-goals">'+profile.order.filter(g=>profile.goals.includes(g)).map(g=>{
      let text='';
      if(g==='sales')text='Modeled 8–9 a.m.: weekday '+compare(c.weekday,origin?.am,'/hr')+'; weekend '+compare(c.weekend,origin?.weekend,'/hr')+'.';
      if(g==='customers')text=profile.customers.length?profile.customers.map(k=>k==='residents'?'Nearby households: '+compare(c.households,origin?.signals.households,''):
        k==='workers'?'Nearby jobs: '+compare(c.jobs,origin?.signals.jobs,''):k==='weekend'?'Weekend traffic proxy: '+compare(c.weekend,origin?.weekend,'/hr'):'Commuters: no identifying evidence').join('; '):'Choose customer groups in your worksheet.';
      if(g==='profit')text=row.financial?.central?.profit!==null && row.financial?.central?.profit!==undefined?'Scenario profit '+cash(row.financial.central.profit)+'/month after owner pay.':'Needs a reviewed sales/cost scenario, asking rent and extras.';
      if(g==='risk')text=row.raw.risk!==null?'Operating break-even sales cushion: '+Math.round(row.raw.risk*100)+'%. A larger cushion means sales can fall further before an operating loss.':'Needs a reviewed scenario and asking rent with a positive contribution margin.';
      if(g==='staffing')text='Staffing feasibility not established. '+coverageText();
      if(g==='space')text='Storefront facts not confirmed. '+spaceText();
      const state=row.states[g],share=row.shares[g];
      return '<li><strong>'+esc(M.goals[g][0])+'</strong> <small>'+esc(state)+(share!==undefined?' · '+Math.round(share*100)+'% of this group’s score':'')+'</small>'+esc(text)+'</li>';
    }).join('')+'</ul>';
  }
  function spaceText(){
    const s=profile.space;
    return [s.area!==null?number(s.area)+' sq ft usable indoor area':null,s.kitchen?'Kitchen/build-out':null,s.restroom?'Restroom':null,s.stepFree?'Step-free entrance':null].filter(Boolean).join('; ')+' — confirm at an actual unit.';
  }
  function field(key,d){
    const val=d[key]===null?'':key==='variableRate'?d[key]*100:d[key];
    return '<label for="op-'+key+'">'+esc(names[key])+'</label><div class="money-input"><span id="op-'+key+'-unit">'+(key==='variableRate'?'%':'$/month')+'</span><input id="op-'+key+'" aria-describedby="op-'+key+'-unit" data-op-field="'+key+'" type="number" min="0" max="1000000000" step="'+(key==='variableRate'?'any':'0.01')+'" inputmode="decimal" value="'+esc(val)+'"></div>';
  }
  function scenarioContent(){
    const storefront=isStorefront(active),d=draft(active),c=storefront?{label:d?.label}:byId.get(active);
    if(!d)return '<h1 tabindex="-1">Scenario limit reached</h1><p>This tab holds up to 100 location drafts. Existing drafts are preserved.</p><button data-op="list">Back to opportunities</button>';
    const income=c.income==null?'Unknown':cash(c.income)+(Number.isFinite(c.incomeMoe)?' ± '+cash(c.incomeMoe)+' (90% margin of error)':'');
    return '<h1 tabindex="-1">Sales & rent scenario</h1><p>'+esc(c.label)+'</p>'+scheduleAssumption()+'<div class="setup-actions"><button data-op="worksheet">Edit café worksheet</button></div><p class="setup-note">An editable what-if, not a revenue forecast. Starting figures repeat your current café as an assumption where entered. No sales uplift is inferred from traffic or household income.</p>'+
      (storefront?'<p class="setup-note">This storefront has its own financial assumptions. Enter asking rent and extras yourself; listing terms are not copied. It does not enter the block rankings.</p>'+
        (!refreshedStorefronts.has(active)?'<p>Saved scenario only: the source has not been refreshed in this page. Reopen the storefront to check its current address and unit before relying on these assumptions.</p>':''):
      '<details><summary>Compare location evidence</summary><p>'+esc(coverageText())+'</p>'+goalLines(ranked().rows.find(r=>r.candidate.id===active))+
      '<p>Median household income: '+esc(income)+'. Resident income is not café spending.</p>'+evidenceSource(c)+
      '<p>Actual rent, availability, usable space and build-out remain unverified. '+esc(spaceText())+'</p></details>')+
      field('sales',d)+field('variableRate',d)+
      '<details class="op-costs"><summary>Review operating costs and profit target</summary>'+['staffing','ownerPay','other','target'].map(k=>field(k,d)).join('')+
      '<small>Owner pay is separate here. If included in staffing, its starting separate amount is zero; do not count it twice. Current rent is used only for the current-café baseline.</small></details>'+
      field('extras',d)+'<small>Unknown until entered. Enter 0 only if you expect no charges beyond base rent.</small>'+
      '<details><summary>Compare an asking rent (optional)</summary>'+field('askingRent',d)+
      '<label for="op-rent-source">Where did this rent come from?</label><select id="op-rent-source"><option value="unknown" '+(d.rentSource==='unknown'?'selected':'')+'>Not specified</option><option value="assumption" '+(d.rentSource==='assumption'?'selected':'')+'>My assumption</option><option value="quote" '+(d.rentSource==='quote'?'selected':'')+'>A listing or quote I have</option></select><small>This source is owner-reported; the app has not verified the quote.</small></details>'+
      '<label class="setup-choice"><input id="op-reviewed" type="checkbox" '+(ready(d)?'checked':'')+'>I reviewed sales, costs and owner pay for this location, format and schedule.</label>'+
      '<div id="op-results" aria-live="polite">'+results(d)+'</div>'+
      '<details><summary>Try lower and higher sales</summary><p>Enter your own what-ifs. These are not confidence bounds; no percentage range is assumed.</p>'+field('lowerSales',d)+field('higherSales',d)+'<div id="op-range">'+rangeResults(d)+'</div></details>'+
      '<p class="muted">Scenario edits stay in this tab, including on reload. They are not included in the private café-profile save. Taxes, debt, reserves and fit-out recovery are excluded unless entered in costs.</p>'+
      (storefront?'':'<div class="setup-actions"><button class="primary" data-op-block="'+esc(c.id)+'">Inspect block</button></div>');
  }
  function evidenceSource(c){return '<p class="muted">'+(c.link?'Same-street modeled stretch, approximately '+number(c.link.metres)+' m from the café-model face; it is not an entrance count. Catchments describe that stretch midpoint.':'No linked same-street traffic stretch; evidence not assessed.')+
    ' Traffic: MIT NYCWalks model, 2018–19, 8–9 a.m. Households: ACS 2020–24, area allocation within 400 straight-line meters. Jobs: LODES 2023 primary jobs within 400 m, not people present at a given hour. Income: ACS 2020–24 containing block group, 2024 dollars. Café-presence rank is not a business-success forecast.</p>';}
  function results(d){
    const f=M.financialScenario(profile,d);
    if(!ready(d))return '<p class="setup-note">Review the assumptions above before using these results. Changed café figures, format or hours require another review.</p>';
    if(f.missing.length)return '<p class="setup-note">Still needed: '+f.missing.map(k=>esc(names[k])).join(', ')+'. Blank means unknown.</p>';
    const c=f.central,base=M.baseline(profile).profit;
    return '<div class="setup-summary">'+(c.capacity<0?'Monthly shortfall before base rent':'Scenario base-rent capacity')+'<strong>'+cash(Math.abs(c.capacity))+'/month</strong><small>Preserves the desired profit after owner pay under the entered assumptions. This is not an asking rent.</small></div>'+
      '<p>Sales '+cash(c.sales)+' − variable costs '+cash(c.variable)+' − staffing, owner pay, other costs and extras '+cash(c.fixed)+' − target '+cash(d.target)+'.</p>'+
      (d.askingRent===null?'<p>Enter an asking rent to compare profit, rent headroom and operating break-even.</p>':
        '<p>Asking base rent: '+cash(d.askingRent)+' ('+esc(d.rentSource==='quote'?'owner-reported listing/quote':d.rentSource==='assumption'?'your assumption':'source unspecified')+'). Scenario business profit after owner pay: <strong>'+cash(c.profit)+'/month</strong>.'+
        (base===null?' Current-café profit is incomplete.':' Current café: '+cash(base)+'/month; change '+cash(c.changeFromCurrent)+'/month.')+'</p><p>Above/below desired profit: '+cash(c.targetGap)+'/month. Rent headroom: '+cash(f.rentHeadroom)+'/month.</p>'+
        (f.noFiniteBreakEven?'<p class="setup-note">No finite operating break-even with this nonpositive contribution margin. More sales do not cover fixed costs under these assumptions.</p>':
          '<p>Operating break-even sales: '+cash(f.breakEven)+'/month. '+(f.targetSales===null?'No sales level meets the positive profit target with this contribution margin.':'Sales needed to also meet your profit target: '+cash(f.targetSales)+'/month.')+(f.margin<=0?' With no fixed costs, zero sales breaks even; positive sales do not generate a contribution toward profit.':'')+'</p>'));
  }
  function rangeResults(d){
    if(!ready(d))return '<p>Review the location assumptions first.</p>';
    const f=M.financialScenario(profile,d);
    if(!f.central)return '<p>Complete the central scenario first.</p>';
    let out='';
    for(const [key,label] of [['lower','Lower sales'],['higher','Higher sales']]){
      const row=f[key];
      if(!row)continue;
      const invalid=key==='lower'?row.sales>f.central.sales:row.sales<f.central.sales;
      out+='<p>'+label+': '+(invalid?'Check that this is '+(key==='lower'?'below':'above')+' the central sales assumption.':cash(row.sales)+'/month sales; '+(row.capacity<0?'shortfall before base rent ':'base-rent capacity ')+cash(Math.abs(row.capacity))+'/month'+(row.profit===null?'':'; profit at entered rent '+cash(row.profit)+'/month'))+'</p>';
    }
    return out||'<p>No lower/higher sales assumptions entered.</p>';
  }
  shell.addEventListener('input',event=>{
    const key=event.target.dataset.opField;if(!key)return;
    const el=event.target;if(!el.checkValidity()){shell.querySelector('#op-status').textContent='Check this amount. The last valid value is retained.';return;}
    const d=draft(active);d[key]=el.value===''?null:Number(el.value)/(key==='variableRate'?100:1);
    // A changed central assumption needs explicit review again; range edits are already labeled what-ifs.
    if(!['lowerSales','higherSales'].includes(key)){d.reviewed=false;shell.querySelector('#op-reviewed').checked=false;}
    remember();shell.querySelector('#op-results').innerHTML=results(d);shell.querySelector('#op-range').innerHTML=rangeResults(d);
    shell.querySelector('#op-status').textContent=storageError?'Tab saving is unavailable; keep this page open.':'Edits kept in this tab.';
  });
  shell.addEventListener('change',event=>{
    if(event.target.id==='op-reviewed'){
      const invalid=shell.querySelector('input:invalid');if(invalid){event.target.checked=false;invalid.reportValidity();return;}
      const d=draft(active);d.reviewed=event.target.checked;d.reviewStamp=stampFor(active);remember();shell.querySelector('#op-results').innerHTML=results(d);shell.querySelector('#op-range').innerHTML=rangeResults(d);
    }else if(event.target.id==='op-rent-source'){draft(active).rentSource=event.target.value;remember();shell.querySelector('#op-results').innerHTML=results(draft(active));}
  });
  shell.addEventListener('click',event=>{
    const button=event.target.closest('button');if(!button)return;event.preventDefault();
    if(button.dataset.opMore!==undefined){const group=scopedRanking().groups[Number(button.dataset.opMore)];if(group){limits.set(group[0].signature,(limits.get(group[0].signature)||3)+3);render(false);}return;}
    if(button.dataset.opScenario){storefrontReturn=false;resume(button.dataset.opScenario);return;}
    if(button.dataset.op==='source'){close();return;}
    if(button.dataset.opBlock){const id=button.dataset.opBlock;close();activeBlockId=id;navigate('Block detail');return;}
    if(button.dataset.op==='worksheet'){const id=page==='scenario'?active:null;close();window.cafeSetup.editWorksheet(()=>resume(id));return;}
    if(button.dataset.op==='hours'){const id=page==='scenario'?active:null;close();window.cafeSetup.editHours(()=>resume(id));return;}
    if(button.dataset.op==='map'){close();navigate('Discovery');if(document.body.dataset.explorerMode!=='map')document.querySelector('button[data-explorer-mode]')?.click();return;}
    if(button.dataset.op==='list'||button.dataset.op==='back'&&page==='scenario'){page='list';render();return;}
    if(button.dataset.op==='back')close();
  });
  document.addEventListener('click',event=>{const button=event.target.closest('[data-owner-scenario]');if(button){event.preventDefault();open(button.dataset.ownerScenario);}});
  const tools=document.querySelector('.app-tools>div');
  if(tools){const button=document.createElement('button');button.textContent='My opportunities';button.onclick=()=>open();tools.prepend(button);}
  const previousEnd=window.endCafeSetupSession;
  window.endCafeSetupSession=()=>{ended=true;drafts={};storefrontDrafts={};refreshedStorefronts.clear();try{sessionStorage.removeItem(storageKey);}catch{}close();shell.replaceChildren();previousEnd?.();};
  // Read the same reviewed scenarios and evidence groups as the opportunities view.
  // Consumers get a fresh profile/result; no second ranking or financial store.
  function mapSnapshot(){if(ended)return null;profile=window.cafeSetup.snapshot();catalog();return {profile,result:ranked()};}
  window.cafeOpportunities={open,openStorefront,mapSnapshot,clear:()=>{drafts={};storefrontDrafts={};refreshedStorefronts.clear();try{sessionStorage.removeItem(storageKey);}catch{}if(!shell.hidden){page='list';render();}document.dispatchEvent?.(new Event('cafe-opportunities-change'));}};
})();

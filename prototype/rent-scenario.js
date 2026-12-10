// Owner-entered scenarios; retained shop and location inputs are reference data only.
const rentScenario = (() => {
  const form = $('scenario-form');
  const shopFields = form.querySelector('fieldset');
  const setup = document.createElement('dialog');
  setup.id = 'shop-setup';
  setup.setAttribute('aria-labelledby','shop-setup-title');
  setup.innerHTML = `<form id="shop-form" autocomplete="off">
    <h1 id="shop-setup-title" tabindex="-1">My shop figures</h1>
    <p>Review your saved current-shop inputs. New-location scenarios use assumptions you enter separately.</p>
    <p id="shop-return-block"></p>
    <div class="workspace-actions"><button class="primary" type="submit">Save in this tab and return</button>
    <button type="button" id="cancel-shop">Cancel</button></div>
  </form>`;
  document.body.append(setup);
  const shopForm = $('shop-form');
  shopForm.querySelector('.workspace-actions').before(shopFields);
  $('shop-return-block').insertAdjacentHTML('beforebegin','<p>Use for this session. Your figures stay in this tab unless you explicitly save a private profile copy where available.</p>');
  const summary = document.createElement('section');
  summary.className = 'shop-figures-summary';
  summary.innerHTML = '<h3>My shop figures</h3><p id="shop-summary"></p><button type="button" id="edit-shop">Set up my shop</button>';
  const choice=document.createElement('section');
  choice.innerHTML = `<label>Start your estimate<select id="estimate-source">
    <option value="projection">Enter location assumptions</option><option value="example">Try an example</option>
    <option value="shop">Review saved shop and location inputs</option></select></label>
    <p>Use for this session. Your figures stay in this tab.</p>`;
  const source=choice.querySelector('select');
  const assumptions=document.createElement('fieldset');
  assumptions.hidden=true;
  assumptions.innerHTML='<legend>One month at this location</legend><p id="projection-context"></p><p>Enter the costs you expect at this location, including supplies, staffing, your pay and occupancy extras. Count each cost once, and exclude base rent. Blank means unknown.</p>';
  const projectionFields=[['orders','Transactions per month'],['ticket','Average sale ($)'],['labor','Monthly labor ($)'],['costs','Other monthly costs, excluding base rent ($)'],['profit','Target monthly profit ($)']];
  const example={orders:2000,ticket:8,labor:7000,costs:4500,profit:2000};
  let projections={};
  for(const [key,label] of projectionFields){
    const row=document.createElement('label');
    row.textContent=label;
    const input=document.createElement('input');
    input.type='number';input.min=key==='ticket'?'0.01':'0';input.step=key==='orders'?'1':'0.01';
    input.dataset.projection=key;row.append(input);assumptions.append(row);
    input.oninput=()=>{projectionDraft()[key]=input.value;};
  }
  const candidateFields=form.querySelector('fieldset');
  const method=$('rent-scenario').querySelector('.rent-estimate > details');
  $('scenario-heading').nextElementSibling.textContent='Estimate base-rent capacity from sales and costs you enter. Foot traffic does not predict sales in this calculator.';
  function projectionDraft(){
    const key=JSON.stringify([activeSite,source.value]);
    return projections[key] ||= source.value==='example'?{...example}:{};
  }
  function displaySource(){
    const projecting=source.value!=='shop';
    candidateFields.hidden=projecting;candidateFields.disabled=projecting;
    summary.hidden=projecting;assumptions.hidden=!projecting;
    if(method)method.hidden=!projecting;
    if(projecting){
      const draft=projectionDraft();
      for(const input of assumptions.querySelectorAll('input'))input.value=draft[input.dataset.projection]??'';
      $('projection-context').textContent=(source.value==='example'?'Fictional example · edits stay in this example. ':'Your assumptions. ')+
        (byId.get(fields.candidate.value)?.label || 'A location can be assessed without a modeled street match')+'. These are editable assumptions, not a revenue forecast.';
    }
  }
  source.onchange=()=>{displaySource();render();};
  form.prepend(choice,summary,assumptions);
  const fields = Object.fromEntries([...shopForm.elements,...form.elements]
    .filter(field=>field.name).map(field=>[field.name,field]));
  const shopNames = ['origin','ticket','transactions','labor','costs','rent'];
  const siteNames = ['area','profit','newTicket','newLabor','newCosts'];
  let beforeSetup = null;
  let currentCeiling = null;
  let siteDrafts = new Map();
  const groups = new Map(censusHeatmap.features.map(({properties:p})=>[p.geoid,p]));
  const streets = discoveryCorridors.map((row,index)=>({
    id:row.slice(0,5).join('|'), label:row[0]+' · '+row[1]+' to '+row[2],
    x:row[3], y:row[4], group:groups.get(row[10]), eligible:eligibleCorridors[index]
  })).filter(street=>street.eligible && street.group && street.group.siteEligible!==false);
  const byId = new Map(streets.map(street=>[street.id,street]));
  const places = ['origin','candidate'];
  const collator = new Intl.Collator('en',{numeric:true,sensitivity:'base'});
  const catalog = [...streets].sort((a,b)=>collator.compare(a.label,b.label));
  let originReady = false;
  for (const street of catalog) {
    street.search = brooklynLocationSearch.normalize(street.label);
    street.road = brooklynLocationSearch.normalize(street.label.split(' · ')[0]);
  }
  function matches(query, preferNamedStreet=false) {
    if (!query) return [];
    const hits = brooklynLocationSearch.resolve(query);
    if (hits.length && !hits.every(hit=>hit.label.includes(' to '))) {
      const named=new Set(hits.flatMap(hit=>hit.streets || []).map(brooklynLocationSearch.normalize));
      const distances = streets.map(street=>({street,preferred:preferNamedStreet && named.has(street.road),meters:Math.min(...hits.map(({pin:[x,y]})=>
        Math.hypot((x-street.x)*84500,(y-street.y)*111100)))}));
      return distances.filter(row=>row.meters<=400).sort((a,b)=>Number(b.preferred)-Number(a.preferred)||a.meters-b.meters).slice(0,12).map(row=>row.street);
    }
    const normalized=brooklynLocationSearch.normalize(query.replace(/,?\s+Brooklyn(?:,?\s+(?:NY|New York))?(?:\s+112\d{2})?$/i,''));
    const terms=normalized.split(/\s+/);
    const exact=catalog.filter(street=>street.road===normalized);
    if(exact.length)return exact;
    return catalog.filter(street=>terms.every(term=>street.search.includes(term)));
  }
  function options(name, rows, selected='') {
    const select=fields[name];
    const choices=document.createDocumentFragment();
    choices.append(new Option(rows.length?'Choose a street stretch':'Search for a Brooklyn location',''));
    for (const street of rows) choices.append(new Option(street.label,street.id));
    select.replaceChildren(choices);
    select.value=selected;
  }
  // A search is a draft; only Confirm changes the origin used by calculations.
  let originPending=false, originRows=[], originChoice='';
  const originSelect=$('origin-choice');
  function renderOrigin() {
    const street=byId.get(originPending?originChoice:fields.origin.value);
    $('origin-match').hidden=!street && !originPending;
    $('origin-match-kind').textContent=originPending?'Suggested stretch':'Selected shop location';
    $('origin-suggestion').textContent=street?street.label+' · Brooklyn':'No matching stretch';
    $('origin-confirm').hidden=!originPending || !street;
    $('origin-cancel').hidden=!originPending;
    if(!originPending) $('origin-status').textContent='';
  }
  function resetOriginSearch() {
    originPending=false;originRows=[];originChoice='';
    $('origin-search').value='';
    $('origin-alternatives').hidden=true;
    $('origin-change').setAttribute('aria-expanded','false');
    renderOrigin();
  }
  function originAlternatives(rows,selected) {
    originSelect.replaceChildren(new Option('Choose the stretch by your entrance',''),
      ...rows.map(street=>new Option(street.label,street.id)));
    originSelect.value=selected || '';
  }
  function canSaveShop() {
    if(!originPending)return true;
    $('origin-status').textContent='Confirm a location or cancel the search before saving.';
    $('origin-search').focus();
    return false;
  }
  $('origin-search').oninput=event=>{
    const query=event.target.value.trim();
    if(!query){resetOriginSearch();render();return;}
    originPending=true;originRows=matches(query,true);originChoice=originRows[0]?.id || '';
    originAlternatives(originRows,originChoice);
    $('origin-status').textContent=(originRows.length?'Review the suggested stretch before confirming.':'No matching stretch. Try a street or intersection, or choose from the catalog.')+
      (fields.origin.value?' Still using '+byId.get(fields.origin.value).label+' until you confirm.':'');
    renderOrigin();render();
  };
  $('origin-change').onclick=()=>{
    if(!originPending){originPending=true;originRows=catalog;originChoice=fields.origin.value;}
    originAlternatives(originRows.length?originRows:catalog,originChoice);
    $('origin-alternatives').hidden=false;
    $('origin-change').setAttribute('aria-expanded','true');
    renderOrigin();originSelect.focus();
  };
  originSelect.onchange=()=>{originChoice=originSelect.value;renderOrigin();};
  $('origin-confirm').onclick=()=>{
    if(!byId.has(originChoice))return;
    fields.origin.value=originChoice;
    resetOriginSearch();refreshRecommendations();render();
    // Profile saves must observe confirmation as an edit, just like typing.
    fields.origin.dispatchEvent(new Event('input',{bubbles:true}));
    $('origin-change').focus();
  };
  $('origin-cancel').onclick=()=>{resetOriginSearch();render();$('origin-search').focus();};
  $('origin-search').onkeydown=event=>{
    if(event.key==='Enter'){event.preventDefault();if(!$('origin-confirm').hidden)$('origin-confirm').focus();}
  };
  const recommendations=$('rent-recommendations');
  let activeSite='';
  function leadSite() {return activeSite.startsWith('lead:');}
  function editStreet(id) {
    // A storefront can acquire or change its traffic stretch without changing its costs.
    if (!leadSite()) switchSite(id);
  }
  // Café-model blocks reach the worksheet through their linked MIT stretch (cafe-block-links.js).
  const mitId=id=>typeof cafeModel!=='undefined'&&cafeModel.isId(id)?cafeBlockLinks.links[id]?.[0]??null:id;
  function refreshRecommendations() {
    if(!originReady){
      originReady=true;
      options('origin',catalog,fields.origin.value);
    }
    const ranked=radiusSearch.result || radiusRanking();
    const seen=new Set();
    const choices=ranked.recommendations.map(block=>({...block,id:mitId(block.id)})).filter(block=>
      block.score!==null && block.id && block.id!==fields.origin.value && byId.has(block.id) && !seen.has(block.id) && seen.add(block.id) &&
      Number.isFinite(byId.get(block.id).group[fields.day.value==='weekend'?'weekendTraffic':'weekdayTraffic'])
    ).slice(0,3);
    recommendations.replaceChildren(new Option('Choose a map recommendation',''));
    for(const block of choices) recommendations.add(new Option(byId.get(block.id).label,block.id));
    recommendations.value=choices.some(block=>block.id===fields.candidate.value)?fields.candidate.value:'';
    recommendations.disabled=!choices.length;
    $('rent-recommendation-help').textContent=choices.length?'Top blocks for your current map area and filters.':'No ranked blocks match these filters. Search for a location or adjust the map.';
  }
  function switchSite(id) {
    if (activeSite === id) return;
    if (activeSite) siteDrafts.set(activeSite,readFields(['candidate',...siteNames]));
    const saved=siteDrafts.get(id);
    if (activeSite || saved) {
      for (const name of siteNames) fields[name].value=saved?.[name] ?? '';
    }
    activeSite=id;
  }
  function chooseCandidate(id,leadId) {
    id=mitId(id);
    const key=leadId?'lead:'+leadId:id || '';
    const previousStreet=key===activeSite?fields.candidate.value:siteDrafts.get(key)?.candidate;
    const street=byId.get(leadId && previousStreet || id);
    switchSite(key);
    if(!street){
      $('candidate-search').value='';
      options('candidate',[]);
      refreshRecommendations();render();return;
    }
    $('candidate-search').value=street.label;
    options('candidate',[street],street.id);
    refreshRecommendations();
    render();
  }
  function openMapBlock(id) {
    id=mitId(id);
    if(!byId.has(id))return;
    if(!isScoutView())navigate('Discovery');
    chooseCandidate(id);
    if(window.areaExplorer)areaExplorer.openCalculator();
    else document.body.classList.add('calculator-open');
    $('rent-panel').scrollIntoView({block:'start'});
    if (source.value!=='shop' || fields.origin.value) $('scenario-heading').focus();
    else $('edit-shop').focus();
  }
  function groupStreet(geoid) {
    const ranked=radiusSearch.result?.recommendations.find(block=>block.geoid===geoid);
    return byId.get(mitId(ranked?.id)) || streets.find(street=>street.group.geoid===geoid);
  }
  recommendations.onchange=()=>{if(recommendations.value)chooseCandidate(recommendations.value);};
  $('rent-pick-map').onclick=()=>navigate('Discovery');
  fields.origin.onchange=refreshRecommendations;
  fields.day.onchange=refreshRecommendations;
  fields.candidate.onchange=()=>{editStreet(fields.candidate.value);refreshRecommendations();render();};
  const number = name=>fields[name].value!=='' && fields[name].validity.valid ? fields[name].valueAsNumber : null;
  const cash = n=>n.toLocaleString('en-US',{style:'currency',currency:'USD',maximumFractionDigits:2});
  const count = n=>n.toLocaleString('en-US',{maximumFractionDigits:1});
  function traffic(name) {
    const street=byId.get(fields[name].value);
    const value=street?.group[fields.day.value==='weekend'?'weekendTraffic':'weekdayTraffic'];
    const searching=$(name+'-search').value.trim();
    $(name+'-traffic').textContent=street?(Number.isFinite(value)?
      count(value)+' modeled pedestrians/hr per segment · block group '+street.group.geoid:
      'No MIT traffic estimate for this block group.'):searching && fields[name].options.length===1?
        'No matching stretch. Try a Brooklyn street or nearby intersection.':searching?'Choose the stretch that contains the storefront.':'';
    if(name==='origin' && originPending && street) {
      $('origin-traffic').textContent='Still using '+street.label+' · '+$('origin-traffic').textContent;
    }
    return Number.isFinite(value)?value:null;
  }
  function render() {
    currentCeiling=null;
    window.storeRentDraft?.();
    renderOrigin();
    displaySource();
    traffic('origin');traffic('candidate');
    const ticket=number('ticket'), sales=number('transactions'), rent=number('rent'), labor=number('labor'), costs=number('costs');
    const revenue=ticket!==null && sales!==null?ticket*sales:null;
    $('base-results').textContent=revenue===null?'':cash(revenue)+' monthly revenue'+
      ([rent,labor,costs].every(n=>n!==null)?' · '+cash(revenue-rent-labor-costs)+' after rent, labor and other entered costs.':'.');
    const shop=byId.get(fields.origin.value);
    $('shop-summary').textContent=[shop?.label,sales!==null?count(sales)+' transactions/month':'',ticket!==null?cash(ticket)+' average sale':''].filter(Boolean).join(' · ') || 'No saved current-shop inputs. You can enter a new-location scenario without them.';
    $('edit-shop').textContent=Object.keys(shopValues()).length?'Review shop figures':'Set up my shop';
    const out=$('scenario-results');
    if(source.value==='shop'){
      out.textContent='Automatic traffic-to-sales projections have been retired. Your saved shop and location inputs are retained for reference. Choose Enter location assumptions to calculate base-rent capacity; no saved amounts are copied or converted automatically.';
      return;
    }
    const inputs=Array.from(assumptions.querySelectorAll('input'));
    if(inputs.some(input=>!input.value||!input.validity.valid)){out.textContent='Enter the five monthly assumptions. Use 0 for a cost or profit target when appropriate.';return;}
    const [orders,averageSale,monthlyLabor,otherCosts,profit]=inputs.map(input=>input.valueAsNumber);
    const ceiling=Math.round((orders*averageSale-monthlyLabor-otherCosts-profit)*100)/100;
    if(!Number.isFinite(ceiling)){out.textContent='Enter figures within a usable range.';return;}
    currentCeiling=ceiling;
    out.textContent=(source.value==='example'?'Fictional example · ':'Your scenario · ')+(ceiling<0?'Monthly shortfall before base rent: '+cash(-ceiling):cash(ceiling)+'/month base-rent capacity')+
      '. '+count(orders)+' transactions × '+cash(averageSale)+' − '+cash(monthlyLabor)+' labor − '+cash(otherCosts)+' other costs − '+cash(profit)+' profit target. Assumes the sales and costs you entered; this is not an asking rent.';
  }
  $('candidate-search').oninput=event=>{
    options('candidate',matches(event.target.value.trim()));
    editStreet('');recommendations.value='';
    render();
  };
  function readFields(names) {
    return Object.fromEntries(names.filter(name=>fields[name].value!=='').map(name=>
      [name,fields[name].type==='number'?fields[name].valueAsNumber:fields[name].value]));
  }
  function shopValues() {return readFields(shopNames);}
  function applyShop(data) {
    $('origin-search').value='';
    options('origin',catalog,data.origin || '');
    for (const name of shopNames) if(name!=='origin') fields[name].value=data[name] ?? '';
    resetOriginSearch();
  }
  $('edit-shop').onclick=()=>{
    beforeSetup=shopValues();
    const candidate=byId.get(fields.candidate.value);
    $('shop-return-block').textContent=candidate?'Return to '+candidate.label:'Return to the rent calculator';
    setup.showModal();
    $('shop-setup-title').focus();
  };
  function closeSetup(commit) {
    if (!setup.open) return;
    if (commit && !canSaveShop()) return false;
    if (!commit) applyShop(beforeSetup);
    beforeSetup=null;
    resetOriginSearch();
    setup.close();
    refreshRecommendations();
    render();
    $('scenario-heading').focus();
  }
  shopForm.oninput=render;
  shopForm.onsubmit=event=>{event.preventDefault();closeSetup(true);};
  $('cancel-shop').onclick=()=>closeSetup(false);
  setup.oncancel=event=>{event.preventDefault();closeSetup(false);};
  form.oninput=render;
  form.onsubmit=event=>event.preventDefault();
  function restore(data={},savedSites={},savedSite='',savedProjection={}) {
    projections=savedProjection.drafts||{};
    const mode=['shop','projection','example'].includes(savedProjection.mode)?savedProjection.mode:'projection';
    siteDrafts=new Map(Object.entries(savedSites || {}).filter(([id])=>byId.has(id)||id.startsWith('lead:')));
    activeSite=savedSite.startsWith('lead:')?savedSite:(byId.has(data?.candidate)?data.candidate:'');
    form.reset();
    source.value=mode;
    shopForm.reset();
    resetOriginSearch();
    for (const name of places) {
      const street=byId.get(data?.[name]);
      $(name+'-search').value=name==='origin'?'':street?.label??'';
      options(name,name==='origin' && originReady?catalog:street?[street]:[],street?.id);
    }
    for (const field of Object.values(fields)) {
      if (field.name && !places.includes(field.name) && data?.[field.name]!=null) field.value=data[field.name];
    }
    render();
  }
  function values() {
    return {...readFields(['candidate','day',...siteNames]),...(beforeSetup ?? shopValues())};
  }
  restore();
  // Older profiles held one storefront alongside the reusable shop figures.
  function legacySite(data={}) {
    if (!data) return {};
    return Object.fromEntries(['candidate','day',...siteNames]
      .filter(name=>data[name]!=null).map(name=>[name,data[name]]));
  }
  function restoreSaved(data) {
    const site=legacySite(data);
    if (!site.candidate && !activeSite && !Object.keys(readFields(siteNames)).length) {
      for (const name of [...siteNames,'day']) if(site[name]!=null) fields[name].value=site[name];
    }
    if (byId.has(site.candidate) && !siteDrafts.has(site.candidate) && activeSite!==site.candidate) {
      siteDrafts.set(site.candidate,site);
      if (!activeSite && !fields.candidate.value && !Object.keys(readFields(siteNames)).length) {
        chooseCandidate(site.candidate);
        if(site.day) fields.day.value=site.day;
      }
    }
    applyShop(data);
    if(setup.open) beforeSetup=shopValues();
    refreshRecommendations();
    render();
  }
  refreshRecommendations();
  return {chooseCandidate,values,restore,restoreSaved,refreshRecommendations,openMapBlock,groupStreet,
    projectionState:()=>({mode:source.value,drafts:projections}),shopValues,legacySite,closeSetup,canSaveShop,activeSite:()=>activeSite,siteDrafts:()=>Object.fromEntries(siteDrafts),
    recalculate:render,ceiling:()=>currentCeiling,hasFigures:()=>Object.keys(values()).some(name=>name!=='day')};
})();

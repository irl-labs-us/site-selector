// Store catalog identifiers. The traffic values always come from the current map dataset.
const rentScenario = (() => {
  const form = $('scenario-form');
  const fields = form.elements;
  const groups = new Map(censusHeatmap.features.map(({properties:p})=>[p.geoid,p]));
  const streets = discoveryCorridors.map((row,index)=>({
    id:row.slice(0,5).join('|'), label:row[0]+' · '+row[1]+' to '+row[2],
    x:row[3], y:row[4], group:groups.get(row[10]), eligible:eligibleCorridors[index]
  })).filter(street=>street.eligible && street.group && street.group.siteEligible!==false);
  const byId = new Map(streets.map(street=>[street.id,street]));
  const places = ['origin','candidate'];
  for (const street of streets) street.search = street.label.toLowerCase();
  function matches(query) {
    if (!query) return [];
    const hits = brooklynLocationSearch.resolve(query);
    if (hits.length && !hits.every(hit=>hit.label.includes(' to '))) {
      const distances = streets.map(street=>({street,meters:Math.min(...hits.map(({pin:[x,y]})=>
        Math.hypot((x-street.x)*84500,(y-street.y)*111100)))}));
      return distances.filter(row=>row.meters<=400).sort((a,b)=>a.meters-b.meters).slice(0,12).map(row=>row.street);
    }
    const terms=query.toLowerCase().trim().split(/\s+/);
    return streets.filter(street=>terms.every(term=>street.search.includes(term))).slice(0,16);
  }
  function options(name, rows, selected='') {
    const select=fields[name];
    select.replaceChildren(new Option(rows.length?'Choose a street stretch':'Search for a Brooklyn location',''));
    for (const street of rows) select.add(new Option(street.label,street.id));
    select.value=selected;
  }
  const recommendations=$('rent-recommendations');
  let chosenForComparison='';
  function refreshRecommendations() {
    const ranked=radiusSearch.result || radiusRanking();
    const choices=ranked.recommendations.filter(block=>
      block.score!==null && block.id!==fields.origin.value && byId.has(block.id) &&
      Number.isFinite(byId.get(block.id).group[fields.day.value==='weekend'?'weekendTraffic':'weekdayTraffic'])
    ).slice(0,3);
    recommendations.replaceChildren(new Option('Choose a map recommendation',''));
    for(const block of choices) recommendations.add(new Option(byId.get(block.id).label,block.id));
    recommendations.value=choices.some(block=>block.id===fields.candidate.value)?fields.candidate.value:'';
    recommendations.disabled=!choices.length;
    $('rent-recommendation-help').textContent=choices.length?'Top blocks for your current map area and filters.':'No ranked blocks match these filters. Search for a location or adjust the map.';
  }
  function chooseCandidate(id) {
    const street=byId.get(id);
    if(!street)return;
    chosenForComparison=id;
    $('candidate-search').value=street.label;
    options('candidate',[street],id);
    refreshRecommendations();
    render();
  }
  function openMapBlock(id) {
    if(!byId.has(id))return;
    disposeBrowseMap();
    navigate('Home',true);
    chooseCandidate(id);
    $('candidate-search').focus();
  }
  function groupStreet(geoid) {
    const ranked=radiusSearch.result?.recommendations.find(block=>block.geoid===geoid);
    return byId.get(ranked?.id) || streets.find(street=>street.group.geoid===geoid);
  }
  recommendations.onchange=()=>{if(recommendations.value)chooseCandidate(recommendations.value);};
  $('rent-pick-map').onclick=()=>navigate('Discovery');
  fields.origin.onchange=refreshRecommendations;
  fields.day.onchange=refreshRecommendations;
  fields.candidate.onchange=()=>{chosenForComparison=fields.candidate.value;refreshRecommendations();};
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
    return Number.isFinite(value)?value:null;
  }
  function render() {
    const origin=traffic('origin'), candidate=traffic('candidate');
    const ticket=number('ticket'), sales=number('transactions'), rent=number('rent'), labor=number('labor'), costs=number('costs');
    const revenue=ticket!==null && sales!==null?ticket*sales:null;
    $('base-results').textContent=revenue===null?'':cash(revenue)+' monthly revenue'+
      ([rent,labor,costs].every(n=>n!==null)?' · '+cash(revenue-rent-labor-costs)+' after rent, labor and other costs.':'.');
    const out=$('scenario-results');
    if (!form.checkValidity()) {out.textContent='Check the highlighted inputs for a valid number.';return;}
    if (origin===null || candidate===null) {out.textContent='Choose two street stretches with MIT traffic estimates.';return;}
    if (origin<=0) {out.textContent='The starting location has zero modeled traffic, so a sales ratio is unavailable.';return;}
    if (revenue===null) {out.textContent='Enter your average sale and monthly transaction count.';return;}
    const ratio=candidate/origin, orders=sales*ratio, projected=orders*(number('newTicket')??ticket);
    const newLabor=number('newLabor')??labor, newCosts=number('newCosts')??costs, profit=number('profit'), area=number('area');
    out.textContent=count(orders)+' estimated transactions/month × '+cash(number('newTicket')??ticket)+' average sale = '+cash(projected)+' projected monthly revenue. Traffic ratio: '+count(candidate)+' ÷ '+count(origin)+' = '+ratio.toFixed(2)+'×.';
    const detail=document.createElement('p');out.append(detail);
    if ([newLabor,newCosts,profit].some(n=>n===null)) {detail.textContent='Enter labor, other costs and desired profit to calculate affordable rent.';return;}
    const ceiling=projected-newLabor-newCosts-profit;
    detail.textContent=cash(projected)+' revenue − '+cash(newLabor)+' labor − '+cash(newCosts)+' other costs − '+cash(profit)+' desired profit.';
    const result=document.createElement('strong');out.prepend(result,document.createElement('br'));
    if (ceiling<0) result.textContent='No affordable rent at this profit target. Monthly shortfall before rent: '+cash(-ceiling)+'.';
    else result.textContent=cash(ceiling)+'/month'+(area!==null?' · '+cash(ceiling*12/area)+'/sq ft/year':' · Enter rentable square feet for the annual rate per sq ft.');
  }
  for (const name of places) {
    $(name+'-search').oninput=event=>{
      options(name,matches(event.target.value.trim()));
      if(name==='candidate'){chosenForComparison='';recommendations.value='';}
      render();
    };
  }
  form.oninput=render;
  form.onsubmit=event=>event.preventDefault();
  function restore(data={}) {
    chosenForComparison='';
    form.reset();
    for (const name of places) {
      const street=byId.get(data?.[name]);
      $(name+'-search').value=street?.label??'';
      options(name,street?[street]:[],street?.id);
    }
    for (const field of fields) {
      if (field.name && !places.includes(field.name) && data?.[field.name]!=null) field.value=data[field.name];
    }
    render();
  }
  function values() {
    return Object.fromEntries([...fields].filter(el=>el.name && el.value!=='').map(el=>
      [el.name,el.type==='number'?el.valueAsNumber:el.value]));
  }
  restore();
  function restoreSaved(data) {
    const selected=chosenForComparison;
    restore(data);
    if(selected)chooseCandidate(selected);
    else refreshRecommendations();
  }
  return {values,restore,restoreSaved,refreshRecommendations,openMapBlock,groupStreet,hasFigures:()=>Object.keys(values()).some(name=>name!=='day')};
})();

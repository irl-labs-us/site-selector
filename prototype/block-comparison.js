// Selections use stable street IDs or explicit Census-group IDs and stay on this device.
const blockComparison={selections:[],message:''};
let comparisonMarkers=null;
function toggleBlockComparison(item){
  if(!item)return;
  const existing=blockComparison.selections.findIndex(s=>s.id===item.id);
  blockComparison.message='';
  if(existing>=0)blockComparison.selections.splice(existing,1);
  else if(blockComparison.selections.length<2)blockComparison.selections.push(item);
  else blockComparison.message='Two blocks selected. Remove one to choose another.';
  updateBlockComparison();
  scheduleMapPopupLayout({reveal:true});
}
function addGroupToComparison(p,latlng){
  toggleBlockComparison({id:'group:'+p.geoid,geoid:p.geoid,label:'Block group '+p.geoid,pin:[latlng.lng,latlng.lat]});
}
function comparisonControl(){
  return '<div id="block-comparison-controls" class="block-comparison-controls"></div>';
}
function updateBlockComparison(){
  const bar=$('block-comparison-controls');
  if(bar){
    const selected=blockComparison.selections;
    bar.innerHTML='<div class="comparison-selection-list">'+(selected.length?selected.map((item,i)=>'<button type="button" title="'+esc(item.label)+'" data-remove-comparison="'+esc(item.id)+'" aria-label="Remove '+esc(item.label)+' from comparison"><b>'+String.fromCharCode(65+i)+'</b> '+esc(item.label)+' ×</button>').join(''):'<span>Select a map marker or area to compare two blocks.</span>')+'</div><button type="button" id="open-block-comparison" '+(selected.length!==2?'disabled':'')+'>Compare '+selected.length+'/2</button><p id="comparison-message" role="status">'+esc(blockComparison.message)+'</p>';
    bar.onclick=e=>{
      const remove=e.target.closest('[data-remove-comparison]');
      if(remove)toggleBlockComparison(blockComparison.selections.find(s=>s.id===remove.dataset.removeComparison));
      if(e.target.closest('#open-block-comparison'))showBlockComparison();
    };
  }
  if(browseMap){
    if(comparisonMarkers)browseMap.removeLayer(comparisonMarkers);
    comparisonMarkers=L.layerGroup().addTo(browseMap);
    blockComparison.selections.forEach((item,i)=>{
      L.marker([item.pin[1],item.pin[0]],{zIndexOffset:1000,icon:L.divIcon({className:'comparison-pin',html:'<span>'+String.fromCharCode(65+i)+'</span>',iconSize:[30,30],iconAnchor:[15,15]})}).addTo(comparisonMarkers).bindTooltip(esc(item.label));
    });
  }
  const dialog=$('block-comparison-dialog');
  if(dialog?.open)renderBlockComparison(dialog);
  scheduleMapPopupLayout();
}
function currentComparisonRows(){
  const model=computeComposite(radiusSearch.day,radiusSearch.weights,radiusSearch.cafePreference);
  return blockComparison.selections.map(item=>({...item,data:model.byId.get(item.geoid)}));
}
function rentTrafficTradeoff(rows){
  const [a,b]=rows;
  if(!a?.data||!b?.data)return '<p>Choose two eligible blocks.</p>';
  const rent=b.data.values.rent-a.data.values.rent;
  const traffic=b.data.values.traffic-a.data.values.traffic;
  const sameGroup=a.geoid===b.geoid?'<p>Both selections share one Census block group and its component values.</p>':'';
  const rents=[a,b].some(row=>row.data.imputed.includes('rent'));
  const foot=[a,b].some(row=>row.data.imputed.includes('traffic'));
  let text;
  if(Math.abs(rent)<.001&&Math.abs(traffic)<.001)text='These selections have the same rent and foot-traffic benchmarks.';
  else text='B has '+(Math.abs(rent)<.001?'the same rent benchmark':'$'+num(Math.abs(rent),1)+'/sq ft/year '+(rent>0?'higher':'lower')+' estimated rent')+' and '+(Math.abs(traffic)<.001?'the same modeled foot traffic':num(Math.abs(traffic),1)+' '+(traffic>0?'more':'fewer')+' modeled pedestrians/hour per segment')+' than A.';
  return sameGroup+'<p>'+text+'</p>'+(rents||foot?'<p class="meta">Median estimate used for '+[rents?'rent':'',foot?'foot traffic':''].filter(Boolean).join(' and ')+'.</p>':'')+
    '<div class="rent-scenario"><label>Assumed space size (sq ft)<input id="comparison-area" type="number" min="1" max="100000" step="any" value="750"></label><p id="comparison-rent-difference"></p></div><small>Rent uses 2024 tract-level reported leases. Traffic uses '+(radiusSearch.day==='weekend'?'weekend':'weekday')+' 8–9 a.m. NYCWalks 2026 model estimates calibrated against 2018–19 counts. Confirm current asking rent and traffic at the entrance.</small>';
}
function renderBlockComparison(dialog){
  if(blockComparison.selections.length!==2){dialog.close();return;}
  const previousArea=dialog.querySelector('#comparison-area')?.value||'750';
  const rows=currentComparisonRows();
  if(rows.some(row=>!row.data)){dialog.close();return;}
  const activeTotal=Object.values(radiusSearch.weights).reduce((sum,w)=>sum+w,0);
  dialog.innerHTML='<div class="dialog-heading"><h3>Compare blocks</h3><button type="button" aria-label="Close block comparison">×</button></div>'+
    '<div class="comparison-table-wrap"><table class="block-comparison-table"><thead><tr><th scope="col">Measure</th>'+rows.map((row,i)=>'<th scope="col"><span>'+String.fromCharCode(65+i)+'</span> '+esc(row.label)+'</th>').join('')+'</tr></thead><tbody><tr><th scope="row">Composite score</th>'+rows.map(row=>'<td><strong class="metric-value">'+(row.data.score===null?'Off':num(row.data.score,1)+'/100')+'</strong></td>').join('')+'</tr>'+
    [...compositeScoringKeys,...compositeContextKeys].map(key=>'<tr><th scope="row">'+componentName(key)+'<small>'+(compositeContextKeys.includes(key)?'Context only':num(activeTotal?100*radiusSearch.weights[key]/activeTotal:0,1)+'% weight')+'</small></th>'+rows.map(row=>'<td>'+componentValueAndChange(row.data.values[key],computeComposite(radiusSearch.day,radiusSearch.weights,radiusSearch.cafePreference).stats[key].median,key,row.data.imputed.includes(key))+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>'+
    '<section class="comparison-tradeoff"><h4>Rent and foot traffic</h4>'+rentTrafficTradeoff(rows)+'</section>';
  dialog.querySelector('.dialog-heading button').onclick=()=>dialog.close();
  const area=dialog.querySelector('#comparison-area');
  area.value=previousArea;
  function updateRent(){
    const size=area.valueAsNumber;
    const output=dialog.querySelector('#comparison-rent-difference');
    if(!Number.isFinite(size)||size<=0){output.textContent='Enter a positive area to compare monthly rent.';return;}
    const values=rows.map(row=>row.data.values.rent*size/12);
    output.textContent='At '+num(size)+' sq ft, A ≈ $'+num(values[0])+'/month and B ≈ $'+num(values[1])+'/month. Difference ≈ $'+num(Math.abs(values[1]-values[0]))+'/month before extras.';
  }
  area.oninput=updateRent;updateRent();
}
function showBlockComparison(){
  if(blockComparison.selections.length!==2)return;
  let dialog=$('block-comparison-dialog');
  if(!dialog){dialog=document.createElement('dialog');dialog.id='block-comparison-dialog';dialog.className='search-dialog block-comparison-dialog';document.body.append(dialog);}
  renderBlockComparison(dialog);dialog.showModal();
}

// Shared names, units and icons for map controls, recommendation bullets and calculations.
const compositeLabels={
  traffic:'Foot traffic',households:'Households',jobs:'Jobs',wealth:'Household income',
  destinations:'Schools & libraries',transit:'Walk to subway',cafes:'Cafés',trend:'Income trend',rent:'Commercial rent'
};
const componentIcons={traffic:'🚶',households:'🏠',jobs:'💼',wealth:'💵',destinations:'🏫',transit:'🚇',cafes:'☕',trend:'📈',rent:'🏪'};
function componentName(key){
  return '<span aria-hidden="true">'+componentIcons[key]+'</span> '+esc(compositeLabels[key]);
}

function componentDirection(key,cafePreference=radiusSearch.cafePreference){
  if(key==='rent')return '↓ Lower rent favored';
  if(key==='transit')return '↓ Shorter walk favored';
  if(key==='cafes')return cafePreference==='fewer'?'↓ Fewer cafés favored':'↑ More cafés favored';
  return {traffic:'↑ More foot traffic favored',households:'↑ More households/km² favored',jobs:'↑ More jobs/km² favored',wealth:'↑ Higher median income favored',destinations:'↑ More destinations/km² favored',trend:'↑ Higher real income growth favored'}[key];
}
function componentDirectionLabel(key,cafePreference=radiusSearch.cafePreference){
  return '<small class="component-direction" data-direction="'+key+'">'+esc(componentDirection(key,cafePreference))+'</small>';
}

const componentHelp={
  traffic:{meaning:'Modeled 8–9 a.m. pedestrian volume averaged across network segments inside the block group. Weekday or weekend follows your filter.',units:'Pedestrians per hour per segment',source:'MIT NYCWalks · 2018–19',direction:'Higher volume increases fit.'},
  households:{meaning:'Occupied households divided by the block group’s land area. This describes the nearby residential base.',units:'Households per km²',source:'Census ACS B25003 · 2020–24',direction:'Higher density increases fit.'},
  jobs:{meaning:'Primary jobs located inside the block group, divided by its land area. Attendance and work schedules need checking.',units:'Primary jobs per km²',source:'Census LODES · 2023',direction:'Higher density increases fit.'},
  wealth:{meaning:'Median annual household income in the block group, in 2024 dollars. This is resident income, not a measurement of café spending. The income layer shows the ACS margin of error.',units:'2024 dollars per household per year',source:'Census ACS B19013 · 2020–24',direction:'Higher median income increases fit.'},
  destinations:{meaning:'Mapped schools, colleges and libraries inside the block group, divided by land area. These are potential customer destinations.',units:'Mapped destinations per km²',source:'Overture Maps · November 18, 2026 · confidence > 0.70',direction:'Higher density increases fit.'},
  transit:{meaning:'Typical modeled walk to the nearest entry-enabled subway entrance, using street-network distance at 80 meters/minute. We take the median across candidate street midpoints in each group. Groups without candidates use one land representative point. Entrances can be outside the group. This excludes buses, service frequency and live closures, and is not an accessible-route check.',units:'Minutes walking to a subway entrance',source:'MTA entrances · 2024; Census TIGER streets · 2025',direction:'Shorter walks increase fit. Missing routes use the median.'},
  cafes:{meaning:'Mapped cafés and coffee shops inside the block group, divided by land area. You can choose fewer competitors or café clusters in Filters.',units:'Mapped cafés per km²',source:'Overture Maps · November 18, 2026 · confidence > 0.70',direction:'Fewer competitors favors lower density. Café clusters favors higher density.'},
  trend:{meaning:'Change in median household income between the non-overlapping 2015–19 and 2020–24 periods, adjusted into 2024 dollars. Boundaries must be comparable. Area income can change with resident turnover.',units:'Percent real change',source:'Census ACS B19013 and BLS CPI-U',direction:'Larger real increases improve fit. Missing comparisons use the median and are labeled.'},
  rent:{meaning:'The tract’s reported median monthly storefront rent per square foot, multiplied by 12. Current asking rent, additional charges and usable area need confirmation.',units:'Annual dollars per square foot',source:'NYC DOF storefront registration · 2024',direction:'Off by default. Enable it to favor lower benchmark rent. Rent remains visible in comparisons.'}
};
function showComponentInfo(key,cafePreference=radiusSearch.cafePreference){
  const info=componentHelp[key];
  if(!info)return;
  let dialog=document.getElementById('component-info-dialog');
  if(!dialog){
    dialog=document.createElement('dialog');dialog.id='component-info-dialog';dialog.className='search-dialog';
    document.body.append(dialog);
  }
  dialog.innerHTML='<div class="dialog-heading"><h3>'+componentName(key)+'</h3><button type="button" aria-label="Close component information">×</button></div><p>'+esc(info.meaning)+'</p><p><strong>'+esc(info.units)+'</strong><br>'+esc(info.source)+'</p><p>'+esc(componentDirection(key,cafePreference))+'. '+esc(info.direction)+'</p><small>Missing values use the observed Brooklyn median and are marked “median used”. Arrows compare raw values with that median.</small>';
  dialog.querySelector('button').onclick=()=>dialog.close();
  dialog.showModal();
}

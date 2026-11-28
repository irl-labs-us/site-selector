// A local street map keeps the selected center and device fix off external tile services.
function radiusMap(result) {
  const [lon, lat] = radiusSearch.center.pin;
  const dx = 195 * 69.093 * Math.cos(lat * Math.PI / 180) / radiusSearch.miles;
  const dy = 195 * 69.093 / radiusSearch.miles;
  const project = ([x,y]) => [230+(x-lon)*dx, 212-(y-lat)*dy];
  const nearby = radiusStreets.filter(row=>{
    const coords=row[7];
    return coords.some(pin=>{
      const [x,y]=project(pin);
      return x>=-10 && x<=470 && y>=-10 && y<=434;
    });
  });
  const streets = nearby.map(row=>row[7].map((pin,i)=>{
    const [x,y]=project(pin);
    return (i?'L':'M')+x.toFixed(1)+' '+y.toFixed(1);
  }).join('')).join('');
  const locations = result.blocks.map((block,index)=>{
    const [x,y] = project(block.pin);
    return '<circle cx="'+x.toFixed(1)+'" cy="'+y.toFixed(1)+'" r="2.6" fill="#628a80" data-map-block="'+index+'"><title>'+esc(corridorLabel(block))+'</title></circle>';
  });
  const leaders = result.blocks.slice(0,3).map((block,i)=>{
    if(block.score===null)return '';
    const [x,y]=project(block.pin);
    return '<g data-map-block="'+i+'" transform="translate('+x+' '+y+')"><circle r="10" fill="#164e42" stroke="white" stroke-width="2"/><text y="4" fill="white" text-anchor="middle" font-size="12">'+(i+1)+'</text></g>';
  });
  const places = radiusSearch.showPlaces && typeof brooklynPlaces!=='undefined' ? brooklynPlaces.places.map((place,i)=>{
    if(!(Number.isFinite(place.confidence)&&place.confidence>0.70))return '';
    const [x,y]=project([place.lon,place.lat]);
    if(Math.hypot(x-230,y-212)>195)return '';
    return '<circle cx="'+x.toFixed(1)+'" cy="'+y.toFixed(1)+'" data-map-place="'+i+'" r="3.2" fill="'+(place.kind==='cafe'?'#a04422':'#795da3')+'"><title>'+esc(place.name)+' · '+esc(place.category)+'</title></circle>';
  }).join('') : '';
  return '<svg id="radius-map" viewBox="0 0 460 424" role="img" aria-label="Brooklyn street map, search circle, and ranked block midpoints"><rect width="460" height="424" fill="#f3f1e9"/><circle cx="230" cy="212" r="195" fill="#e4eee0"/><path d="'+streets+'" stroke="#b2b9aa" stroke-width="1" fill="none"/><circle cx="230" cy="212" r="195" stroke="#658976" fill="none" stroke-dasharray="4 4"/>'+locations.join('')+places+leaders.join('')+'<path d="M223 212h14m-7-7v14" stroke="#202e29" stroke-width="2"/><text x="436" y="28" fill="#34483d" text-anchor="middle">N ↑</text></svg>';
}

// The search index uses the same 2025 Kings County TIGER street edges as the map.
// Coordinates and searches stay on this device. Address ranges estimate a point along a street.
const brooklynLocationSearch = (() => {
  const words = {
    first:'1', second:'2', third:'3', fourth:'4', fifth:'5', sixth:'6', seventh:'7',
    eighth:'8', ninth:'9', tenth:'10', eleventh:'11', twelfth:'12',
    avenue:'ave', street:'st', boulevard:'blvd', parkway:'pkwy', road:'rd',
    drive:'dr', highway:'hwy', place:'pl', lane:'ln', terrace:'ter', court:'ct',
    north:'n', south:'s', east:'e', west:'w', southwest:'sw', northwest:'nw',
    southeast:'se', northeast:'ne'
  };
  const anchors = [
    ['Williamsburg','Bedford Ave','N 7th St'],
    ['Park Slope','7th Ave','9th St'],
    ['Downtown Brooklyn','Fulton St','Jay St'],
    ['Bedford-Stuyvesant','Bedford Ave','Lafayette Ave'],
    ['Sunset Park','5th Ave','52nd St'],
    ['Bay Ridge','5th Ave','86th St'],
    ['Crown Heights','Nostrand Ave','Eastern Pkwy'],
    ['Bushwick','Knickerbocker Ave','Myrtle Ave'],
    ['Windsor Terrace','Prospect Ave','Howard Pl'],
    ['Flatbush','Flatbush Ave','Church Ave'],
    ['Greenpoint','Manhattan Ave','Greenpoint Ave'],
    ['Brighton Beach','Brighton Beach Ave','Brighton 7th St'],
    ['Fort Greene','Fulton St','S Portland Ave'],
    ['Brooklyn Heights','Montague St','Henry St'],
    ['DUMBO','Water St','Washington St'],
    ['Red Hook','Van Brunt St','Pioneer St'],
    ['Canarsie','Rockaway Pkwy','Glenwood Rd'],
    ['Brownsville','Pitkin Ave','Rockaway Ave'],
    ['Prospect Heights','Vanderbilt Ave','Park Pl'],
    ['Cobble Hill','Court St','Congress St'],
    ['Carroll Gardens','Court St','Carroll St']
  ];
  const aliases = new Map([['bed stuy','bedford stuyvesant'], ['bedstuy','bedford stuyvesant']]);
  function normalize(text) {
    return text.toLowerCase().replace(/[.'’]/g,'').replace(/[-,]/g,' ')
      .replace(/\b(\d+)(st|nd|rd|th)\b/g,'$1').trim().split(/\s+/)
      .map(word=>words[word] || word).join(' ');
  }

  let index;
  function streets() {
    if (index) return index;
    index = new Map();
    for (const edge of radiusStreets) {
      const name = normalize(edge[0]);
      if (!index.has(name)) index.set(name, []);
      index.get(name).push(edge);
    }
    return index;
  }
  function crossing(a,b) {
    const first = streets().get(normalize(a)), second = streets().get(normalize(b));
    if (!first || !second || first === second) return [];
    const otherNodes = new Set();
    for (const edge of second) { otherNodes.add(edge[1]); otherNodes.add(edge[2]); }
    const hits = new Map();
    for (const edge of first) {
      const coords = edge[7];
      for (const [node,pin] of [[edge[1],coords[0]], [edge[2],coords[coords.length-1]]]) {
        if (otherNodes.has(node)) hits.set(node, pin);
      }
    }
    return [...hits.values()].map(pin=>({label:first[0][0]+' & '+second[0][0],pin,streets:[first[0][0],second[0][0]]}));
  }
  function pointAlong(coords,fraction) {
    const scale = Math.cos(coords[0][1]*Math.PI/180);
    const lengths = coords.slice(1).map(([x,y],i)=>Math.hypot((x-coords[i][0])*scale,y-coords[i][1]));
    let remaining = fraction*lengths.reduce((a,b)=>a+b,0);
    for (let i=0;i<lengths.length;i++) {
      if (lengths[i]>0 && remaining<=lengths[i]) {
        const share=remaining/lengths[i];
        return coords[i].map((n,j)=>n+share*(coords[i+1][j]-n));
      }
      remaining-=lengths[i];
    }
    return coords[coords.length-1];
  }
  function address(number, name) {
    const rows = streets().get(normalize(name)) || [];
    const hits = [];
    for (const edge of rows) {
      for (const i of [3,5]) {
        const low = edge[i], high = edge[i+1];
        if (!/^\d+$/.test(low) || !/^\d+$/.test(high)) continue;
        const from = Number(low), to = Number(high);
        if (number<Math.min(from,to) || number>Math.max(from,to)) continue;
        if (from%2===to%2 && number%2!==from%2) continue;
        const fraction = from===to ? 0.5 : (number-from)/(to-from);
        hits.push({label:number+' '+edge[0]+' · approximate street position',pin:pointAlong(edge[7],fraction),streets:[edge[0]]});
        break;
      }
    }
    return hits;
  }
  function resolve(raw) {
    const input = String(raw || '').trim();
    const query = normalize(input)==='downtown brooklyn' ? input : input.replace(/,?\s+Brooklyn(?:,?\s+(?:NY|New York))?(?:\s+112\d{2})?$/i,'').trim();
    if (!query || query.length>160) return [];
    const key=normalize(query), neighborhood=aliases.get(key) || key;
    // NYC DOHMH restaurant record 50008750. TIGER interpolates a street point for the address.
    if(key==='the adirondack'||key==='adirondack'){
      return address(1241,'Prospect Avenue').slice(0,1).map(hit=>({...hit,label:'The Adirondack · '+hit.label}));
    }
    const anchor=anchors.find(([name])=>normalize(name)===neighborhood);
    if (anchor) return crossing(anchor[1],anchor[2]).slice(0,1).map(hit=>({
      label:anchor[0]+' · '+hit.label,pin:hit.pin
    }));
    const pair=query.split(/\s*(?:&|@|\/)\s*|\s+(?:and|at)\s+/i);
    if (pair.length===2) return crossing(pair[0],pair[1]);
    const numbered=/^(\d+)\s+(.+)$/.exec(query);
    if (numbered) return address(Number(numbered[1]), numbered[2]);
    // Offer exact, named street stretches when only a street was supplied.
    return discoveryCorridors.filter(row=>normalize(row[0])===key).slice(0,12)
      .map(([street,start,end,lon,lat])=>({label:street+' · '+start+' to '+end,pin:[lon,lat]}));
  }
  return {resolve,normalize};
})();
async function resolveBrooklynLocation(query) {
  return brooklynLocationSearch.resolve(query);
}

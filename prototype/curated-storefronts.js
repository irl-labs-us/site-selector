// Include only public-safe fields cleared by the contributor for shared pilot display.
// Remove withdrawn or revoked entries from distributed assets. Keep private grants off-client.
// permission.reference is a nonsecret reference to the curator's evidence of the grant.
const curatedStorefronts = (() => {
  const records = [];
  const dayMs = 86400000;
  const nyDate = new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/New_York', year: 'numeric', month: '2-digit', day: '2-digit'
  });

  function dayNumber(value) {
    if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return NaN;
    const millis = Date.parse(value + 'T00:00:00Z');
    return Number.isFinite(millis) && new Date(millis).toISOString().startsWith(value)
      ? millis / dayMs : NaN;
  }

  function todayNumber(now) {
    const parts = Object.fromEntries(nyDate.formatToParts(now).map(part => [part.type, part.value]));
    return dayNumber(parts.year + '-' + parts.month + '-' + parts.day);
  }

  function text(value) {
    return typeof value === 'string' && value.trim().length > 0;
  }

  function sourceLink(value) {
    try {
      const url = new URL(value);
      return url.protocol === 'https:' && !url.username && !url.password;
    } catch {
      return false;
    }
  }

  function permission(value) {
    return value?.status === 'granted' && value.scope === 'shared-pilot' && text(value.reference);
  }

  function evidence(value, today) {
    if (!value || !sourceLink(value.sourceUrl) ||
        !['advertised','sign','firsthand','confirmed'].includes(value.evidenceType)) return null;
    const observed = dayNumber(value.observedOn), checked = dayNumber(value.checkedOn);
    if (!(observed <= checked && checked <= today)) return null;
    const confirmed = dayNumber(value.confirmedOn);
    if (value.evidenceType === 'confirmed' && !(observed <= confirmed && confirmed <= checked)) return null;
    const due = (value.evidenceType === 'advertised' ? checked : value.evidenceType === 'confirmed' ? confirmed : observed) + 14;
    const attempt = value.lastAttempt;
    // A failed request is not a successful check or evidence of withdrawal.
    const unavailable = attempt?.outcome === 'source-unavailable' &&
      dayNumber(attempt.on) >= checked && dayNumber(attempt.on) <= today;
    return {sourceUrl:value.sourceUrl,evidenceType:value.evidenceType,observedOn:value.observedOn,
      checkedOn:value.checkedOn,confirmedOn:value.evidenceType === 'confirmed' ? value.confirmedOn : null,
      recheckOn:new Date(due * dayMs).toISOString().slice(0,10),
      freshness:unavailable || today >= due ? 'needs-recheck' : 'current',
      sourceUnavailable:unavailable,
      lastAttempt:unavailable ? {on:attempt.on,outcome:'source-unavailable'} : null};
  }

  function review(entry, today, includeStale = false) {
    if (!entry || entry.status !== 'active' || !permission(entry.permission)) return null;
    const {id,address,unit,areaId,pin,precision} = entry;
    if (![id,address,unit].every(text) || !/^36047\d{7}$/.test(areaId) ||
        !Array.isArray(pin) || pin.length !== 2 || !pin.every(Number.isFinite) ||
        pin[0] < -74.06 || pin[0] > -73.83 || pin[1] < 40.54 || pin[1] > 40.75 ||
        !['address','entrance'].includes(precision)) return null;
    const availability = evidence(entry,today);
    if (!availability || (availability.freshness !== 'current' && !includeStale)) return null;
    const factEvidence = {};
    function fact(name, valid, fallback) {
      const raw = entry.facts?.[name];
      // Record-level permission covers identity/availability only. Each term needs its own grant and dates.
      if (!raw || !permission(raw.permission) || !valid(raw.value)) return fallback;
      const proof = evidence(raw,today);
      if (!proof) return fallback;
      factEvidence[name] = {...proof};
      if (text(raw.quoted)) factEvidence[name].quoted = raw.quoted;
      if (text(raw.scope)) factEvidence[name].scope = raw.scope;
      return availability.freshness === 'current' && proof.freshness === 'current' ? raw.value : fallback;
    }
    return {id,address,unit,areaId,pin:pin.slice(),precision,...availability,
      monthly:fact('monthly',v=>Number.isFinite(v) && v>=0,null),
      sf:fact('sf',v=>Number.isFinite(v) && v>0,null),
      terms:fact('terms',text,''),cafeUse:fact('cafeUse',text,''),factEvidence};
  }

  function unique(inventory) {
    const ids = new Map(), units = new Map();
    const identity = entry => [entry?.address,entry?.unit].map(v=>typeof v==='string'?v.toLowerCase().replace(/[^a-z0-9]/g,''):'').join('|');
    for (const entry of inventory) {
      ids.set(entry?.id,(ids.get(entry?.id)||0)+1);
      units.set(identity(entry),(units.get(identity(entry))||0)+1);
    }
    return inventory.filter(entry=>ids.get(entry?.id)===1 && units.get(identity(entry))===1);
  }
  function active(inventory = records, now = new Date()) {
    const today = todayNumber(now);
    return unique(inventory).map(entry=>review(entry,today)).filter(Boolean);
  }
  function reviewed(inventory = records, now = new Date()) {
    const today = todayNumber(now);
    return unique(inventory).map(entry=>review(entry,today,true)).filter(Boolean);
  }
  return { active, reviewed };
})();


// Pure unit-query contract shared by the browser, request API and regression tests.
const listingSearch = (() => {
  const brooklyn = {type:'bounds',west:-74.06,south:40.54,east:-73.83,north:40.75};
  const evidenceValues = ['any','advertised','sign','firsthand','confirmed','needs-recheck','private','example','research'];
  function geometry(value) {
    if(value?.type==='bounds'){
      const {west,south,east,north}=value;
      if(![west,south,east,north].every(Number.isFinite) || west>=east || south>=north ||
        west < -180 || east > 180 || south < -85 || north > 85 || east-west>2 || north-south>2)
        throw new Error('Choose a smaller Brooklyn map area.');
      if(east<brooklyn.west||west>brooklyn.east||north<brooklyn.south||south>brooklyn.north)
        throw new Error('Choose an area in Brooklyn.');
      return {type:'bounds',west,south,east,north};
    }
    if(value?.type==='radius' && Array.isArray(value.centers) && value.centers.length>0 && value.centers.length<=20 &&
       Number.isFinite(value.miles) && value.miles>=.1 && value.miles<=5 &&
       value.centers.every(p=>Array.isArray(p)&&p.length===2&&p.every(Number.isFinite)&&
         p[0]>=brooklyn.west&&p[0]<=brooklyn.east&&p[1]>=brooklyn.south&&p[1]<=brooklyn.north))
      return {type:'radius',centers:value.centers.map(p=>p.slice()),miles:value.miles};
    throw new Error('Choose a Brooklyn search area.');
  }
  function filters(value={}) {
    const number = name => {
      const v=value[name];
      if(v==null||v==='')return null;
      if((typeof v!=='string'&&typeof v!=='number') || !Number.isFinite(Number(v)) || Number(v)<0 || Number(v)>1e8)
        throw new Error('Use a nonnegative number for listing requirements.');
      return Number(v);
    };
    const f={maxRent:number('maxRent'),minArea:number('minArea'),maxArea:number('maxArea'),
      includeUnknownRent:value.includeUnknownRent!==false,includeUnknownArea:value.includeUnknownArea!==false,
      evidence:evidenceValues.includes(value.evidence)?value.evidence:'any'};
    if(f.minArea!=null&&f.maxArea!=null&&f.minArea>f.maxArea)throw new Error('Minimum area must not exceed maximum area.');
    return f;
  }
  function normalize(value) {return {geometry:geometry(value?.geometry),filters:filters(value?.filters)};}
  function distance(a,b) {return Math.hypot((a[0]-b[0])*84500,(a[1]-b[1])*111100);}
  function contains(g,p) {
    if(!Array.isArray(p)||p.length!==2||!p.every(Number.isFinite))return false;
    return g.type==='bounds'?p[0]>=g.west&&p[0]<=g.east&&p[1]>=g.south&&p[1]<=g.north:
      g.centers.some(center=>distance(center,p)<=g.miles*1609.344);
  }
  function query(items,request) {
    const {geometry:g,filters:f}=normalize(request),seen=new Set();
    return items.filter(item=>{
      if(!item||seen.has(item.id)||!contains(g,item.pin))return false;
      seen.add(item.id);
      if(f.evidence!=='any'&&item.evidenceStatus!==f.evidence)return false;
      if(f.evidence!=='needs-recheck'&&item.evidenceStatus==='needs-recheck')return false;
      const rent=Number.isFinite(item.monthly)&&item.monthly>=0?item.monthly:null;
      const area=Number.isFinite(item.sf)&&item.sf>0?item.sf:null;
      if(rent==null?!f.includeUnknownRent:f.maxRent!=null&&rent>f.maxRent)return false;
      if(area==null?!f.includeUnknownArea:(f.minArea!=null&&area<f.minArea)||(f.maxArea!=null&&area>f.maxArea))return false;
      return true;
    });
  }
  function fingerprint(request) {
    const value=normalize(request),round=n=>Math.round(n*1e6)/1e6,g=value.geometry;
    // Canonicalize insignificant floating-point noise and neighborhood order, not overlapping areas.
    value.geometry=g.type==='bounds'?{type:g.type,west:round(g.west),south:round(g.south),east:round(g.east),north:round(g.north)}:
      {type:g.type,centers:g.centers.map(p=>p.map(round)).sort((a,b)=>a[0]-b[0]||a[1]-b[1]),miles:g.miles};
    return JSON.stringify(value);
  }
  const coverage = [
    ['360470129014','5th Ave · Flatbush Ave–St Marks Ave'],
    ['360470037001','Nevins St · Flatbush Ave–State St'],
    ['360470009001','Court St · Joralemon St–State St'],
    ['360470009002','Atlantic Ave · Clinton St–Smith St'],
    ['360470015021','Flatbush Ave Exn · Willoughby St–Flatbush Ave'],
    ['360470035002','S Portland Ave · Fulton St–6th Ave'],
    ['360470043002','State St · Boerum Pl–Bond St'],
    ['360470159004','Flatbush Ave · Carlton Ave–Plaza St E'],
    ['360470553001','N 4th St · Berry St–Roebling St'],
    ['360470039001','Atlantic Ave · Nevins St–Flatbush Ave'],
    ['360470069021','Douglass St · Court St–Bond St'],
    ['360470575004','Manhattan Ave · Meserole Ave–Milton St'],
    ['360470305002','Classon Ave · Dean St–Prospect Pl'],
    ['360470005022','Clinton St · Montague St–Aitken Pl'],
    ['360470235001','Dekalb Ave · Taaffe Pl–Skillman St'],
    ['360470041001','Atlantic Ave · Hoyt St–3rd Ave'],
    ['360470043004','Smith St · Pacific St–Wyckoff St'],
    ['360470069012','Smith St · Bergen St–Baltic St'],
    ['360470130004','4th Ave · Bay Ridge Ave–73rd St'],
    ['360470112002','45th St · 9th Ave–New Utrecht Ave']
  ].map(([areaId,street],i)=>({areaId,street,rank:i+1,checkedOn:'2026-11-29',pass:i<10?'main':'secondary',
    scope:'representative-street-only',completeness:'partial',sourceRef:'docs/research/STOREFRONT_FEASIBILITY.md'}));
  return {brooklyn,evidenceValues,geometry,filters,normalize,contains,query,fingerprint,coverage};
})();

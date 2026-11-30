// Local curator projection only. Never import this module from the hosted preview server.
const text=value=>typeof value==='string'?value.slice(0,2000):'';
const date=value=>typeof value==='string' && /^\d{4}-\d{2}-\d{2}$/.test(value) &&
  Number.isFinite(Date.parse(value+'T00:00:00Z')) && new Date(value+'T00:00:00Z').toISOString().slice(0,10)===value ? value : null;
function link(value){
  try{const url=new URL(value);return url.protocol==='https:' && !url.username && !url.password ? url.href : null;}catch{return null;}
}
export function projectResearch(data,now=new Date()){
  if(data?.schema_version!==1 || !Array.isArray(data.records) || data.records.length>100)throw Error('Invalid local research register');
  const parts=Object.fromEntries(new Intl.DateTimeFormat('en-US',{timeZone:'America/New_York',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(now).map(p=>[p.type,p.value]));
  const today=parts.year+'-'+parts.month+'-'+parts.day,seen=new Set();
  return data.records.filter(row=>!['withdrawn','removed'].includes(row?.status) && row?.permission?.status!=='revoked').map(row=>{
    if(!row || !text(row.id) || seen.has(row.id) || !text(row.address) || !text(row.unit) ||
      row.displayPermission!=='not-established' || !date(row.checkedOn) || row.checkedOn>today)throw Error('Invalid or duplicate research unit');
    seen.add(row.id);
    const location=row.location;
    const matched=location?.status==='matched' && ['parcel','address'].includes(location.precision) &&
      Array.isArray(location.pin) && location.pin.length===2 && location.pin.every(Number.isFinite) &&
      location.pin[0]>=-74.06 && location.pin[0]<=-73.83 && location.pin[1]>=40.54 && location.pin[1]<=40.75;
    const recheckOn=new Date(Date.parse(row.checkedOn+'T00:00:00Z')+14*86400000).toISOString().slice(0,10);
    return {id:text(row.id),address:text(row.address),unit:text(row.unit),neighborhood:text(row.neighborhood),
      checkedOn:row.checkedOn,confirmedOn:null,recheckOn,needsRecheck:today>=recheckOn,
      sources:(Array.isArray(row.sources)?row.sources:[]).slice(0,5).filter(s=>link(s?.url)).map(s=>({label:text(s.label),url:link(s.url)})),
      facts:(Array.isArray(row.facts)?row.facts:[]).slice(0,8).map(f=>({label:text(f?.label),value:text(f?.value),scope:text(f?.scope)})),
      holdReason:text(row.holdReason),
      location:matched?{status:'matched',precision:location.precision,pin:location.pin.slice(),
        matchedAddress:text(location.matchedAddress),sourceUrl:link(location.sourceUrl),vintage:text(location.vintage)}:
        {status:'unmapped',pin:null,precision:null}};
  });
}

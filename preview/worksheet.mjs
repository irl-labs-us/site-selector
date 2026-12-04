const fields = ['rent', 'extras', 'other', 'days', 'margin'];

const scenarioNumbers = new Set(['rent','ticket','transactions','labor','costs','newTicket','newLabor','newCosts','area','profit']);
function validScenario(scenario, ids) {
  if (!scenario || typeof scenario!=='object' || Array.isArray(scenario) ||
      !Object.keys(scenario).some(key=>key!=='day')) return false;
  return Object.entries(scenario).every(([key,value])=>{
    if (key==='origin' || key==='candidate') return ids.has(value);
    if (key==='day') return ['weekday','weekend'].includes(value);
    if (!scenarioNumbers.has(key) || !Number.isFinite(value) || value<0) return false;
    if (['ticket','newTicket','area'].includes(key)) return value>=0.01;
    return key!=='transactions' || Number.isSafeInteger(value);
  });
}

export async function worksheetRequest({req, res, body, reply, endpoint, apiKey, token, ids, owner}) {
  if (!['GET','PUT','DELETE'].includes(req.method)) return reply(res,405);
  const headers = {apikey:apiKey, Authorization:'Bearer '+token};
  const table = endpoint+'/rest/v1/profile_rent_figures';
  if (req.method === 'GET') {
    const result = await fetch(table+'?select='+fields.join(',')+',scenario',{headers});
    if (!result.ok) return reply(res,result.status);
    const [row] = await result.json();
    if (!row || Object.values(row).every(value=>value===null)) return reply(res,204);
    return reply(res,200,JSON.stringify(row),'application/json');
  }

  if(req.method==='DELETE'){
    // Clear all financial fields using the existing authenticated UPDATE grant.
    headers['Content-Type']='application/json';
    const result=await fetch(table+'?owner_id=eq.'+encodeURIComponent(owner),{method:'PATCH',headers,
      body:JSON.stringify(Object.fromEntries([...fields,'scenario'].map(key=>[key,null])))});
    return reply(res,result.ok?204:result.status);
  }
  let input;
  try { input = JSON.parse(await body(req)); } catch { return reply(res,400); }
  const shopKeys=new Set(['origin','rent','ticket','transactions','labor','costs']);
  if(!input || Object.keys(input).length!==1 || !validScenario(input.scenario,ids) ||
    Object.keys(input.scenario).some(key=>!shopKeys.has(key)))return reply(res,400);
  const row={scenario:input.scenario};
  headers['Content-Type'] = 'application/json';
  headers.Prefer = 'resolution=merge-duplicates,return=minimal';
  const result = await fetch(table,{method:'POST',headers,body:JSON.stringify(row)});
  return reply(res,result.ok ? 204 : result.status);
}

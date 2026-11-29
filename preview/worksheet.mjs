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

export async function worksheetRequest({req, res, body, reply, endpoint, apiKey, token, ids}) {
  if (!['GET','PUT'].includes(req.method)) return reply(res,405);
  const headers = {apikey:apiKey, Authorization:'Bearer '+token};
  const table = endpoint+'/rest/v1/profile_rent_figures';
  if (req.method === 'GET') {
    const result = await fetch(table+'?select='+fields.join(',')+',scenario',{headers});
    if (!result.ok) return reply(res,result.status);
    const [row] = await result.json();
    if (!row) return reply(res,204);
    return reply(res,200,JSON.stringify(row),'application/json');
  }

  let input;
  try { input = JSON.parse(await body(req)); } catch { return reply(res,400); }
  if (!input || typeof input !== 'object' || Array.isArray(input) ||
      Object.keys(input).some(field=>field!=='scenario' && !fields.includes(field))) return reply(res,400);
  const row = {};
  if (Object.hasOwn(input,'scenario')) {
    if (!validScenario(input.scenario,ids)) return reply(res,400);
    row.scenario=input.scenario;
  }
  for (const field of fields) {
    if (row.scenario && !Object.hasOwn(input,field)) continue;
    const value = input[field] ?? null;
    if (value !== null && (!Number.isFinite(value) || value < 0 ||
        (field === 'days' && (!Number.isInteger(value) || value < 1 || value > 31)) ||
        (field === 'margin' && value < 0.01))) return reply(res,400);
    row[field] = value;
  }
  if (!row.scenario && fields.every(field=>row[field] === null)) return reply(res,400);
  headers['Content-Type'] = 'application/json';
  headers.Prefer = 'resolution=merge-duplicates,return=minimal';
  const result = await fetch(table,{method:'POST',headers,body:JSON.stringify(row)});
  return reply(res,result.ok ? 204 : result.status);
}

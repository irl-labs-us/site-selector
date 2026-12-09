import cafeSetupModel from '../prototype/cafe-setup-model.js';
const fields = ['rent', 'extras', 'other', 'days', 'margin'];

const scenarioNumbers = new Set(['rent','ticket','transactions','labor','costs','newTicket','newLabor','newCosts','area','profit']);
function validScenario(scenario, ids) {
  if (!scenario || typeof scenario!=='object' || Array.isArray(scenario) ||
      !Object.keys(scenario).some(key=>key!=='day')) return false;
  return Object.entries(scenario).every(([key,value])=>{
    if(key==='setup')return cafeSetupModel.valid(value) && (!value.origin || ids.has(value.origin));
    if (key==='origin' || key==='candidate') return ids.has(value);
    if (key==='day') return ['weekday','weekend'].includes(value);
    if (!scenarioNumbers.has(key) || !Number.isFinite(value) || value<0) return false;
    if (['ticket','newTicket','area'].includes(key)) return value>=0.01;
    return key!=='transactions' || Number.isSafeInteger(value);
  });
}

// The preview holds sessions in one process. Serialize its writes per owner so
// the two editors cannot race their read/merge/write and erase each other.
const writes=new Map();
export async function worksheetRequest(args) {
  if(!['PUT','DELETE'].includes(args.req.method))return handleWorksheet(args);
  const previous=writes.get(args.owner)||Promise.resolve();
  let release;
  const gate=new Promise(resolve=>{release=resolve;});
  const current=previous.then(()=>gate);
  writes.set(args.owner,current);
  await previous;
  try{return await handleWorksheet(args);}
  finally{release();if(writes.get(args.owner)===current)writes.delete(args.owner);}
}
async function handleWorksheet({req, res, body, reply, endpoint, apiKey, token, ids, owner}) {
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
  const shopKeys=new Set(['origin','rent','ticket','transactions','labor','costs','setup']);
  if(!input || Object.keys(input).length!==1 || !validScenario(input.scenario,ids) ||
    Object.keys(input.scenario).some(key=>!shopKeys.has(key)))return reply(res,400);
  // Preserve the other editor's section of the existing profile envelope.
  // Setup saves cannot erase legacy calculator figures, and legacy saves cannot erase setup.
  const saved=await fetch(table+'?select=scenario',{headers});
  if(!saved.ok)return reply(res,saved.status);
  const records=saved.status===204?[]:await saved.json();
  if(!Array.isArray(records) || records.length>1)return reply(res,502);
  const prior=records[0]?.scenario || {};
  if(Object.keys(prior).length && !validScenario(prior,ids))return reply(res,409);
  // Older saved profiles also held candidate/day/projection values. These are
  // understood by the legacy reader, but only reusable shop inputs belong in a
  // refreshed profile. Admit the known historical shape; reject unknown data.
  const reusable=Object.fromEntries(Object.entries(prior).filter(([k])=>shopKeys.has(k)));
  const hasSetup=Object.hasOwn(input.scenario,'setup');
  const onlySetup=hasSetup && Object.keys(input.scenario).length===1;
  const scenario=onlySetup?{...reusable,setup:input.scenario.setup}:
    {...(prior.setup?{setup:prior.setup}:{}),...input.scenario};
  // Database limit is jsonb::text bytes including its separator spacing.
  if(cafeSetupModel.jsonBytes(scenario)>2048)return reply(res,413);
  const row={scenario};
  headers['Content-Type'] = 'application/json';
  headers.Prefer = 'resolution=merge-duplicates,return=minimal';
  const result = await fetch(table,{method:'POST',headers,body:JSON.stringify(row)});
  return reply(res,result.ok ? 204 : result.status);
}

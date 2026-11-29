import {createHash} from 'node:crypto';

const fields = ['rent', 'extras', 'other', 'days', 'margin'];

export async function worksheetRequest({req, res, body, reply, endpoint, apiKey, token}) {
  if (!['GET','PUT'].includes(req.method)) return reply(res,405);
  const key = req.headers['x-worksheet-key'];
  if (typeof key !== 'string' || !/^[a-f0-9]{32}$/.test(key)) return reply(res,400);
  const keyHash = createHash('sha256').update(key).digest('hex');
  const headers = {apikey:apiKey, Authorization:'Bearer '+token, 'x-worksheet-key':key};
  const table = endpoint+'/rest/v1/private_rent_worksheets';
  if (req.method === 'GET') {
    const result = await fetch(table+'?select='+fields.join(',')+'&key_hash=eq.'+keyHash,{headers});
    if (!result.ok) return reply(res,result.status);
    const [row] = await result.json();
    if (!row) return reply(res,404);
    return reply(res,200,JSON.stringify(row),'application/json');
  }

  let input;
  try { input = JSON.parse(await body(req)); } catch { return reply(res,400); }
  if (!input || typeof input !== 'object' || Array.isArray(input) ||
      Object.keys(input).some(field=>!fields.includes(field))) return reply(res,400);
  const row = {key_hash:keyHash};
  for (const field of fields) {
    const value = input[field] ?? null;
    if (value !== null && (!Number.isFinite(value) || value < 0 ||
        (field === 'days' && (!Number.isInteger(value) || value < 1 || value > 31)) ||
        (field === 'margin' && value < 0.01))) return reply(res,400);
    row[field] = value;
  }
  if (fields.every(field=>row[field] === null)) return reply(res,400);
  headers['Content-Type'] = 'application/json';
  headers.Prefer = 'resolution=merge-duplicates,return=minimal';
  const result = await fetch(table,{method:'POST',headers,body:JSON.stringify(row)});
  return reply(res,result.ok ? 204 : result.status);
}

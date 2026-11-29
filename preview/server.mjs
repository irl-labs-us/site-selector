import http from 'node:http';
import { worksheetRequest } from './worksheet.mjs';
import { readFile, stat } from 'node:fs/promises';
import { createReadStream } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { extname, resolve, sep } from 'node:path';
import { randomBytes } from 'node:crypto';
import { runInNewContext } from 'node:vm';

const root = fileURLToPath(new URL('../prototype/', import.meta.url));
const login = await readFile(new URL('./login.html', import.meta.url));
const catalog = await readFile(resolve(root, 'discovery-data.js'), 'utf8');
const ids = new Set(runInNewContext(catalog + '\ndiscoveryCorridors.map(row => row.slice(0,5).join("|"))'));
const endpoint = 'https://litjpqnsbwnkwswdzfil.supabase.co';
const apiKey = 'sb_publishable_pVU2G_MnrqF4ySokee-dwg_8-rA1h96';
const email = process.env.PREVIEW_OWNER_EMAIL;
if (!email) throw new Error('Configure PREVIEW_OWNER_EMAIL');
const sessions = new Map();
const mime = {'.html':'text/html', '.js':'text/javascript', '.css':'text/css', '.png':'image/png', '.txt':'text/plain', '.md':'text/plain'};
setInterval(() => {
  for (const [id, value] of sessions) if (Date.now() >= value.until) sessions.delete(id);
}, 60000).unref();

async function body(req) {
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > 2048) throw new Error('Input too long');
    chunks.push(chunk);
  }
  return Buffer.concat(chunks).toString();
}
function reply(res, status, text = '', type = 'text/plain') {
  res.writeHead(status, {'Content-Type':type});
  res.end(text);
}
async function handle(req, res) {
  const path = new URL(req.url, 'http://localhost').pathname;
  res.setHeader('Cache-Control','private, no-store');
  res.setHeader('Referrer-Policy','same-origin');
  res.setHeader('X-Content-Type-Options','nosniff');
  res.setHeader('X-Frame-Options','DENY');
  if (path === '/healthz') return reply(res,200,'OK');
  if (!['GET','HEAD'].includes(req.method) && req.headers.origin !== 'https://' + req.headers.host)
    return reply(res,403);
  if (path === '/login' && req.method === 'POST') {
    const password = new URLSearchParams(await body(req)).get('password');
    if (!password) return reply(res,400);
    const auth = await fetch(endpoint+'/auth/v1/token?grant_type=password', {method:'POST', headers:{apikey:apiKey,'Content-Type':'application/json'}, body:JSON.stringify({email,password})});
    if (!auth.ok) return reply(res, auth.status === 429 ? 429 : 401, 'Sign-in failed. Return to the preview and try again.');
    const data = await auth.json();
    const id = randomBytes(32).toString('hex');
    sessions.set(id,{token:data.access_token,until:Date.now()+data.expires_in*1000});
    res.writeHead(303,{'Location':'/','Set-Cookie':'preview='+id+'; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age='+data.expires_in});
    return res.end();
  }
  const cookie = /(?:^|;\s*)preview=([a-f0-9]{64})(?:;|$)/.exec(req.headers.cookie || '')?.[1];
  const session = sessions.get(cookie);
  if (!session || session.until <= Date.now()) {
    if (path==='/' && req.method==='GET') return reply(res,200,login,'text/html');
    return reply(res,401,'Open the preview and sign in again.');
  }
  if (path === '/api/worksheet') {
    return worksheetRequest({req,res,body,reply,endpoint,apiKey,ids,token:session.token});
  }
  if (path === '/api/blocks') {
    const headers = {apikey:apiKey, Authorization:'Bearer '+session.token};
    let query = '?select=block_id';
    let method = req.method, payload;
    if (method === 'PUT' || method === 'DELETE') {
      const id = await body(req);
      if (!ids.has(id)) return reply(res,400,'Unknown block.');
      if (method === 'PUT') {
        method = 'POST';
        headers['Content-Type']='application/json';
        headers.Prefer='resolution=ignore-duplicates,return=minimal';
        payload=JSON.stringify({block_id:id});
        query='';
      } else query='?'+new URLSearchParams({block_id:'eq.'+id});
    } else if (method !== 'GET') return reply(res,405);
    // Paginate the owner's shortlist past PostgREST's default row cap.
    if (method === 'GET') {
      const blocks = [];
      let batch;
      do {
        const response = await fetch(endpoint+'/rest/v1/saved_blocks'+query+'&order=block_id&limit=500&offset='+blocks.length,{headers});
        if (!response.ok) return reply(res,response.status,'Could not load saved blocks.');
        batch = await response.json();
        blocks.push(...batch.map(row=>row.block_id));
      } while (batch.length===500);
      return reply(res,200,JSON.stringify(blocks),'application/json');
    }
    const result = await fetch(endpoint+'/rest/v1/saved_blocks'+query,{method,headers,body:payload});
    return reply(res,result.ok?204:result.status);
  }
  if (!['GET','HEAD'].includes(req.method)) return reply(res,405);
  const file = resolve(root,'.'+(path==='/'?'/index.html':decodeURIComponent(path)));
  if (!file.startsWith(resolve(root)+sep) || !mime[extname(file)]) return reply(res,404);
  const info = await stat(file).catch(()=>null);
  if (!info?.isFile()) return reply(res,404);
  if (file === resolve(root,'index.html')) {
    const html = (await readFile(file,'utf8')).replace('<html lang="en">','<html lang="en" data-private-preview>').replace('</body>','<script src="/block-sync.js"></script><script src="/worksheet-save.js"></script></body>');
    return reply(res,200,html,'text/html');
  }
  res.writeHead(200,{'Content-Type':mime[extname(file)],'Content-Length':info.size});
  if (req.method==='HEAD') return res.end();
  createReadStream(file).on('error',()=>res.destroy()).pipe(res);
}
http.createServer((req,res)=>handle(req,res).catch(()=>reply(res,502,'Preview request failed.'))).listen(Number(process.env.PORT||8080),'0.0.0.0');

import http from 'node:http';
import {passwordFieldEnhancement} from './password-fields.mjs';
import {createPasswordRecovery} from './password-recovery.mjs';
import {admitProfile} from './profile-registration.mjs';
import {confirmationCandidates,confirmationRequest} from './cafe-confirmations.mjs';
import {researchRequest} from './listing-research.mjs';
import { mapboxScripts } from './mapbox.mjs';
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
// SS-BK-17: café-model block faces can be saved too.
for (const id of runInNewContext(await readFile(resolve(root, 'cafe-blocks.js'), 'utf8') + '\ncafeBlocks.rows.map(row => row[0])')) ids.add(id);
const cafeCandidates=confirmationCandidates(runInNewContext(await readFile(resolve(root,'cafe-blocks.js'),'utf8')+';cafeBlocks'));
const endpoint = 'https://litjpqnsbwnkwswdzfil.supabase.co';
const apiKey = 'sb_publishable_pVU2G_MnrqF4ySokee-dwg_8-rA1h96';
const email = process.env.PREVIEW_OWNER_EMAIL;
if (!email) throw new Error('Configure PREVIEW_OWNER_EMAIL');
const sessions = new Map();
const sharedEmail=email.trim().toLowerCase();
const recovery=createPasswordRecovery({endpoint,apiKey,sharedEmail,body:req=>body(req,32768),onPasswordReset:owner=>{for(const [id,session] of sessions)if(session.owner===owner)sessions.delete(id);}});
function accountPage(message='',guest=false,entry='profile'){
  const invite='<label for="invite">Shared preview password</label><input id="invite" type="password" name="invite" autocomplete="off" required>';
  const shared=entry==='shared';
  return login.toString()
    .replace('<!--guest-hidden-->',shared?'':' hidden')
    .replace('<!--profile-hidden-->',shared?' hidden':'')
    .replace('<!--message-->',message || (shared?'Enter the shared preview password to try Next Block.':'Sign in to your Next Block profile.'))
    .replace('<!--invite-->',guest?'':invite)
    .replace('<!--password-controls-->',passwordFieldEnhancement);
}
async function passwordLogin(email,password){
  const response=await fetch(endpoint+'/auth/v1/token?grant_type=password',{method:'POST',
    headers:{apikey:apiKey,'Content-Type':'application/json'},body:JSON.stringify({email,password})});
  return response.ok ? response.json() : null;
}
function authHeaders(token){
  return {apikey:apiKey,Authorization:'Bearer '+token,'Content-Type':'application/json'};
}
function beginSession(res,auth,personal,oldCookie,carryScope){
  sessions.delete(oldCookie);
  const id=randomBytes(32).toString('hex');
  sessions.set(id,{token:auth.access_token,until:Date.now()+auth.expires_in*1000,personal,
    owner:auth.user.id,scope:randomBytes(16).toString('hex'),carryScope});
  res.writeHead(303,{Location:'/','Set-Cookie':'preview='+id+'; HttpOnly; Secure; SameSite=Strict; Path=/'});
  res.end();
}
const mime = {'.ttf':'font/ttf', '.html':'text/html', '.js':'text/javascript', '.css':'text/css', '.png':'image/png', '.txt':'text/plain', '.md':'text/plain'};
setInterval(() => {
  for (const [id, value] of sessions) if (Date.now() >= value.until) sessions.delete(id);
}, 60000).unref();

async function body(req,limit=2048) {
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > limit) throw new Error('Input too long');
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
  res.setHeader('Referrer-Policy','strict-origin-when-cross-origin');
  res.setHeader('X-Content-Type-Options','nosniff');
  res.setHeader('X-Frame-Options','DENY');
  if(await recovery.handle(req,res,new URL(req.url,'https://'+req.headers.host)))return;
  if (path === '/healthz') return reply(res,200,'OK');
  // Only these brand assets are public; application and private API gates stay below.
  if (['GET','HEAD'].includes(req.method) &&
      ['/visual-foundation.css','/fonts/source-sans-3.ttf','/fonts/newsreader.ttf'].includes(path)) {
    const asset=await readFile(resolve(root,'.'+path));
    res.writeHead(200,{'Content-Type':path.endsWith('.css')?'text/css; charset=utf-8':'font/ttf','Content-Length':asset.length});
    return res.end(req.method==='HEAD'?undefined:asset);
  }
  if (!['GET','HEAD'].includes(req.method) && req.headers.origin !== 'https://' + req.headers.host)
    return reply(res,403);
  const cookie = /(?:^|;\s*)preview=([a-f0-9]{64})(?:;|$)/.exec(req.headers.cookie || '')?.[1];
  const cached=sessions.get(cookie);
  const session=cached && cached.until>Date.now() ? cached : null;
  const guest=Boolean(session && !session.personal);
  if(path==='/account' && req.method==='GET')return reply(res,200,accountPage('',guest),'text/html');
  if(path==='/logout' && req.method==='POST'){
    sessions.delete(cookie);
    res.setHeader('Set-Cookie','preview=; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=0');
    if(req.headers.accept==='application/json')return reply(res,204);
    res.writeHead(303,{Location:'/'});
    return res.end();
  }
  if(['/login','/guest','/register'].includes(path) && req.method==='POST'){
    const values=new URLSearchParams(await body(req));
    const address=(values.get('email')||'').trim().toLowerCase();
    const password=values.get('password')||'';
    const show=(status,msg)=>reply(res,status,accountPage(msg,guest,path==='/guest'?'shared':'profile'),'text/html');
    if(path==='/guest'){
      const auth=await passwordLogin(sharedEmail,password);
      return auth?beginSession(res,auth,false,cookie):show(401,'Check your preview password and try again.');
    }
    if(!address || address===sharedEmail || !password)return show(400,'Use your own profile email and password.');
    if(path==='/register'){
      const grant=guest ? session.token : (await passwordLogin(sharedEmail,values.get('invite')||''))?.access_token;
      if(!grant)return show(403,'Enter the shared preview password to create a profile.');
      if(password.length<10)return show(400,'Choose a password with at least ten characters.');
      const admitted=await admitProfile({endpoint,apiKey,token:grant,email:address});
      if(!admitted)return show(503,'Profile registration is unavailable. Try again later.');
      const signupUrl=new URL('/auth/v1/signup',endpoint);
      signupUrl.searchParams.set('redirect_to','https://phone-preview-phone-preview-a71260df.up.railway.app/account');
      const signup=await fetch(signupUrl,{method:'POST',headers:{apikey:apiKey,'Content-Type':'application/json'},
        body:JSON.stringify({email:address,password})});
      if(!signup.ok)return show(signup.status,'Could not create this profile. If you already registered, sign in above. Otherwise check the email and password or try again later.');
      const auth=await signup.json();
      if(auth.access_token)return beginSession(res,auth,true,cookie,guest?session.scope:null);
      return show(200,'Check your email to confirm your profile, then return here to sign in.');
    }
    const auth=await passwordLogin(address,password);
    if(!auth)return show(401,'Check your profile email and password. New profiles must confirm their email first.');
    const admitted=await fetch(endpoint+'/rest/v1/preview_profile_invitations?select=email&limit=1',{headers:authHeaders(auth.access_token)});
    if(!admitted.ok)return show(503,'Could not check preview access. Try again.');
    if(!(await admitted.json()).length)return show(403,'Register this email for the private preview first.');
    return beginSession(res,auth,true,cookie,guest?session.scope:null);
  }
  if (!session) {
    if (path==='/' && req.method==='GET') return reply(res,200,accountPage('',false,'shared'),'text/html');
    return reply(res,401,'Open the preview and sign in again.');
  }
  if(path.startsWith('/api/') && req.headers['x-preview-scope']!==session.scope)
    return reply(res,401,'Your session changed. Reload this page.');
  if (path === '/api/listing-research') {
    return researchRequest({req,res,body,reply,session});
  }
  if(path==='/api/cafe-confirmations')return confirmationRequest({req,res,body,reply,candidates:cafeCandidates,token:session.token,personal:session.personal});
  if (path === '/api/worksheet') {
    if(!session.personal || process.env.NEXT_BLOCK_PROFILE_FIGURES!=='enabled')return reply(res,403);
    return worksheetRequest({req,res,body,reply,endpoint,apiKey,ids,owner:session.owner,token:session.token});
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
    const html = (await readFile(file,'utf8')).replace('<html lang="en">',`<html lang="en" data-private-preview data-profile-figures="${process.env.NEXT_BLOCK_PROFILE_FIGURES==='enabled'?'enabled':'session'}" data-owner="${session.personal?session.owner:'guest'}" data-scope="${session.scope}" data-until="${session.until}" data-carry="${session.carryScope||''}">`).replace('</body>','<script src="/block-sync.js"></script></body>');
    return reply(res,200,html.replace('<script src="vendor/leaflet.js"></script>', '<script src="vendor/leaflet.js"></script>'+mapboxScripts().replace('<script src="/mapbox-map-adapter.js"></script>', '')),'text/html');
  }
  res.writeHead(200,{'Content-Type':mime[extname(file)],'Content-Length':info.size});
  if (req.method==='HEAD') return res.end();
  createReadStream(file).on('error',()=>res.destroy()).pipe(res);
}
http.createServer((req,res)=>handle(req,res).catch(()=>reply(res,502,'Preview request failed.'))).listen(Number(process.env.PORT||8080),'0.0.0.0');

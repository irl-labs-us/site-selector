import {passwordFieldEnhancement,passwordFieldCsp} from './password-fields.mjs';
import {randomBytes,createHash,createHmac,timingSafeEqual} from 'node:crypto';
export const recoveryOrigin='https://phone-preview-phone-preview-a71260df.up.railway.app';
const ttl=60*60*1000,readyTtl=10*60*1000,cookieName='__Host-nextblock-recovery';
const escape=v=>String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function page(title,content){return '<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'+title+' · Next Block</title><style>*{box-sizing:border-box}body{max-width:30rem;margin:8vh auto;padding:1.5rem;background:#faf9f5;color:#153d39;font:1rem/1.5 system-ui}h1{font:2.2rem Georgia}label,input,button{display:block}input,button{width:100%;padding:.8rem;margin:.5rem 0 1rem;border:1px solid #aab8ae;border-radius:.5rem;font:inherit}button{background:#225849;color:white}a{color:inherit}.note{font-size:.9rem}</style><h1>'+title+'</h1>'+content+passwordFieldEnhancement+'</html>';}
const requestPage=(message='')=>page('Reset your password',(message?'<p role="status">'+escape(message)+'</p>':'')+'<p>Enter your personal profile email.</p><form method="post" action="/forgot-password"><label for="recovery-email">Profile email</label><input id="recovery-email" type="email" name="email" maxlength="254" autocomplete="username" required><button>Send reset link</button></form><p class="note">Open the email link in this browser. If your email app opens a different browser, copy the link back here. Use the newest link.</p><p><a href="/account">Back to personal sign-in</a></p>');
const unavailable=()=>page('Reset link unavailable','<p>This link expired, was already used, or was opened in a different browser. Open the newest link in the browser that requested it, or request another.</p><p><a href="/forgot-password">Request another reset link</a></p><p><a href="/account">Back to personal sign-in</a></p>');
function resetPage(flow,message=''){return page('Choose a new password',(message?'<p role="alert">'+escape(message)+'</p>':'')+'<form method="post" action="/reset-password"><input type="hidden" name="csrf" value="'+escape(flow.csrf)+'"><label for="new-password">New personal password</label><input id="new-password" type="password" name="password" minlength="10" maxlength="1024" autocomplete="new-password" required><label for="confirm-password">Confirm new password</label><input id="confirm-password" type="password" name="confirm" minlength="10" maxlength="1024" autocomplete="new-password" required><button>Save new password</button></form><p class="note">At least 10 characters. This link can change your personal password once.</p><p><a href="/forgot-password">Request another reset link</a></p>');}
export function createPasswordRecovery({endpoint,apiKey,sharedEmail,body,onPasswordReset,fetcher=(...a)=>fetch(...a),now=()=>Date.now(),origin=recoveryOrigin,responseFloor=500}){
 const flows=new Map(),cooldowns=new Map(),pepper=randomBytes(32);let windowStart=now(),windowCount=0;
 const hash=v=>createHmac('sha256',pepper).update(v).digest('hex');
 const cookie=(id,seconds)=>cookieName+'='+id+'; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age='+seconds;
 const readCookie=req=>/(?:^|;\s*)__Host-nextblock-recovery=([a-f0-9]{64})(?:;|$)/.exec(req.headers.cookie||'')?.[1];
 const auth=(path,options={})=>fetcher(endpoint+'/auth/v1'+path,{...options,headers:{apikey:apiKey,'Content-Type':'application/json',...options.headers},signal:AbortSignal.timeout(8000)});
 async function revoke(token,scope='local'){if(token)try{await auth('/logout?scope='+scope,{method:'POST',headers:{Authorization:'Bearer '+token}});}catch{}}
 function discard(id){const flow=flows.get(id);flows.delete(id);if(flow?.token)void revoke(flow.token);}
 function prune(){for(const [id,f] of flows)if(f.until<=now()&&!f.busy)discard(id);for(const [k,until] of cooldowns)if(until<=now())cooldowns.delete(k);}
 async function personal(token,emailHash){
  const r=await auth('/user',{headers:{Authorization:'Bearer '+token}});if(!r.ok)return null;const user=await r.json();
  if(!user?.id||typeof user.email!=='string'||user.is_anonymous||user.email.toLowerCase()===sharedEmail||hash(user.email.trim().toLowerCase())!==emailHash)return null;
  const headers={apikey:apiKey,Authorization:'Bearer '+token};
  const [admission,enroller]=await Promise.all([fetcher(endpoint+'/rest/v1/preview_profile_invitations?select=email&limit=1',{headers,signal:AbortSignal.timeout(8000)}),fetcher(endpoint+'/rest/v1/preview_enrollers?select=user_id&limit=1',{headers,signal:AbortSignal.timeout(8000)})]);
  if(!admission.ok||!enroller.ok)return null;const [allowed,privileged]=await Promise.all([admission.json(),enroller.json()]);
  return Array.isArray(allowed)&&allowed.length===1&&Array.isArray(privileged)&&!privileged.length?user:null;
 }
 function send(res,status,html){res.writeHead(status,{'Content-Type':'text/html; charset=utf-8'});res.end(html);}
 function redirect(res,path){res.writeHead(303,{Location:path});res.end();}
 async function handle(req,res,url){
  const path=url.pathname,callback=path==='/account'&&(url.searchParams.has('code')||url.searchParams.has('error'));
  if(!['/forgot-password','/reset-password'].includes(path)&&!callback)return false;
  res.setHeader('Cache-Control','private, no-store');// Form POSTs under no-referrer send Origin:null in real browsers. Keep
  // code-bearing callbacks private; clean form pages send only the site origin.
  res.setHeader('Referrer-Policy',callback?'no-referrer':'origin');res.setHeader('X-Frame-Options','DENY');
  res.setHeader('Content-Security-Policy',"default-src 'none'; style-src 'unsafe-inline'; script-src "+passwordFieldCsp+"; form-action 'self'; base-uri 'none'; frame-ancestors 'none'");
  if(!['GET','POST'].includes(req.method)){send(res,405,unavailable());return true;}
  if(req.method==='POST'&&req.headers.origin!=='https://'+req.headers.host){send(res,403,unavailable());return true;}
  prune();const id=readCookie(req),flow=flows.get(id);
  if(path==='/forgot-password'){
   if(req.method==='GET'){send(res,200,requestPage(url.searchParams.has('sent')?'If this email belongs to a personal profile, check your inbox for a reset link. Allow a minute before requesting another.':''));return true;}
   if(flow?.busy){redirect(res,'/forgot-password?sent=1');return true;}
   if(flow)flow.busy=true;
   try{
   const started=Date.now(),values=new URLSearchParams(await body(req)),email=(values.get('email')||'').trim().toLowerCase();
   if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)||email.length>254){send(res,400,requestPage('Enter a valid profile email.'));return true;}
   const emailHash=hash(email);if(now()-windowStart>=60000){windowStart=now();windowCount=0;}
   if(cooldowns.has(emailHash)||windowCount>=30||flows.size>=1000){await new Promise(r=>setTimeout(r,Math.max(0,responseFloor-(Date.now()-started))));redirect(res,'/forgot-password?sent=1');return true;}
   cooldowns.set(emailHash,now()+60000);windowCount++;
   const verifier=randomBytes(48).toString('base64url'),challenge=createHash('sha256').update(verifier).digest('base64url');
   let accepted=email===sharedEmail;
   try{if(email!==sharedEmail){const r=await auth('/recover?'+new URLSearchParams({redirect_to:origin+'/account'}),{method:'POST',body:JSON.stringify({email,code_challenge:challenge,code_challenge_method:'s256'})});accepted=r.ok;}}catch{}
   const next=randomBytes(32).toString('hex');
   if(!accepted&&flow){flows.delete(id);flows.set(next,flow);}
   else{flows.set(next,{verifier,emailHash,phase:'pending',until:now()+ttl,csrf:randomBytes(32).toString('hex'),busy:false});discard(id);}
   // Rotate an opaque cookie for every provider outcome. Preserve a previous
   // verifier on throttling/failure so an already-sent link keeps working.
   res.setHeader('Set-Cookie',cookie(next,ttl/1000));await new Promise(r=>setTimeout(r,Math.max(0,responseFloor-(Date.now()-started))));redirect(res,'/forgot-password?sent=1');
   return true;
   }finally{if(flow)flow.busy=false;}
  }
  if(callback){
   if(req.method!=='GET'||!flow||flow.phase!=='pending'||flow.busy||url.searchParams.has('error')){redirect(res,'/reset-password');return true;}
   const code=url.searchParams.get('code');if(!code||code.length>2048){redirect(res,'/reset-password');return true;}
   if((flow.attempts=(flow.attempts||0)+1)>5){discard(id);redirect(res,'/reset-password');return true;}
   flow.busy=true;let issuedToken=null;
   try{
    const r=await auth('/token?grant_type=pkce',{method:'POST',body:JSON.stringify({auth_code:code,code_verifier:flow.verifier})});
    if(!r.ok){redirect(res,'/reset-password');return true;}
    const session=await r.json(),token=session?.access_token;
    if(typeof token!=='string'||token.length>16000){redirect(res,'/reset-password');return true;}
    issuedToken=token;
    if(!Number.isFinite(Number(session.expires_in))||Number(session.expires_in)<=0){discard(id);redirect(res,'/reset-password');return true;}
    const user=await personal(token,flow.emailHash);
    if(!user||flows.get(id)!==flow||flow.until<=now()){discard(id);redirect(res,'/reset-password');return true;}
    flow.token=token;issuedToken=null;flow.owner=user.id;flow.phase='ready';flow.verifier=null;flow.until=now()+Math.min(readyTtl,Math.max(0,Number(session.expires_in)||0)*1000);
    res.setHeader('Set-Cookie',cookie(id,Math.max(0,Math.floor((flow.until-now())/1000))));redirect(res,'/reset-password');
   }catch{redirect(res,'/reset-password');}finally{flow.busy=false;if(issuedToken)await revoke(issuedToken);}
   return true;
  }
  if(!flow||flow.phase!=='ready'||flow.until<=now()){res.setHeader('Set-Cookie',cookie('',0));send(res,410,unavailable());return true;}
  if(req.method==='GET'){send(res,200,resetPage(flow));return true;}
  if(flow.busy){send(res,409,resetPage(flow,'A password change is already processing. Wait a moment.'));return true;}
  const values=new URLSearchParams(await body(req)),csrf=values.get('csrf')||'',password=values.get('password')||'';
  if(!/^[a-f0-9]{64}$/.test(csrf)||!timingSafeEqual(Buffer.from(csrf),Buffer.from(flow.csrf))){send(res,403,unavailable());return true;}
  if(password.length<10||password.length>1024||password!==values.get('confirm')){send(res,400,resetPage(flow,'Use at least 10 characters and enter the same password twice.'));return true;}
  // Claim after asynchronous body parsing; another submission may have won.
  if(flows.get(id)!==flow||flow.phase!=='ready'||flow.until<=now()){send(res,410,unavailable());return true;}
  if(flow.busy){send(res,409,resetPage(flow,'A password change is already processing. Wait a moment.'));return true;}
  flow.busy=true;
  try{
   const user=await personal(flow.token,flow.emailHash);
   if(!user||user.id!==flow.owner||flows.get(id)!==flow||flow.until<=now()){discard(id);res.setHeader('Set-Cookie',cookie('',0));send(res,410,unavailable());return true;}
   const r=await auth('/user',{method:'PUT',headers:{Authorization:'Bearer '+flow.token},body:JSON.stringify({password})});
   if(!r.ok){if(r.status===401){discard(id);res.setHeader('Set-Cookie',cookie('',0));send(res,410,unavailable());}else send(res,422,resetPage(flow,'The password could not be changed. Choose a different, stronger password or request a new link.'));return true;}
   onPasswordReset(user.id);flows.delete(id);await revoke(flow.token,'global');flow.token=null;
   res.setHeader('Set-Cookie',[cookie('',0),'preview=; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=0']);
   send(res,200,page('Password updated','<p>Your personal password has been updated.</p><p><a href="/account">Sign in with your new password</a></p>'));
  }catch{send(res,503,resetPage(flow,'The password change could not be completed. Please try again.'));}finally{flow.busy=false;}
  return true;
 }
 const timer=setInterval(prune,60000);timer.unref();
 return {handle,close(){clearInterval(timer);for(const id of flows.keys())discard(id);}};
}

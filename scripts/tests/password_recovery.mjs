import {test} from 'node:test';import assert from 'node:assert/strict';import {createHash} from 'node:crypto';
import {createPasswordRecovery,recoveryOrigin} from '../../preview/password-recovery.mjs';
function harness(t){
 const calls=[],invalidated=[];let clock=100000,exchange,providerError=0,updateError=0,user={id:'personal-fixture',email:'owner@example.invalid'},admitted=true,enroller=false,throwLookup=false,bodyReader=null;
 const fetcher=async(url,o={})=>{calls.push({url,...o});
  if(url.includes('/recover?'))return new Response('{}',{status:providerError||200});
  if(url.includes('/token?'))return exchange?exchange(url,o):Response.json({access_token:'recovery-fixture-token',refresh_token:'never-stored-refresh',expires_in:3600});
  if(url.endsWith('/auth/v1/user')&&o.method==='PUT')return new Response('{}',{status:updateError||200});
  if(url.endsWith('/auth/v1/user')){if(throwLookup)throw Error('provider unavailable');return Response.json(user);}
  if(url.includes('/preview_profile_invitations'))return Response.json(admitted?[{email:user.email}]:[]);
  if(url.includes('/preview_enrollers'))return Response.json(enroller?[{user_id:user.id}]:[]);
  if(url.includes('/logout?'))return new Response(null,{status:204});throw Error('Unexpected request');
 };
 const recovery=createPasswordRecovery({endpoint:'https://example.invalid',apiKey:'public-fixture',sharedEmail:'shared@example.invalid',body:async req=>bodyReader?bodyReader(req):req.payload,onPasswordReset:id=>invalidated.push(id),fetcher,now:()=>clock,responseFloor:0});t.after(()=>recovery.close());
 async function route(path,{method='GET',cookie='',values={},origin='https://preview.test'}={}){
  const headers={},res={setHeader(k,v){headers[k.toLowerCase()]=v},writeHead(status,h){this.status=status;for(const [k,v] of Object.entries(h))headers[k.toLowerCase()]=v},end(body=''){this.body=body}},req={method,headers:{host:'preview.test',origin,cookie},payload:new URLSearchParams(values).toString()};
  const handled=await recovery.handle(req,res,new URL(path,'https://preview.test'));return {handled,status:res.status,body:res.body,headers};
 }
 const cookie=r=>{const v=r.headers['set-cookie'];return (Array.isArray(v)?v[0]:v||'').split(';')[0]};
 const request=async(email='owner@example.invalid',old='')=>route('/forgot-password',{method:'POST',cookie:old,values:{email}});
 const callback=c=>route('/account?code=fixture-code',{cookie:c});
 const csrf=r=>/name="csrf" value="([a-f0-9]{64})"/.exec(r.body)?.[1];
 const save=(c,token,password='new-fixture-password',confirm=password)=>route('/reset-password',{method:'POST',cookie:c,values:{csrf:token,password,confirm}});
 const ready=async()=>{const sent=await request(),c=cookie(sent);await callback(c);return {c,form:await route('/reset-password',{cookie:c})}};
 return {calls,invalidated,route,cookie,request,callback,csrf,save,ready,advance:ms=>clock+=ms,setUser:v=>user=v,setAdmitted:v=>admitted=v,setEnroller:v=>enroller=v,setExchange:v=>exchange=v,setProviderError:v=>providerError=v,setUpdateError:v=>updateError=v,failLookup:()=>throwLookup=true,setBody:reader=>bodyReader=reader};
}
test('recovery uses S256, trusted redirect, private cookie and one-use restricted reset session',async t=>{
 const h=harness(t),sent=await h.request('  OWNER@EXAMPLE.INVALID '),c=h.cookie(sent);assert.equal(sent.status,303);assert.equal(sent.headers.location,'/forgot-password?sent=1');assert.match(sent.headers['set-cookie'],/HttpOnly; Secure; SameSite=Lax; Path=\//);
 const recover=h.calls.find(c=>c.url.includes('/recover?')),payload=JSON.parse(recover.body);assert.equal(payload.email,'owner@example.invalid');assert.equal(payload.code_challenge_method,'s256');assert.equal(new URL(recover.url).searchParams.get('redirect_to'),recoveryOrigin+'/account');
 const cb=await h.callback(c);assert.equal(cb.headers.location,'/reset-password');assert(!JSON.stringify(cb).includes('recovery-fixture-token'));
 const tokenCall=h.calls.find(c=>c.url.includes('/token?')),verifier=JSON.parse(tokenCall.body).code_verifier;assert.equal(createHash('sha256').update(verifier).digest('base64url'),payload.code_challenge);
 const form=await h.route('/reset-password',{cookie:c});assert.equal(form.status,200);assert(form.body.includes('autocomplete="new-password"'));assert(!form.body.includes('recovery-fixture-token'));
 const saved=await h.save(c,h.csrf(form));assert.equal(saved.status,200);assert(saved.body.includes('Password updated'));assert.deepEqual(h.invalidated,['personal-fixture']);assert.match(saved.headers['set-cookie'][0],/Max-Age=0/);assert(saved.headers['set-cookie'][1].startsWith('preview=;'));assert(h.calls.some(c=>c.url.endsWith('/logout?scope=global')));
 assert.equal((await h.save(c,h.csrf(form))).status,410);await h.callback(c);assert.equal(h.calls.filter(c=>c.url.includes('/token?')).length,1);assert.equal(h.calls.filter(c=>c.method==='PUT').length,1);
});
test('unknown/shared requests stay generic; shared password is never targeted and cooldown preserves existing flow',async t=>{
 const h=harness(t),shared=await h.request('shared@example.invalid'),unknown=await h.request('unknown@example.invalid');assert.equal(shared.headers.location,unknown.headers.location);assert.equal(shared.status,unknown.status);assert.equal(h.calls.filter(c=>c.url.includes('/recover?')).length,1);
 const sent=await h.request(),c=h.cookie(sent),limited=await h.request('owner@example.invalid',c);assert(!limited.headers['set-cookie']);await h.callback(c);assert.equal((await h.route('/reset-password',{cookie:c})).status,200);
 h.advance(61000);h.setProviderError(429);const throttle=await h.request('owner@example.invalid',c);assert(throttle.headers['set-cookie']);assert.equal((await h.route('/reset-password',{cookie:h.cookie(throttle)})).status,200);
});
test('missing cookie, ordinary app cookie, expired link and provider rejection cannot open password form',async t=>{
 const h=harness(t);await h.callback('preview=ordinary-session');assert.equal(h.calls.length,0);assert.equal((await h.route('/reset-password',{cookie:'preview=ordinary-session'})).status,410);
 const sent=await h.request(),c=h.cookie(sent);h.setExchange(()=>Response.json({error:'invalid_grant'},{status:400}));await h.callback(c);assert.equal((await h.route('/reset-password',{cookie:c})).status,410);
 h.advance(3600001);await h.callback(c);assert.equal(h.calls.filter(c=>c.url.includes('/token?')).length,1);
});
test('only admitted personal identity matching the requested email can enter reset flow',async t=>{
 for(const scenario of ['different','shared','enroller','unadmitted']){
  const h=harness(t),sent=await h.request(scenario==='shared'?'shared@example.invalid':'owner@example.invalid'),c=h.cookie(sent);
  if(scenario==='different')h.setUser({id:'other',email:'other@example.invalid'});if(scenario==='shared')h.setUser({id:'shared',email:'shared@example.invalid'});if(scenario==='enroller')h.setEnroller(true);if(scenario==='unadmitted')h.setAdmitted(false);
  await h.callback(c);assert.equal((await h.route('/reset-password',{cookie:c})).status,410);assert.equal(h.invalidated.length,0);assert(h.calls.some(c=>c.url.endsWith('/logout?scope=local')));
 }
});
test('origin, CSRF, matching password and expiry checks guard updates; weak-password errors remain retryable',async t=>{
 const h=harness(t),{c,form}=await h.ready(),csrf=h.csrf(form);
 assert.equal((await h.route('/reset-password',{method:'POST',cookie:c,values:{csrf,password:'new-fixture-password',confirm:'new-fixture-password'},origin:'https://evil.invalid'})).status,403);
 assert.equal((await h.save(c,'é'.repeat(64))).status,403);assert.equal((await h.save(c,'a'.repeat(64))).status,403);assert.equal((await h.save(c,csrf,'short')).status,400);assert.equal((await h.save(c,csrf,'new-fixture-password','different')).status,400);assert.equal(h.calls.filter(c=>c.method==='PUT').length,0);
 h.setUpdateError(422);assert.equal((await h.save(c,csrf)).status,422);assert.equal((await h.route('/reset-password',{cookie:c})).status,200);
 h.advance(600001);assert.equal((await h.save(c,csrf)).status,410);
});
test('admission is checked again before changing password; failed identity lookup revokes issued recovery session',async t=>{
 const h=harness(t),{c,form}=await h.ready();h.setAdmitted(false);assert.equal((await h.save(c,h.csrf(form))).status,410);assert(!h.calls.some(c=>c.method==='PUT'));
 const second=harness(t),sent=await second.request(),cookie=second.cookie(sent);second.failLookup();await second.callback(cookie);assert(second.calls.some(c=>c.url.endsWith('/logout?scope=local')));assert.equal((await second.route('/reset-password',{cookie})).status,410);
});
test('concurrent callbacks and new requests cannot replace a flow during code exchange',async t=>{
 const h=harness(t),sent=await h.request(),c=h.cookie(sent);let finish;
 h.setExchange(()=>new Promise(r=>finish=r));const first=h.callback(c);await new Promise(r=>setImmediate(r));await h.callback(c);const concurrent=await h.request('other@example.invalid',c);assert(!concurrent.headers['set-cookie']);assert.equal(h.calls.filter(c=>c.url.includes('/token?')).length,1);assert.equal(h.calls.filter(c=>c.url.includes('/recover?')).length,1);
 finish(Response.json({access_token:'recovery-fixture-token',expires_in:3600}));await first;assert.equal((await h.route('/reset-password',{cookie:c})).status,200);
});

test('concurrent reset submissions claim the update lock after delayed body parsing',async t=>{
 const h=harness(t),{c,form}=await h.ready(),waiters=[];h.setBody(req=>new Promise(resolve=>waiters.push(()=>resolve(req.payload))));
 const first=h.save(c,h.csrf(form)),second=h.save(c,h.csrf(form));await new Promise(r=>setImmediate(r));assert.equal(waiters.length,2);waiters.forEach(resolve=>resolve());
 const results=await Promise.all([first,second]);assert.deepEqual(results.map(x=>x.status).sort(),[200,409]);assert.equal(h.calls.filter(c=>c.method==='PUT').length,1);
});
test('new-link request locks an existing verifier before body parsing; callback cannot race replacement',async t=>{
 const h=harness(t),sent=await h.request(),c=h.cookie(sent);h.advance(61000);let finish;
 h.setBody(req=>new Promise(resolve=>finish=()=>resolve(req.payload)));const newer=h.request('owner@example.invalid',c);await new Promise(r=>setImmediate(r));await h.callback(c);assert.equal(h.calls.filter(c=>c.url.includes('/token?')).length,0);
 finish();const next=await newer;h.setBody(null);await h.callback(h.cookie(next));assert.equal((await h.route('/reset-password',{cookie:h.cookie(next)})).status,200);
});
test('provider rejection has the same response and cookie shape as a successful request',async t=>{
 const h=harness(t),ok=await h.request();h.setProviderError(429);const rejected=await h.request('another@example.invalid');
 assert.equal(ok.status,rejected.status);assert.equal(ok.headers.location,rejected.headers.location);assert.equal(ok.headers['set-cookie'].split(';').slice(1).join(';'),rejected.headers['set-cookie'].split(';').slice(1).join(';'));
});

test('form documents preserve browser Origin while callback responses suppress code referrers',async t=>{
 const h=harness(t);assert.equal((await h.route('/forgot-password')).headers['referrer-policy'],'origin');
 const sent=await h.request(),cookie=h.cookie(sent);assert.equal(sent.headers['referrer-policy'],'origin');
 assert.equal((await h.callback(cookie)).headers['referrer-policy'],'no-referrer');
 assert.equal((await h.route('/reset-password',{cookie})).headers['referrer-policy'],'origin');
 assert.equal((await h.route('/reset-password')).headers['referrer-policy'],'origin');
 // Null-origin requests remain rejected; no CSRF exception is added.
 assert.equal((await h.route('/forgot-password',{method:'POST',origin:'null',values:{email:'owner@example.invalid'}})).status,403);
});
test('recovery cookie works before or after existing profile and browser cookies',async t=>{
 for(const position of ['first','middle','last']){
  const h=harness(t),sent=await h.request(),c=h.cookie(sent);
  const extras=['preview='+'b'.repeat(64),'preference=fixture'];
  const combined=position==='first'?[c,...extras].join('; '):position==='middle'?[extras[0],c,extras[1]].join('; '):[...extras,c].join('; ');
  await h.callback(combined);const form=await h.route('/reset-password',{cookie:combined});assert.equal(form.status,200,position);
  assert.match(form.body,/autocomplete="new-password"/);assert.match(form.body,/aria-pressed/);
  assert.equal((await h.save(combined,h.csrf(form))).status,200,position);
  assert.equal(h.calls.filter(c=>c.method==='PUT').length,1);
 }
});

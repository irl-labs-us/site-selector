import {test} from 'node:test';import assert from 'node:assert/strict';import http from 'node:http';
test('deployed server exposes recovery from sign-in, exchanges cookie-bound code and accepts a new password only in reset session',async t=>{
 const oldEmail=process.env.PREVIEW_OWNER_EMAIL,oldPort=process.env.PORT,original=http.createServer;let server;const calls=[];
 process.env.PREVIEW_OWNER_EMAIL='shared@example.invalid';process.env.PORT='0';http.createServer=(...a)=>(server=original(...a));
 t.mock.method(globalThis,'fetch',async(url,o={})=>{calls.push({url,...o});
  if(url.includes('/token?grant_type=password'))return Response.json({access_token:'fixture-personal-token',expires_in:3600,user:{id:'fixture-profile'}});
  if(url.includes('/recover?'))return Response.json({});if(url.includes('/token?grant_type=pkce'))return Response.json({access_token:'fixture-recovery-token',expires_in:3600});
  if(url.endsWith('/auth/v1/user'))return Response.json({id:'fixture-profile',email:'owner@example.invalid'});
  if(url.includes('/preview_profile_invitations'))return Response.json([{email:'owner@example.invalid'}]);if(url.includes('/preview_enrollers'))return Response.json([]);if(url.includes('/logout?'))return new Response(null,{status:204});throw Error('Unexpected provider call');
 });
 try{
  await import('../../preview/server.mjs');if(!server.listening)await new Promise(r=>server.once('listening',r));const port=server.address().port;
  const request=(path,{method='GET',cookie='',values={},origin='https://127.0.0.1:'+port}={})=>new Promise((resolve,reject)=>{const req=http.request({host:'127.0.0.1',port,path,method,headers:{origin,cookie,'Content-Type':'application/x-www-form-urlencoded'}},res=>{let text='';res.on('data',x=>text+=x);res.on('end',()=>resolve({status:res.statusCode,headers:res.headers,body:text}));});req.on('error',reject);req.end(method==='POST'?new URLSearchParams(values).toString():undefined);});
  const account=await request('/account');assert.equal(account.status,200);assert(account.body.includes('href="/forgot-password"'));assert.equal((await request('/forgot-password')).headers['referrer-policy'],'origin');
  const signed=await request('/login',{method:'POST',values:{email:'owner@example.invalid',password:'fixture-original-password'}});assert.equal(signed.status,303);const appCookie=signed.headers['set-cookie'][0].split(';')[0];assert((await request('/',{cookie:appCookie})).body.includes('data-owner="fixture-profile"'));
  const sent=await request('/forgot-password',{method:'POST',values:{email:'owner@example.invalid'}});assert.equal(sent.status,303);const cookie=appCookie+'; preference=fixture; '+sent.headers['set-cookie'][0].split(';')[0];assert(sent.headers['set-cookie'][0].includes('HttpOnly; Secure; SameSite=Lax'));
  const cb=await request('/account?code=fixture-code',{cookie});assert.equal(cb.status,303);assert.equal(cb.headers.location,'/reset-password');assert.equal(cb.headers['referrer-policy'],'no-referrer');
  const form=await request('/reset-password',{cookie});assert.equal(form.status,200);assert.equal(form.headers['referrer-policy'],'origin');const csrf=/name="csrf" value="([a-f0-9]{64})"/.exec(form.body)[1];
  assert.equal((await request('/reset-password',{method:'POST',cookie,origin:'https://evil.invalid',values:{csrf,password:'fixture-password',confirm:'fixture-password'}})).status,403);
  const updated=await request('/reset-password',{method:'POST',cookie,values:{csrf,password:'fixture-password',confirm:'fixture-password'}});assert.equal(updated.status,200);assert(updated.body.includes('Password updated'));assert.equal(calls.filter(c=>c.method==='PUT').length,1);assert(!(await request('/',{cookie:appCookie})).body.includes('data-owner="fixture-profile"'));
  assert.equal((await request('/reset-password',{cookie})).status,410);assert.equal((await request('/api/cafe-confirmations',{cookie})).status,401);
 }finally{http.createServer=original;if(server)await new Promise(r=>server.close(r));if(oldEmail===undefined)delete process.env.PREVIEW_OWNER_EMAIL;else process.env.PREVIEW_OWNER_EMAIL=oldEmail;if(oldPort===undefined)delete process.env.PORT;else process.env.PORT=oldPort;}
});

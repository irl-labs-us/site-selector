import {test} from 'node:test';import assert from 'node:assert/strict';import http from 'node:http';
test('sign-out confirmation clears only the app session, preserves native fallback and rejects foreign origins',async t=>{
 const original=http.createServer,oldEmail=process.env.PREVIEW_OWNER_EMAIL,oldPort=process.env.PORT;let server;
 process.env.PREVIEW_OWNER_EMAIL='shared@example.invalid';process.env.PORT='0';http.createServer=(...args)=>(server=original(...args));
 t.mock.method(globalThis,'fetch',async(url,o={})=>{if(url.includes('/token?'))return Response.json({access_token:'fixture-token',expires_in:3600,user:{id:'logout-fixture'}});if(url.includes('/preview_profile_invitations'))return Response.json([{email:'owner@example.invalid'}]);throw Error('Unexpected provider request');});
 try{
  await import('../../preview/server.mjs');if(!server.listening)await new Promise(r=>server.once('listening',r));const port=server.address().port;
  const request=(path,{method='GET',cookie='',origin='https://127.0.0.1:'+port,accept='',body=''}={})=>new Promise((resolve,reject)=>{const req=http.request({host:'127.0.0.1',port,path,method,headers:{origin,cookie,accept,'Content-Type':'application/x-www-form-urlencoded'}},res=>{let body='';res.on('data',x=>body+=x);res.on('end',()=>resolve({status:res.statusCode,headers:res.headers,body}));});req.on('error',reject);req.end(body);});
  const login=async()=>{const r=await request('/login',{method:'POST',body:new URLSearchParams({email:'owner@example.invalid',password:'fixture-only-password'}).toString()});assert.equal(r.status,303);return r.headers['set-cookie'][0].split(';')[0];};
  let cookie=await login();assert((await request('/',{cookie})).body.includes('data-owner="logout-fixture"'));
  for(const origin of ['null','https://unrelated.invalid'])assert.equal((await request('/logout',{method:'POST',cookie,origin,accept:'application/json'})).status,403);
  assert((await request('/',{cookie})).body.includes('data-owner="logout-fixture"'));
  const loggedOut=await request('/logout',{method:'POST',cookie,accept:'application/json'});assert.equal(loggedOut.status,204);assert.match(loggedOut.headers['set-cookie'][0],/Max-Age=0/);assert.equal((await request('/api/worksheet',{cookie})).status,401);
  cookie=await login();const native=await request('/logout',{method:'POST',cookie});assert.equal(native.status,303);assert.equal(native.headers.location,'/');assert.equal((await request('/api/worksheet',{cookie})).status,401);
 }finally{http.createServer=original;if(server)await new Promise(r=>server.close(r));if(oldEmail===undefined)delete process.env.PREVIEW_OWNER_EMAIL;else process.env.PREVIEW_OWNER_EMAIL=oldEmail;if(oldPort===undefined)delete process.env.PORT;else process.env.PORT=oldPort;}
});

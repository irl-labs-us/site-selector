import {test} from 'node:test';import assert from 'node:assert/strict';import http from 'node:http';
test('registration HTTP route gates signup on successful invitation admission and preserves origin validation',async t=>{
 const priorEmail=process.env.PREVIEW_OWNER_EMAIL,priorPort=process.env.PORT,original=http.createServer;let server;
 process.env.PREVIEW_OWNER_EMAIL='registrar@example.invalid';process.env.PORT='0';http.createServer=(...args)=>(server=original(...args));
 const calls=[];let admit=true;
 t.mock.method(globalThis,'fetch',async(url,opts)=>{
  calls.push({url:String(url),...opts});
  if(String(url).includes('/auth/v1/token'))return Response.json({access_token:'registrar-fixture-token'});
  if(String(url).includes('/rpc/register_preview_profile'))return admit?Response.json(null):Response.json({code:'42501'},{status:403});
  if(String(url).includes('/auth/v1/signup'))return Response.json({user:{id:'fixture'}});
  throw Error('Unexpected external request');
 });t.mock.method(console,'error',()=>{});
 try{
  await import('../../preview/server.mjs');if(!server.listening)await new Promise(resolve=>server.once('listening',resolve));
  const port=server.address().port;
  const post=(origin='https://127.0.0.1:'+port)=>new Promise((resolve,reject)=>{const req=http.request({host:'127.0.0.1',port,path:'/register',method:'POST',headers:{origin,'Content-Type':'application/x-www-form-urlencoded'}},res=>{let body='';res.on('data',x=>body+=x);res.on('end',()=>resolve({status:res.statusCode,body}));});req.on('error',reject);req.end(new URLSearchParams({email:'newprofile@example.invalid',password:'fixture-password',invite:'fixture-invite'}).toString());});
  const good=await post();assert.equal(good.status,200);assert(good.body.includes('Check your email'));assert.equal(calls.length,3);assert(calls[1].url.endsWith('/rpc/register_preview_profile'));assert(!calls[1].headers.Prefer);
  calls.length=0;admit=false;const failed=await post();assert.equal(failed.status,503);assert(!calls.some(c=>c.url.includes('/auth/v1/signup')));
  calls.length=0;const cross=await post('https://elsewhere.invalid');assert.equal(cross.status,403);assert.equal(calls.length,0);
 }finally{
  http.createServer=original;if(server)await new Promise(resolve=>server.close(resolve));
  if(priorEmail===undefined)delete process.env.PREVIEW_OWNER_EMAIL;else process.env.PREVIEW_OWNER_EMAIL=priorEmail;
  if(priorPort===undefined)delete process.env.PORT;else process.env.PORT=priorPort;
 }
});

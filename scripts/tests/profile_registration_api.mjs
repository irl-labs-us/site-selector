import {test} from 'node:test';
import assert from 'node:assert/strict';
import {admitProfile} from '../../preview/profile-registration.mjs';
test('registration uses a no-row-return registrar RPC with existing token, not a table upsert',async t=>{
 let call;t.mock.method(globalThis,'fetch',async(url,options)=>{call={url,...options};return new Response('null',{status:200});});
 assert(await admitProfile({endpoint:'https://example.invalid',apiKey:'public',token:'fixture-token',email:'fixture@example.invalid'}));
 assert.equal(call.url,'https://example.invalid/rest/v1/rpc/register_preview_profile');assert.equal(call.headers.Authorization,'Bearer fixture-token');assert.deepEqual(JSON.parse(call.body),{profile_email:'fixture@example.invalid'});assert(!call.headers.Prefer);assert(call.signal);
});
test('admission errors fail closed and log only status and an allowlisted error code',async t=>{
 const logs=[];t.mock.method(console,'error',(...args)=>logs.push(args));t.mock.method(globalThis,'fetch',async()=>Response.json({code:'42501',message:'private fixture@example.invalid fixture-token'},{status:403}));
 assert.equal(await admitProfile({endpoint:'https://example.invalid',apiKey:'public',token:'fixture-token',email:'fixture@example.invalid'}),false);
 assert.deepEqual(logs,[['Preview registration invitation failed',{status:403,code:'42501'}]]);
});

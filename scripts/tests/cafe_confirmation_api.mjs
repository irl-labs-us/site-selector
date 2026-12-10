import {test} from 'node:test';
import assert from 'node:assert/strict';
import {confirmationCandidates,confirmationRequest} from '../../preview/cafe-confirmations.mjs';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
const data=runInNewContext(readFileSync('prototype/cafe-blocks.js','utf8')+';cafeBlocks'),candidates=confirmationCandidates(data),pair=[...candidates.values()][0];
function send(method,payload,extra={}){return new Promise((resolve,reject)=>confirmationRequest({req:{method},res:{},body:async()=>JSON.stringify(payload),reply:(_,status,text)=>resolve({status,text}),candidates,token:'fixture-token',personal:true,endpoint:'https://example.invalid',apiKey:'public-fixture',...extra}).catch(reject));}
test('confirmation API gates guests, validates exact source pair and never accepts a forged owner or time',async t=>{
 let calls=0;t.mock.method(globalThis,'fetch',async()=>{calls++;return new Response(null,{status:204});});
 for(const extra of [{personal:false},{token:null}])assert.equal((await send('PUT',pair,extra)).status,403);
 for(const payload of [{...pair,cafe_key:'invented'},{...pair,owner_id:'other'},{...pair,confirmed_at:'fake'}])assert.equal((await send('PUT',payload)).status,400);
 assert.equal(calls,0);
});
test('saved confirmation sends only source pair with owner token; undo is row-policy constrained',async t=>{
 const calls=[];t.mock.method(globalThis,'fetch',async(url,opts)=>{calls.push({url,...opts});return opts.method==='DELETE'?Response.json([pair]):new Response(null,{status:204});});
 assert.equal((await send('PUT',pair)).status,204);assert.deepEqual(JSON.parse(calls[0].body),pair);assert.equal(calls[0].headers.Authorization,'Bearer fixture-token');assert.equal(calls[0].method,'POST');
 assert.equal((await send('DELETE',pair)).status,204);assert.equal(calls[1].method,'DELETE');assert.equal(new URL(calls[1].url).searchParams.get('cafe_key'),'eq.'+pair.cafe_key);
});
test('shared read paginates, deduplicates dates, omits account ids; source outage fails visibly',async t=>{
 let n=0;const old={...pair,confirmed_at:'2026-12-01T00:00:00Z'},newer={...pair,confirmed_at:'2026-12-02T00:00:00Z'};
 t.mock.method(globalThis,'fetch',async(url)=>{const u=new URL(url);assert.equal(u.searchParams.get('select'),'block_id,cafe_key,confirmed_at');n++;return Response.json(n===1?Array(500).fill(old):[newer]);});
 const result=await send('GET');assert.equal(result.status,200);assert.equal(n,2);assert.deepEqual(JSON.parse(result.text),[newer]);
 t.mock.method(globalThis,'fetch',async()=>new Response(null,{status:503}));assert.equal((await send('GET')).status,503);
});

test('undo with no observation from this owner does not claim it removed another user’s confirmation',async t=>{
 t.mock.method(globalThis,'fetch',async()=>Response.json([]));assert.equal((await send('DELETE',pair)).status,409);
});

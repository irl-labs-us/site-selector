import assert from 'node:assert/strict';
import { test } from 'node:test';
import { worksheetRequest } from '../../preview/worksheet.mjs';

test('profile accepts reusable shop figures, rejects candidate and projection data, and clears the owner copy', async t => {
  const requests=[];
  const statuses=[];
  t.mock.method(globalThis, 'fetch', async (url,options) => {
    requests.push({url,...options});
    return new Response(null,{status:204});
  });
  const send=(method,payload)=>worksheetRequest({
    req:{method},res:{},body:async()=>JSON.stringify(payload),reply:(_,status)=>statuses.push(status),
    ids:new Set(['shop','candidate']),token:'test',owner:'mock-owner',endpoint:'https://example.invalid',apiKey:'test'
  });
  await send('PUT',{scenario:{origin:'shop',transactions:1000,ticket:5}});
  assert.equal(statuses.at(-1),204);
  assert.deepEqual(JSON.parse(requests.at(-1).body),{scenario:{origin:'shop',transactions:1000,ticket:5}});
  for(const input of [{scenario:{candidate:'candidate'}},{scenario:{origin:'shop',profit:1}},{projection:{orders:1000}},{rent:1000}]){
    await send('PUT',input);
    assert.equal(statuses.at(-1),400);
  }
  assert.equal(requests.length,1);
  await send('DELETE');
  assert.equal(statuses.at(-1),204);
  assert.match(requests.at(-1).url,/owner_id=eq.mock-owner$/);
  assert.equal(requests.at(-1).method,'PATCH');
  assert.deepEqual(JSON.parse(requests.at(-1).body),{rent:null,extras:null,other:null,days:null,margin:null,scenario:null});
});

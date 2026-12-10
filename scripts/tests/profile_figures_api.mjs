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
  assert.equal(requests.length,2); // Read/merge protects the other profile editor's data.
  await send('DELETE');
  assert.equal(statuses.at(-1),204);
  assert.match(requests.at(-1).url,/owner_id=eq.mock-owner$/);
  assert.equal(requests.at(-1).method,'PATCH');
  assert.deepEqual(JSON.parse(requests.at(-1).body),{rent:null,extras:null,other:null,days:null,margin:null,scenario:null});
});

test('setup and legacy saves preserve each other, enforce the schema and bound UTF-8 JSONB bytes', async t => {
  const {default:model}=await import('../../prototype/cafe-setup-model.js');
  let stored={origin:'shop',labor:12000};
  const statuses=[];
  t.mock.method(globalThis,'fetch',async(url,options)=>{
    if(!options.method)return Response.json([{scenario:stored}]);
    stored=JSON.parse(options.body).scenario;
    return new Response(null,{status:204});
  });
  const send=payload=>worksheetRequest({
    req:{method:'PUT'},res:{},body:async()=>JSON.stringify(payload),reply:(_,status)=>statuses.push(status),
    ids:new Set(['shop']),token:'test',owner:'mock-owner',endpoint:'https://example.invalid',apiKey:'test'
  });
  const setup=model.blank();setup.address='A current café';setup.otherGoal='A quiet workspace';
  await send({scenario:{setup}});
  assert.equal(statuses.at(-1),204);
  assert.equal(stored.labor,12000);
  assert.deepEqual(stored.setup,setup);
  setup.location={pin:[-73.99,40.68],confirmed:true};await send({scenario:{setup}});assert.equal(statuses.at(-1),204);assert.deepEqual(stored.setup.location,setup.location);assert.equal(stored.labor,12000);

  await send({scenario:{origin:'shop',labor:14000}});
  assert.equal(statuses.at(-1),204);
  assert.deepEqual(stored.setup,setup);
  assert.equal(stored.labor,14000);
  const previous=structuredClone(stored);
  for(const bad of [{...setup,extra:'rejected'},{...setup,origin:'unknown'},{...setup,money:{...setup.money,sales:-1}},
    {...setup,order:['profit','profit']},{...setup,futureMode:'invented'}]){
    await send({scenario:{setup:bad}});
    assert.equal(statuses.at(-1),400);
    assert.deepEqual(stored,previous);
  }
  const large={...setup,address:'界'.repeat(160),otherGoal:'界'.repeat(240),origin:'shop',
    money:Object.fromEntries(model.moneyKeys.map(k=>[k,1000000000]))};
  assert(model.jsonBytes({...stored,setup:large})>2048);
  await send({scenario:{setup:large}});
  assert.equal(statuses.at(-1),413);
  assert.deepEqual(stored,previous);
});

test('overlapping setup and calculator writes retain both sections for the same owner',async t=>{
  const {default:model}=await import('../../prototype/cafe-setup-model.js');
  let stored=null;
  t.mock.method(globalThis,'fetch',async(url,options)=>{
    if(!options.method){
      const snapshot=structuredClone(stored);
      await new Promise(resolve=>setTimeout(resolve,10));
      return Response.json(snapshot?[{scenario:snapshot}]:[]);
    }
    stored=JSON.parse(options.body).scenario;
    return new Response(null,{status:204});
  });
  const statuses=[];
  const send=scenario=>worksheetRequest({req:{method:'PUT'},res:{},body:async()=>JSON.stringify({scenario}),
    reply:(_,status)=>statuses.push(status),ids:new Set(['shop']),token:'test',owner:'same-owner',
    endpoint:'https://example.invalid',apiKey:'test'});
  await Promise.all([send({setup:model.blank()}),send({origin:'shop',labor:12000})]);
  assert.deepEqual(statuses,[204,204]);
  assert.deepEqual(stored.setup,model.blank());
  assert.equal(stored.labor,12000);
});

test('known historical candidate and projection fields do not block refreshed profiles',async t=>{
  const {default:model}=await import('../../prototype/cafe-setup-model.js');
  let stored={origin:'shop',candidate:'candidate',day:'weekday',ticket:5,transactions:1000,newLabor:12000,profit:3000};
  let status;
  t.mock.method(globalThis,'fetch',async(url,options)=>{
    if(!options.method)return Response.json([{scenario:stored}]);
    stored=JSON.parse(options.body).scenario;
    return new Response(null,{status:204});
  });
  const send=scenario=>worksheetRequest({req:{method:'PUT'},res:{},body:async()=>JSON.stringify({scenario}),
    reply:(_,code)=>{status=code;},ids:new Set(['shop','candidate']),token:'test',owner:'legacy-owner',
    endpoint:'https://example.invalid',apiKey:'test'});
  await send({setup:model.blank()});
  assert.equal(status,204);
  assert.equal(stored.origin,'shop');
  assert.equal(stored.transactions,1000);
  assert.equal(stored.candidate,undefined);
  assert.equal(stored.newLabor,undefined);
  stored={origin:'shop',candidate:'candidate',day:'weekday',ticket:5,transactions:1000};
  await send({origin:'shop',ticket:6});
  assert.equal(status,204);
  assert.deepEqual(stored,{origin:'shop',ticket:6});
  stored={origin:'shop',unknown:'not a recognized historical field'};
  await send({setup:model.blank()});
  assert.equal(status,409);
  assert.equal(stored.unknown,'not a recognized historical field');
});

test('the explicitly disclosed profile deletion clears setup and calculator data together',async t=>{
  const {default:model}=await import('../../prototype/cafe-setup-model.js');
  let stored={scenario:{origin:'shop',setup:model.blank()},rent:4000};
  let status;
  t.mock.method(globalThis,'fetch',async(url,options)=>{
    assert.equal(options.method,'PATCH');
    stored=JSON.parse(options.body);
    return new Response(null,{status:204});
  });
  await worksheetRequest({req:{method:'DELETE'},res:{},body:async()=>'',reply:(_,code)=>{status=code;},
    ids:new Set(['shop']),token:'test',owner:'same-owner',endpoint:'https://example.invalid',apiKey:'test'});
  assert.equal(status,204);
  assert.equal(stored.scenario,null);
  assert.equal(stored.rent,null);
  for(const text of Object.values(model.profileRemoval)){
    assert.match(text,/café setup/);
    assert.match(text,/calculator figures/);
  }
});

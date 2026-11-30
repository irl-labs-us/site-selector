import assert from 'node:assert/strict';
import {mkdtemp,mkdir,readFile,writeFile,readdir,symlink,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {openResearchStore,researchRequest} from '../../preview/listing-research.mjs';
const root=await mkdtemp(join(tmpdir(),'listing-research-test-'));
try{
  const assets=join(root,'public');await mkdir(assets);
  await assert.rejects(openResearchStore(null,assets));
  await assert.rejects(openResearchStore(join(assets,'bad'),assets));
  await symlink(assets,join(root,'link'));
  await assert.rejects(openResearchStore(join(root,'link'),assets));
  const store=await openResearchStore(join(root,'private'),assets);
  const query={geometry:{type:'bounds',west:-73.99,east:-73.97,south:40.67,north:40.69},filters:{maxRent:5000}};
  const pair=await Promise.all([store.submit('owner-a',query),store.submit('owner-a',query)]);
  assert.equal(pair[0].request.id,pair[1].request.id);assert(pair.some(row=>row.duplicate));
  assert.equal((await store.list('owner-a')).length,1);assert.equal((await store.list('owner-b')).length,0);
  assert(!('owner' in pair[0].request));
  query.filters.maxRent=1;
  assert.equal((await store.list('owner-a'))[0].query.filters.maxRent,5000,'Saved criteria must be immutable');
  const original=pair[0].request.id;
  await assert.rejects(store.operate({id:original,status:'completed'}));
  const evidence={checkedOn:new Date().toISOString().slice(0,10),streets:'Synthetic street only',sources:'Synthetic source failure',outcome:'No admitted offers; incomplete coverage'};
  await Promise.all([store.operate({id:original,status:'partial',evidence}),store.submit('owner-a',query)]);
  assert.equal((await store.list('owner-a')).length,2);
  assert.equal((await store.list('owner-a')).find(row=>row.id===original).status,'partial');
  assert.equal((await store.operatorList()).length,2);
  await assert.rejects(store.operate({id:original,status:'completed',evidence:{...evidence,checkedOn:'2026-02-30'}}));
  async function api(session,method,input,directory=join(root,'api')){
    let result;await researchRequest({req:{method},res:{},session,directory,body:async()=>JSON.stringify(input),reply:(_,status,text)=>{result={status,text};}});return result;
  }
  assert.equal((await api({personal:false,owner:'shared'},'POST',query)).status,403);
  assert.equal((await api({personal:true,owner:'a'},'POST',{bad:true})).status,400);
  assert.equal((await api({personal:true,owner:'a'},'POST',{...query,owner:'b',status:'completed'})).status,201);
  const saved=JSON.parse((await api({personal:true,owner:'a'},'GET')).text);
  assert.equal(saved[0].status,'queued');assert.equal(JSON.parse((await api({personal:true,owner:'b'},'GET')).text).length,0);
  assert.equal((await api({personal:true,owner:'a'},'POST',query,'')).status,503);
  assert.equal((await api({personal:true,owner:'a'},'DELETE')).status,405);
  // Expired records are hidden and the operator purge physically removes their files.
  const dir=join(root,'private'),file=(await readdir(dir)).find(name=>name.endsWith('.json'));
  const rows=JSON.parse(await readFile(join(dir,file),'utf8'));rows.forEach(row=>row.createdAt='2000-01-01T00:00:00Z');
  await writeFile(join(dir,file),JSON.stringify(rows));await store.prune();
  assert.equal((await store.list('owner-a')).length,0);
  console.log('Queue ownership, guest rejection, deduplication, concurrency, operator evidence, unavailable storage and retention passed.');
}finally{await rm(root,{recursive:true,force:true});}

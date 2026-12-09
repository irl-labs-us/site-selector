// Run with node scripts/tests/cafe_blocks.cjs. Checks the SS-BK-17 café-model ranking used by Blocks.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const context = vm.createContext({assert});
for (const name of ['component-definitions','discovery-data','land-eligibility','commercial-sites','census-data','composite-model','cafe-blocks','cafe-block-links','cafe-model','discovery-model']) {
  const file = path.join(__dirname,'../../prototype',name+'.js');
  vm.runInContext(fs.readFileSync(file,'utf8'),context,{filename:file});
}
vm.runInContext(`var radiusSearch={cafeWeights:cafeModel.defaults(),day:'weekday'};`,context);

vm.runInContext(`{
  const R=cafeBlocks.rows,F=cafeModel.field,n=R.length;
  assert.equal(n,9463);assert.equal(cafeModel.count,n);
  // At 1x the order is exactly the exported rank, and bands match the export.
  const base=cafeModel.order(cafeModel.defaults());
  R.forEach((r,i)=>{assert.equal(base.rank[i],r[F.rank]);assert.equal(cafeModel.band(base.rank[i]),r[F.band]);});
  assert.equal(R.filter(r=>r[F.band]===1).length,946);assert.equal(R.filter(r=>r[F.band]===2).length,947);
  // A nudge adds (w-1) x the group's regression contribution to the model's logit.
  const w={...cafeModel.defaults(),foot_traffic:2,retail:0};
  const g=cafeModel.groups,ft=g.indexOf('foot_traffic'),rt=g.indexOf('retail');
  const value=R.map(r=>Math.log(r[F.score]/(1-r[F.score]))+r[F.group_contributions][ft]-r[F.group_contributions][rt]);
  const expect=R.map((_,i)=>i).sort((a,b)=>value[b]-value[a]||R[a][F.rank]-R[b][F.rank]);
  const got=cafeModel.order(w);
  expect.forEach((i,k)=>assert.equal(got.rank[i],k+1));
  assert(cafeModel.adjusted(w)&&!cafeModel.adjusted(cafeModel.defaults()));
  assert.match(cafeModel.adjustedSummary(w),/Foot traffic counts for more.*Nearby retail is ignored.*yours, not the model/);
  // Invalid slider values fall back to 1x.
  assert.deepEqual(cafeModel.cleanWeights({foot_traffic:7,income:'x',retail:.5}),{...cafeModel.defaults(),retail:.5});
}`,context);
console.log('PASS model order at 1x, bands, nudge arithmetic, tie-breaking by exported rank and slider validation.');

vm.runInContext(`{
  const all=cafeModel.search({});
  assert.equal(all.count,9463);
  assert.deepEqual(all.blocks.slice(0,3).map(b=>b.cafe.rank),[1,2,3]);
  const count=s=>cafeModel.search({status:s}).count;
  assert.equal(count('none'),5031+2671);assert.equal(count('unclear'),1239);assert.equal(count('listed'),377+145);
  assert.equal(count('none')+count('unclear')+count('listed'),9463);
  // Area search: every block lies within the radius and keeps the Brooklyn-wide rank.
  const slope=[-73.9772,40.6712];
  const near=cafeModel.search({center:slope,miles:.5});
  assert(near.count>20&&near.count<all.count&&near.covered);
  assert(near.blocks.every(b=>b.distanceMiles<=.5));
  for(let i=1;i<near.blocks.length;i++)assert(near.blocks[i-1].cafe.rank<near.blocks[i].cafe.rank);
  // Inside Prospect Park nothing is ranked; the empty state can say so.
  const park=cafeModel.search({center:[-73.9690,40.6602],miles:.1});
  assert.equal(park.count,0);assert.equal(park.covered,false);
  // Day switches the traffic value used by the traffic filter, not the rank.
  const id=all.blocks[0].id,wk=cafeModel.block(id,cafeModel.defaults(),'weekday'),we=cafeModel.block(id,cafeModel.defaults(),'weekend');
  assert.equal(wk.cafe.rank,we.cafe.rank);
  assert.equal(wk.values.traffic,wk.cafe.inputs[cafeModel.input.weekdayTrafficContext]);
  assert.equal(we.values.traffic,we.cafe.inputs[cafeModel.input.weekendTrafficContext]);
  // Every labelled café block names a café; unlabelled listed and unclear blocks name theirs.
  for(const s of ['listed','unclear'])assert(cafeModel.search({status:s}).blocks.every(b=>b.cafe.status==='cafe'||b.cafe.cafes.length>0));
}`,context);
console.log('PASS status chips, area membership, empty coverage, day-specific traffic and café names.');

vm.runInContext(`{
  const links=cafeBlockLinks.links,ids=Object.keys(links);
  assert.equal(ids.length,cafeBlockLinks.meta.counts.cross+cafeBlockLinks.meta.counts.nearest);
  assert.equal(ids.length+cafeBlockLinks.meta.counts.none,9463);
  for(const id of ids){
    const [mit,metres,rule]=links[id];
    assert(eligibleBlockIds.has(mit),mit);assert(['cross','nearest'].includes(rule));
    assert(rule==='cross'?metres<=400:metres<=250);
  }
  // Café IDs resolve through the shared block lookup, with the linked stretch's block group.
  const id=ids[0],b=lookupBrooklynBlock(id,{});
  assert.equal(b.id,id);assert(b.cafe);assert.equal(b.geoid,lookupBrooklynBlock(links[id][0],{}).signals.geoid);
  const unlinked=cafeBlocks.rows.map(r=>r[0]).find(x=>!links[x]);
  assert.equal(lookupBrooklynBlock(unlinked,{}).cafe.link,null);
  assert.equal(lookupBrooklynBlock('not-a-block',{}),null);
}`,context);
console.log('PASS MIT links resolve, follow the recorded rules, and café IDs resolve through the block lookup.');

vm.runInContext(`{
  const custom={compositeProfileVersion:3,weights:{traffic:80,wealth:10,retail:10}};
  const plain={compositeProfileVersion:3,weights:{...defaultCompositeWeights}};
  assert.equal(restoredCompositeSettings(custom).cafeResetNotice,true);
  assert.deepEqual(restoredCompositeSettings(custom).cafeWeights,cafeModel.defaults());
  assert.equal(restoredCompositeSettings(plain).cafeResetNotice,false);
  assert.equal(restoredCompositeSettings({}).cafeResetNotice,false);
  const current={compositeProfileVersion,cafeWeights:{...cafeModel.defaults(),income:1.5},weights:{traffic:80,wealth:10,retail:10}};
  assert.equal(restoredCompositeSettings(current).cafeResetNotice,false);
  assert.equal(restoredCompositeSettings(current).cafeWeights.income,1.5);
}`,context);
console.log('PASS saved 60/20/20 customisations reset once with a notice; café-model settings restore.');

vm.runInContext(`{
  // Older views hand Blocks an MIT stretch ID: it maps to the highest-ranked café block linked to it.
  const links=cafeBlockLinks.links,byMit=new Map();
  for(const [id,[mit]] of Object.entries(links)){const r=cafeModel.block(id).cafe.modelRank;if(!byMit.has(mit)||r<byMit.get(mit)[1])byMit.set(mit,[id,r]);}
  for(const [mit,[id]] of [...byMit].slice(0,200))assert.equal(cafeModel.fromMit(mit),id);
  const cafeId=Object.keys(links)[0];assert.equal(cafeModel.fromMit(cafeId),cafeId);
  // A save from before profile versions with custom weights also gets the notice.
  assert.equal(restoredCompositeSettings({weights:{traffic:80,wealth:10,retail:10}}).cafeResetNotice,true);
}`,context);
console.log('PASS MIT stretch IDs map to café blocks; unversioned custom saves get the notice.');

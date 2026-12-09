// Run with node scripts/tests/radius_discovery.cjs. The browser scripts share a classic-script context.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const context = vm.createContext({assert});
for (const name of ['component-definitions','discovery-data','land-eligibility','commercial-sites','census-data','composite-model','cafe-blocks','cafe-block-links','cafe-model','brooklyn-places','radius-streets','radius-location','radius-model','radius-discovery']) {
  const file = path.join(__dirname,'../../prototype',name+'.js');
  vm.runInContext(fs.readFileSync(file,'utf8'),context,{filename:file});
}
vm.runInContext(`
  assert(brooklynPlaces.places.every(p=>Number.isFinite(p.confidence) && p.confidence>0.70));
  assert.equal(new Set(brooklynPlaces.places.map(p=>p.id)).size,brooklynPlaces.places.length);
  const center = brooklynLocationSearch.resolve('Bedford Ave & N 7th St')[0].pin;
  const rank = (w,miles=0.5,dir='fewer')=>rankRadiusBlocks(center,miles,'weekday',w,dir);
  const traffic = rank({traffic:1}), housing = rank({wealth:1});
  assert.notEqual(traffic.blocks[0].id,housing.blocks[0].id);
  assert.deepEqual(traffic.stats,housing.stats);
  assert(traffic.blocks.every(b=>b.distanceMiles<=0.5));
  const larger = new Set(rank({traffic:1},1).blocks.map(b=>b.id));
  assert(larger.size>traffic.count && traffic.blocks.every(b=>larger.has(b.id)));
  assert(rank({}).blocks.every(b=>b.score===null));
  const sparse = rankRadiusBlocks(traffic.blocks[0].pin,0.00001,'weekday',{traffic:1});
  assert(sparse.count>0 && sparse.count<5);
  assert.equal(sparse.blocks[0].score,computeComposite('weekday',{traffic:1},'fewer').byId.get(sparse.blocks[0].geoid).score);
  const fewer = rank({cafes:1}), more = rank({cafes:1},0.5,'more');
  assert.deepEqual(fewer.blocks.map(b=>b.score),more.blocks.map(b=>b.score));
  assert(fewer.blocks.every(b=>b.score===null));
  assert.equal(fewer.stats.cafes.median,more.stats.cafes.median);
  assert.equal(rankRadiusBlocks([0,0],0.5,'weekday',{jobs:1}).count,0);
  assert(brooklynLocationSearch.resolve('5205 Fifth Avenue').length);
  assert(brooklynLocationSearch.resolve('Park Slope').length);
  assert.equal(brooklynLocationSearch.resolve('unmapped test street').length,0);
`,context);
console.log('PASS Brooklyn location lookup, radius membership, ranking, local baselines and places confidence.');

vm.runInContext(`
 const grouped=rankRadiusBlocks([-73.95,40.65],10);
 assert(grouped.recommendations.length<grouped.blocks.length);
 assert.equal(new Set(grouped.recommendations.map(b=>b.geoid)).size,grouped.recommendations.length);
 for(const rec of grouped.recommendations)assert.equal(rec.id,grouped.blocks.find(b=>b.geoid===rec.geoid).id);
 assert.equal(rankRadiusBlocks(null,.5).recommendations.length,0);
`,context);

vm.runInContext(`
 const commerciallyScreened=rankRadiusBlocks([-73.95,40.65],10,'weekday',defaultCompositeWeights,'more',{requireCommercial:true});
 assert.equal(commerciallyScreened.blocks.length,grouped.blocks.length);
 assert.equal(commerciallyScreened.recommendations.length,1971);
 assert(commerciallyScreened.blocks.some(b=>b.commercial[0]===0));
 assert(grouped.blocks.some(b=>b.commercial[0]===0));
 for(const r of commerciallyScreened.recommendations)assert.equal(r.score,grouped.blocks.find(b=>b.id===r.id).score);
`,context);

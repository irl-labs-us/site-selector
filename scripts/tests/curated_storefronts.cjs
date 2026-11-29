const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const file = process.argv[2] || path.join(__dirname, '../../prototype/curated-storefronts.js');
const api = vm.runInNewContext(fs.readFileSync(file, 'utf8') + '\ncuratedStorefronts', { URL });
const sample = {
  id: 'fixture', address: 'Fictional frontage', unit: 'A', areaId: '360470129014',
  pin: [-73.97,40.68], precision: 'address', sourceUrl: 'https://example.test/observation',
  evidenceType: 'advertised', observedOn: '2026-11-28', checkedOn: '2026-11-29',
  status: 'active', permission: { status: 'granted', scope: 'shared-pilot', reference: 'test-only' }
};
const at = (changes, date = '2026-12-12T18:00:00Z') => api.active([{...sample, ...changes}], new Date(date));
assert.equal(at({})[0].recheckOn, '2026-12-13');
assert.equal(at({}, '2026-12-13T04:59:59Z').length, 1);
assert.equal(at({}, '2026-12-13T05:00:00Z').length, 0);
for (const change of [
  {permission: null}, {permission: {...sample.permission,status:'revoked'}}, {status:'withdrawn'},
  {unit:''}, {precision:'unknown'}, {sourceUrl:'javascript:alert(1)'}, {checkedOn:'2026-11-31'},
  {checkedOn:'2026-12-14'}, {evidenceType:'sign'}
]) assert.equal(at(change).length, 0);
assert.equal(at({evidenceType:'sign',observedOn:'2026-11-29'}).length, 1);
assert.equal(api.active([sample, {...sample,status:'withdrawn'}], new Date('2026-11-30')).length, 0);
assert.equal(api.active([sample, {...sample,id:'second',unit:'B'}], new Date('2026-11-30')).length, 2);
console.log('Permission, identity, source and 14-day New York boundaries passed.');

import assert from 'node:assert/strict';
import {projectResearch} from '../../preview/local-research.mjs';
const record={id:'synthetic-a',address:'Synthetic frontage',unit:'A',neighborhood:'Synthetic',displayPermission:'not-established',checkedOn:'2026-11-29',
  sources:[{label:'Source','url':'https://example.test/source'}],facts:[{label:'Advertised rent',value:'Unknown',scope:'Synthetic'}],
  permission:{reference:'private-grant-must-not-leak'},privateNotes:'must-not-leak',confirmedOn:'2026-11-29',
  location:{status:'matched',precision:'parcel',pin:[-73.98,40.68],matchedAddress:'Synthetic frontage',sourceUrl:'https://example.test/parcel',vintage:'Synthetic',privateNotes:'must-not-leak'}};
const at=date=>new Date(date+'T18:00:00Z');
const project=(rows=[record],date='2026-11-29')=>projectResearch({schema_version:1,records:rows},at(date));
let row=project()[0];assert.equal(row.confirmedOn,null);assert.equal(row.location.precision,'parcel');
assert.equal(row.needsRecheck,false);assert.equal(project([record],'2026-12-13')[0].needsRecheck,true);
assert(!JSON.stringify(row).includes('must-not-leak'));assert.equal(row.monthly,undefined);assert.equal(row.sf,undefined);
assert.equal(project([{...record,location:{...record.location,pin:[0,0]}}])[0].location.pin,null);
assert.equal(project([{...record,location:{...record.location,precision:'entrance'}}])[0].location.pin,null);
assert.equal(project([{...record,location:{status:'unmapped'}}])[0].location.pin,null);
assert.equal(project([{...record,sources:[{label:'Bad','url':'javascript:alert(1)'}]}])[0].sources.length,0);
assert.throws(()=>project([record,{...record}]));
assert.equal(project([record,{...record,id:'synthetic-b',unit:'B'}]).length,2);
assert.equal(project([{...record,status:'withdrawn'}]).length,0);
assert.equal(project([{...record,permission:{status:'revoked'}}]).length,0);
assert.throws(()=>project([{...record,checkedOn:'2026-11-31'}]));
assert.throws(()=>project([{...record,checkedOn:'2026-12-01'}]));
assert.throws(()=>project([{...record,displayPermission:'granted'}]));
console.log('PASS research allowlist, no private grants/financial inputs, dates, safe links, distinct suites and approximate/unmapped locations.');

const {test}=require('node:test');
const assert=require('node:assert/strict');
const M=require('../../prototype/cafe-setup-model.js');

test('baseline separates owner pay and future target; blank is not zero',()=>{
  const x=M.blank();
  x.money={sales:40000,variable:10000,staffing:12000,ownerPay:2000,other:4000,rent:4000,extras:500,target:5000};
  assert(M.baseline(x).missing.includes('ownerPayIncluded'));
  x.ownerInStaffing=false;
  assert.equal(M.baseline(x).profit,7500);
  x.money.target=9000;
  assert.equal(M.baseline(x).profit,7500);
  x.ownerInStaffing=true;x.money.staffing=14000;
  assert.equal(M.baseline(x).profit,7500);
  x.money.extras=null;
  assert.equal(M.baseline(x).profit,null);
  x.money.extras=0;
  assert.equal(M.baseline(x).profit,8000);
  x.money.sales=0;
  assert.equal(M.baseline(x).profit,-32000);
});

test('future hours distinguish unknown, closed, incomplete, and actual overlap without changing money',()=>{
  const x=M.blank(),money=structuredClone(x.money);
  x.hours[0]=[true,420,960];
  x.hours[5]=[true,510,1020];
  x.hours[6]=[false,null,null];
  let coverage=M.coverage(x);
  assert.deepEqual(coverage.full,[0]);
  assert.deepEqual(coverage.partial,[5]);
  assert.deepEqual(coverage.unentered,[1,2,3,4]);
  x.futureMode='different';x.futureHours[0]=[true,600,1080];
  assert.deepEqual(M.coverage(x).outside,[0]);
  x.futureMode='unknown';
  assert.equal(M.coverage(x).status,'unknown');
  x.futureMode='same';
  assert.deepEqual(M.coverage(x).full,[0]);
  x.futureMode='different';
  assert.deepEqual(x.futureHours[0],[true,600,1080]);
  assert.deepEqual(x.money,money);
  x.futureHours[0]=[true,600,500];
  assert.deepEqual(M.coverage(x).unentered,[0,1,2,3,4,5,6]);
  assert(M.validDraft(x)); // Retain unfinished edits through reload.
  assert(!M.valid(x)); // Do not save an invalid interval to a profile.
  assert.deepEqual(M.intervalErrors(x),['New location · Monday']);
  x.futureHours[0]=[true,600,1080];x.hours[0]=[true,1020,540];
  assert(!M.valid(x)); // A valid future tab cannot hide invalid current hours.
});

test('steps are conditional and schema rejects poisoned, duplicate, non-finite or ambiguous data',()=>{
  const x=M.blank();
  assert(M.valid(x));
  assert(!M.steps(x).includes('customers'));
  x.goals=['customers','space'];
  assert(M.steps(x).includes('customers'));
  assert(M.steps(x).includes('space'));
  assert(!M.steps(x).includes('rank'));
  for(const bad of [{...x,goals:['risk','risk']},{...x,order:['risk']},{...x,money:{...x.money,sales:Infinity}},
    {...x,money:{...x.money,sales:1.001}},{...x,hours:[[true,0,1800]]},{...x,unknown:1},
    {...x,ownerInStaffing:'false'},{...x,customers:['invented']}])assert.equal(M.valid(bad),false);
  x.money.sales=0;x.money.variable=1;
  assert(M.valid(x)); // A real loss is possible; do not clamp it.
});

test('legacy mapping never invents a cost split or owner compensation',()=>{
  const x=M.fromLegacy({origin:'shop',transactions:2000,ticket:8,labor:9000,rent:4000,costs:5000});
  assert.equal(x.money.sales,16000);
  assert.equal(x.money.staffing,9000);
  assert.equal(x.money.rent,4000);
  assert.equal(x.money.variable,null);
  assert.equal(x.money.other,null);
  assert.equal(x.money.ownerPay,null);
  assert.equal(x.ownerInStaffing,null);
  assert.equal(M.baseline(x).profit,null);
});

test('profile size uses UTF-8 and JSONB separators',()=>{
  assert.equal(M.jsonBytes({a:[1,2],b:'😀'}),new TextEncoder().encode('{"a": [1, 2], "b": "😀"}').length);
});

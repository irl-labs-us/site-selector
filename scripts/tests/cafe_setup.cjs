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

test('copy uses complete visible hours without mutating other schedules or erasing targets on failure',()=>{
  const hours=M.blank().hours;
  hours[0]=[true,null,null];hours[1]=[true,480,1020];
  const before=structuredClone(hours);
  for(const [opening,closing] of [['',''],['07:00',''],['7:00','16:00'],['24:00','16:00'],['17:00','16:00'],['07:00','07:00']]){
    assert.equal(M.copyHours(hours,0,[1],opening,closing),null);
    assert.deepEqual(hours,before);
  }
  assert.equal(M.copyHours(hours,0,[],'07:00','16:00'),null);
  const copied=M.copyHours(hours,0,[1,2],'07:00','16:00');
  assert.deepEqual(copied.slice(0,3),Array.from({length:3},()=>[true,420,960]));
  assert.deepEqual(copied.slice(3),hours.slice(3));
  copied[1][1]=600;assert.equal(copied[0][1],420);
  assert.deepEqual(hours,before);
});

test('real copy controller reads live inputs, rejects incomplete source and scopes destination choices',()=>{
  const vm=require('node:vm'),fs=require('node:fs');
  const listeners={},nodes=new Map(),storage=new Map();
  const get=selector=>{
    if(!nodes.has(selector))nodes.set(selector,{value:'',textContent:'',innerHTML:'',focus(){},querySelectorAll(){return [];}});
    return nodes.get(selector);
  };
  const shell={hidden:false,innerHTML:'',querySelector:get,addEventListener(type,fn){(listeners[type]??=[]).push(fn);}};
  const document={documentElement:{dataset:{}},body:{children:[shell],style:{}},
    getElementById:id=>id==='cafe-setup'?shell:null,querySelector:()=>null,addEventListener(){}};
  const window={cafeSetupModel:M};
  vm.runInNewContext(fs.readFileSync(require.resolve('../../prototype/cafe-setup.js'),'utf8'),{
    window,document,discoveryCorridors:[],sessionStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k)},requestAnimationFrame(){}
  });
  const click=dataset=>listeners.click.forEach(fn=>fn({target:{closest:selector=>selector==='button'?{dataset}:null},preventDefault(){}}));
  const snapshot=()=>JSON.parse(JSON.stringify(window.cafeSetup.snapshot()));
  click({open:'0'});
  get('[data-time="0-1"]').value='07:00';get('[data-time="0-2"]').value='16:00';
  // No input/change event: a native time control may commit only when it loses focus.
  assert.equal(snapshot().hours[0][1],null);
  click({copy:'0'});
  get('#setup-copy-0').querySelectorAll=()=>[{id:'setup-copy-day-0-1'}];
  click({applyCopy:'0'});
  assert.deepEqual(snapshot().hours.slice(0,2),[[true,420,960],[true,420,960]]);
  // Multiple panels must not share checkbox IDs: labels must target their own day.
  click({open:'2'});
  get('[data-time="2-1"]').value='10:00';get('[data-time="2-2"]').value='19:00';
  click({copy:'2'});
  const ids=selector=>[...get(selector).innerHTML.matchAll(/id="(setup-copy-day-[^"]+)"/g)].map(match=>match[1]);
  const allIds=[...ids('#setup-copy-0'),...ids('#setup-copy-2')];
  assert.equal(allIds.length,12);assert.equal(new Set(allIds).size,12);
  get('#setup-copy-2').querySelectorAll=()=>[{id:'setup-copy-day-2-3'}];
  click({applyCopy:'2'});
  assert.deepEqual(snapshot().hours[3],[true,600,1140]);
  assert.deepEqual(snapshot().hours[1],[true,420,960]);
  const before=snapshot();
  get('[data-time="0-2"]').value='';
  click({applyCopy:'0'});
  assert.deepEqual(snapshot(),before);
  assert.match(get('#setup-error').textContent,/complete opening and closing/);
  click({copy:'0'});assert.deepEqual(snapshot(),before);
  get('[data-time="0-2"]').value='17:00';
  get('#setup-copy-0').querySelectorAll=()=>[];
  click({applyCopy:'0'});assert.deepEqual(snapshot(),before);
  assert.match(get('#setup-error').textContent,/Select at least one day/);
  // Change-only commits are retained too.
  listeners.change[0]({target:{dataset:{time:'0-2'},value:'17:00'}});
  assert.equal(snapshot().hours[0][2],1020);
  listeners.change[0]({target:{dataset:{},name:'future-mode',value:'different'}});
  click({open:'0'});
  get('[data-time="0-1"]').value='09:00';get('[data-time="0-2"]').value='18:00';
  get('#setup-copy-0').querySelectorAll=()=>[{id:'setup-copy-day-0-2'}];
  click({copy:'0'});click({applyCopy:'0'});
  assert.deepEqual(snapshot().futureHours[2],[true,540,1080]);
  assert.deepEqual(snapshot().hours[1],[true,420,960]);
});

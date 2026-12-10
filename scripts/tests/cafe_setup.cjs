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
  assert.deepEqual(M.coverage(x).full,[0]);assert.equal(x.futureMode,'unknown');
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

test('location scenarios scale variable costs, separate rent capacity from asking rent, and deduct owner pay once',()=>{
  const x=M.blank();x.ownerInStaffing=false;
  x.money={sales:44000,variable:13200,staffing:14000,ownerPay:2000,other:3000,rent:5400,extras:500,target:5000};
  assert.equal(M.baseline(x).profit,5900);
  const draft=M.scenarioDefaults(x);
  assert.equal(draft.extras,null);assert.equal(draft.askingRent,null);
  assert.equal(M.financialScenario(x,draft).central,null);
  draft.extras=500;
  let result=M.financialScenario(x,draft);
  assert.equal(result.central.capacity,6300);assert.equal(result.central.profit,null);assert.equal(result.breakEven,null);
  draft.askingRent=5200;draft.lowerSales=35000;draft.higherSales=55000;
  result=M.financialScenario(x,draft);
  assert.equal(result.central.profit,6100);assert.equal(result.rentHeadroom,1100);
  assert.equal(result.central.changeFromCurrent,200);assert.equal(result.central.targetGap,1100);
  assert.equal(result.lower.variable,10500);assert.equal(result.higher.variable,16500);
  assert.equal(result.breakEven,35285.71);assert.equal(result.targetSales,42428.57);
  x.money.rent=9999;assert.equal(M.financialScenario(x,draft).central.capacity,6300);
  x.ownerInStaffing=true;x.money.staffing=16000;
  assert.equal(M.scenarioDefaults(x).ownerPay,0);
  const included={...M.scenarioDefaults(x),extras:500,askingRent:5200};
  assert.equal(M.financialScenario(x,included).central.profit,6100);
});

test('scenario missing values, explicit zeros and nonpositive margins stay distinct',()=>{
  const x=M.blank();x.money.sales=0;x.money.variable=0;
  assert.equal(M.scenarioDefaults(x).variableRate,null);
  const d={sales:100,variableRate:1,staffing:20,ownerPay:0,other:0,target:10,extras:0,askingRent:0,lowerSales:null,higherSales:null};
  let r=M.financialScenario(x,d);
  assert.equal(r.central.capacity,-30);assert.equal(r.central.profit,-20);
  assert.equal(r.breakEven,null);assert(r.noFiniteBreakEven);assert.equal(r.lower,null);
  d.variableRate=1.2;r=M.financialScenario(x,d);
  assert.equal(r.central.capacity,-50);assert.equal(r.breakEven,null);
  d.variableRate=0;d.sales=0;r=M.financialScenario(x,d);
  assert.equal(r.central.profit,-20);assert.equal(r.breakEven,20);
  d.extras=null;assert(M.financialScenario(x,d).missing.includes('extras'));
  d.extras=Infinity;assert(M.financialScenario(x,d).missing.includes('extras'));
});

test('ranked priorities balance evidence, change order, and never turn traffic into financial profit',()=>{
  const x=M.blank();x.hours=Array.from({length:7},(_,i)=>i<5?[true,420,960]:[false,null,null]);
  x.goals=['sales','customers','profit'];x.order=['profit','sales','customers','risk','staffing','space'];x.customers=['workers'];
  const candidates=[{id:'a',modelRank:2,weekday:200,weekend:10,households:100,jobs:10},
    {id:'b',modelRank:1,weekday:100,weekend:200,households:10,jobs:100}];
  let result=M.rankOpportunities(x,candidates);
  assert.equal(result.groups[0][0].candidate.id,'a');assert.equal(result.rows[0].components.profit,null);
  assert(result.rows.every(r=>r.partial));
  assert.equal(result.rows[0].shares.sales,2/3);assert.equal(result.rows[0].shares.customers,1/3);
  x.order=['profit','customers','sales','risk','staffing','space'];
  result=M.rankOpportunities(x,candidates);assert.equal(result.groups[0][0].candidate.id,'b');
  x.futureMode='unknown';result=M.rankOpportunities(x,candidates);
  assert.equal(result.rows[0].raw.sales,200);assert.equal(result.rows[1].raw.sales,100);assert.equal(x.futureMode,'unknown');
  x.goals=['profit','risk','staffing','space'];
  result=M.rankOpportunities(x,candidates);assert(result.rows.every(r=>r.score===null));
  assert.equal(result.groups[0][0].candidate.id,'b'); // Café model order, explicitly not personalized.
});

test('weekend schedules and selected customer groups change evidence; missing groups are never imputed',()=>{
  const x=M.blank();x.hours=Array.from({length:7},(_,i)=>i>=5?[true,420,960]:[false,null,null]);
  x.goals=['sales','customers'];x.customers=['residents','workers','commuters'];
  const candidates=[{id:'a',modelRank:1,weekday:200,weekend:10,households:100,jobs:10},
    {id:'b',modelRank:2,weekday:100,weekend:200,households:10,jobs:null}];
  const result=M.rankOpportunities(x,candidates);
  assert.equal(result.rows[1].components.sales,100);assert.equal(result.groups.length,2);
  assert.equal(result.rows[0].states.customers,'partial');assert.equal(result.rows[1].states.customers,'partial');
  assert.notEqual(result.rows[0].signature,result.rows[1].signature);
  x.customers=['commuters'];assert(M.rankOpportunities(x,candidates).rows.every(r=>r.components.customers===null));
  x.hours[0]=[null,null,null];assert.equal(M.morningWeights(x),null);
});

test('financial priorities compare only reviewed complete scenarios and maintain separate coverage groups',()=>{
  const x=M.blank();x.ownerInStaffing=false;x.goals=['profit','risk'];
  x.money={sales:44000,variable:13200,staffing:14000,ownerPay:2000,other:3000,rent:5400,extras:500,target:5000};
  const candidates=[{id:'a',modelRank:2},{id:'b',modelRank:1},{id:'c',modelRank:3}];
  const a={...M.scenarioDefaults(x),extras:500,askingRent:5200,reviewed:true};
  const b={...a,askingRent:6200};
  let result=M.rankOpportunities(x,candidates,{a,b});
  assert.equal(result.groups.length,2);assert.equal(result.groups[0][0].candidate.id,'a');
  assert.equal(result.rows[0].components.profit,100);assert.equal(result.rows[1].components.profit,0);
  assert.equal(result.rows[2].score,null);
  b.reviewed=false;result=M.rankOpportunities(x,candidates,{a,b});
  assert.equal(result.rows[1].components.profit,null);assert.equal(result.rows[1].components.risk,null);
  a.askingRent=null;assert.equal(M.rankOpportunities(x,candidates,{a}).rows[0].components.profit,null);
});

test('zero fixed costs and nonpositive margin distinguish operating break-even from an unreachable profit target',()=>{
  const x=M.blank(),d={sales:100,variableRate:1,staffing:0,ownerPay:0,other:0,target:0,extras:0,askingRent:0,lowerSales:null,higherSales:null};
  let r=M.financialScenario(x,d);assert.equal(r.central.profit,0);assert.equal(r.breakEven,0);assert.equal(r.targetSales,0);assert.equal(r.noFiniteBreakEven,false);
  d.target=10;r=M.financialScenario(x,d);assert.equal(r.breakEven,0);assert.equal(r.targetSales,null);assert.equal(r.noFiniteBreakEven,false);
  d.variableRate=1.2;r=M.financialScenario(x,d);assert.equal(r.breakEven,0);assert.equal(r.noFiniteBreakEven,false);
  x.goals=['risk'];assert.equal(M.rankOpportunities(x,[{id:'a',modelRank:1}],{a:{...d,reviewed:true}}).rows[0].components.risk,null);
});

test('opportunity controller retains separate tab drafts, invalidates review after worksheet edits, and clears financial state',()=>{
  const vm=require('node:vm'),fs=require('node:fs'),storage=new Map();
  const profile=M.blank();profile.address='Synthetic café';profile.ownerInStaffing=false;
  profile.money={sales:44000,variable:13200,staffing:14000,ownerPay:2000,other:3000,rent:5400,extras:500,target:5000};
  profile.goals=['profit'];profile.futureMode='unknown';profile.hours=Array.from({length:7},(_,i)=>i<5?[true,420,960]:[false,null,null]);
  const block=id=>({id,name:id,bounds:['A','B'],pin:[-73.9,40.6],cafe:{modelRank:id==='one'?1:2,link:null}});
  function controller(scope,nativeSelection=false){
    const listeners={},nodes=new Map(),body={children:[],style:{},dataset:{explorerMode:'list'}};let route=null,toggled=false;
    const node=selector=>{
      if(selector==='input:invalid')return null;
      if(!nodes.has(selector))nodes.set(selector,{innerHTML:'',textContent:'',focus(){},checked:false});return nodes.get(selector);
    };
    const shell={hidden:true,innerHTML:'',setAttribute(){},querySelector:node,addEventListener(type,fn){listeners[type]=fn;},replaceChildren(){this.innerHTML='';}};
    body.append=el=>body.children.push(el);
    const document={documentElement:{dataset:{scope}},body,createElement:()=>shell,
      querySelector:s=>s==='button[data-explorer-mode]'?{click(){toggled=true;body.dataset.explorerMode='map';}}:null,addEventListener(){}};
    let resumeHours;const window={cafeSetupModel:M,cafeSetup:{snapshot:()=>structuredClone(profile),editHours:fn=>{resumeHours=fn;}}};
    if(nativeSelection)window.mapRecommendations={selection:result=>require('../../prototype/map-recommendations-model.js').shortlist(result,['two'].map(block))};
    vm.runInNewContext(fs.readFileSync(require.resolve('../../prototype/cafe-opportunities.js'),'utf8'),{window,document,
      cafeModel:{search:()=>({blocks:['one','two','three','four','five','six'].map(block)}),defaults:()=>({})},radiusRanking:()=>({blocks:(nativeSelection?['two']:['one','two','three','four','five','six']).map(block)}),
      discoveryEvidence:{lookup:()=>null},requestAnimationFrame(){},navigate:value=>{route=value;},
      sessionStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k)}});
    const click=dataset=>listeners.click({target:{closest:()=>({dataset})},preventDefault(){}});
    const field=(key,value)=>listeners.input({target:{dataset:{opField:key},value,checkValidity:()=>true}});
    const review=()=>listeners.change({target:{id:'op-reviewed',checked:true}});
    return {window,shell,node,click,field,review,get route(){return route;},get toggled(){return toggled;},get resumeHours(){return resumeHours;}};
  }
  const legacy={...M.scenarioDefaults(profile),extras:500,askingRent:5200,reviewed:true,rentSource:'assumption',reviewStamp:JSON.stringify([profile.money,profile.ownerInStaffing,profile.format,profile.futureMode,profile.hours,profile.futureHours])};
  storage.set('site-selector-opportunity-session-v1',JSON.stringify({scope:'alpha',drafts:{one:legacy}}));
  let app=controller('alpha');app.window.cafeOpportunities.open('one');
  assert.match(app.shell.innerHTML,/Review the assumptions above/);assert.match(app.shell.innerHTML,/id="op-askingRent"[^>]*value="5200"/);
  assert.match(app.shell.innerHTML,/Using your current café hours for now/);
  app.click({op:'hours'});assert(app.shell.hidden);assert.equal(typeof app.resumeHours,'function');app.resumeHours();assert.match(app.shell.innerHTML,/Sales &amp; rent scenario|Sales & rent scenario/);

  assert.equal(app.window.cafeOpportunities.mapSnapshot().result.rows.find(r=>r.candidate.id==='one').raw.profit,null);
  app.field('extras','500');app.field('askingRent','5200');app.review();
  assert.equal(app.window.cafeOpportunities.mapSnapshot().result.rows.find(r=>r.candidate.id==='one').raw.profit,6100);
  const consistent=controller('alpha',true);consistent.window.cafeOpportunities.open();
  assert.doesNotMatch(consistent.shell.innerHTML,/data-op-scenario="one"/); // Reviewed profit cannot admit a location outside the model shortlist.
  assert.match(consistent.shell.innerHTML,/data-op-scenario="two"/);
  assert.match(consistent.shell.innerHTML,/More places to explore/); // Unassessed locations remain separate context.
  assert.match(app.node('#op-results').innerHTML,/\$6,300/);assert.match(app.node('#op-results').innerHTML,/\$6,100/);
  app.click({op:'list'});assert.match(app.shell.innerHTML,/Places to explore/);assert.match(app.shell.innerHTML,/Based on: More profit/);assert(!app.shell.innerHTML.includes('Partial evidence order'));assert.match(app.shell.innerHTML,/<details><summary>Evidence and priority details<\/summary><p>Still to check:/);assert.equal((app.shell.innerHTML.match(/data-op-scenario=/g)||[]).length,4);
  app.click({opMore:'1'});assert.equal((app.shell.innerHTML.match(/data-op-scenario=/g)||[]).length,6);
  app.window.cafeOpportunities.open('two');assert.match(app.shell.innerHTML,/id="op-extras"[^>]*value=""/);
  app.window.cafeOpportunities.open('one');assert.match(app.shell.innerHTML,/id="op-extras"[^>]*value="500"/);
  app=controller('alpha');app.window.cafeOpportunities.open('one');
  assert.match(app.shell.innerHTML,/\$6,300/); // Same-tab reload restores reviewed scenario.
  profile.hours[0]=[false,null,null];
  assert.equal(app.window.cafeOpportunities.mapSnapshot().result.rows.find(r=>r.candidate.id==='one').raw.profit,null);
  app.window.cafeOpportunities.open('one');assert.match(app.shell.innerHTML,/Review the assumptions above/);assert.match(app.shell.innerHTML,/id="op-extras"[^>]*value="500"/);
  profile.money.staffing=15000;app.window.cafeOpportunities.open('one');
  assert.match(app.shell.innerHTML,/Review the assumptions above/);
  assert.match(app.shell.innerHTML,/id="op-staffing"[^>]*value="14000"/); // Preserve deliberate site edits.
  app.click({op:'map'});assert.equal(app.route,'Discovery');assert(app.toggled);
  const other=controller('beta');other.window.cafeOpportunities.open('one');
  assert.equal(other.window.cafeOpportunities.mapSnapshot().result.rows.find(r=>r.candidate.id==='one').raw.profit,null);
  assert.match(other.shell.innerHTML,/id="op-extras"[^>]*value=""/); // No cross-scope financial restore.
  app.window.cafeOpportunities.clear();assert.equal(storage.has('site-selector-opportunity-session-v1'),false);
  app.window.cafeOpportunities.open('one');assert.match(app.shell.innerHTML,/id="op-extras"[^>]*value=""/);
  app.window.endCafeSetupSession();assert.equal(app.window.cafeOpportunities.mapSnapshot(),null);assert.equal(storage.has('site-selector-opportunity-session-v1'),false);assert.equal(app.shell.hidden,true);
});

test('unknown future hours reuse current hours without rewriting the profile or inventing evidence',()=>{
  const x=M.blank();x.hours=[[true,420,960],[true,480,540],[false,null,null],[true,510,600],[true,600,960],[true,450,570],[false,null,null]];
  x.goals=['sales','customers'];x.customers=['residents'];
  const candidates=[{id:'a',modelRank:2,weekday:200,weekend:50,households:10},{id:'b',modelRank:1,weekday:100,weekend:250,households:20},
    {id:'missing-weekend',modelRank:3,weekday:300,weekend:null,households:null}];
  const expected=M.rankOpportunities(x,candidates),before=structuredClone(x);x.futureMode='unknown';
  assert.deepEqual(M.morningWeights(x),{weekday:2,weekend:1,partial:[3]});
  assert.deepEqual(M.rankOpportunities(x,candidates),expected);
  assert.deepEqual(x,{...before,futureMode:'unknown'});assert(M.valid(x));
  assert.equal(expected.rows[2].components.sales,null); // No invented weekend observations.
  x.futureMode='different';x.futureHours=Array.from({length:7},(_,i)=>i>=5?[true,420,960]:[false,null,null]);
  assert.deepEqual(M.morningWeights(x),{weekday:0,weekend:2,partial:[]});
  x.futureMode='unknown';x.hours[0]=[null,null,null];assert.equal(M.morningWeights(x),null);
  const incomplete=M.rankOpportunities(x,candidates);assert(incomplete.rows.every(r=>r.components.sales===null));
  assert.equal(incomplete.rows[0].candidate.weekday,200); // Still available as context.
  x.hours=Array.from({length:7},()=>[false,null,null]);assert.equal(M.morningWeights(x),null);
  x.hours[0]=[true,510,540];assert.equal(M.morningWeights(x),null);assert.deepEqual(M.coverage(x).partial,[0]);
});

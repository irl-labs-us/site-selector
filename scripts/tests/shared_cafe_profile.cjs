const {test}=require('node:test');
const assert=require('node:assert/strict');
const vm=require('node:vm'),fs=require('node:fs');
const M=require('../../prototype/cafe-setup-model.js');
const storageKey='site-selector-opportunity-session-v1';
function fixture(){
  const profile=M.blank();profile.address='Synthetic café';profile.ownerInStaffing=false;
  profile.money={sales:44000,variable:13200,staffing:14000,ownerPay:2000,other:3000,rent:5400,extras:500,target:5000};
  profile.goals=['profit'];profile.futureMode='unknown';profile.hours=Array.from({length:7},(_,i)=>i<5?[true,420,960]:[false,null,null]);
  return profile;
}
function controller(profile=fixture(),storage=new Map(),scope='test'){
  const listeners={},nodes=new Map(),body={children:[],style:{},dataset:{}};
  const node=s=>{if(s==='input:invalid')return null;if(!nodes.has(s))nodes.set(s,{innerHTML:'',textContent:'',checked:false,focus(){}});return nodes.get(s);};
  const shell={hidden:true,innerHTML:'',setAttribute(){},querySelector:node,addEventListener:(t,f)=>listeners[t]=f,replaceChildren(){this.innerHTML='';}};
  body.append=n=>body.children.push(n);
  const document={documentElement:{dataset:{scope}},body,createElement:()=>shell,querySelector:()=>null,addEventListener(){}};
  let resumeWorksheet,resumeHours,setupOpened=false;
  const window={cafeSetupModel:M,cafeSetup:{snapshot:()=>structuredClone(profile),open(){setupOpened=true;},editWorksheet:fn=>resumeWorksheet=fn,editHours:fn=>resumeHours=fn}};
  const block=id=>({id,name:id,bounds:['A','B'],pin:[-73.9,40.6],cafe:{modelRank:id==='one'?1:2,link:null}});
  vm.runInNewContext(fs.readFileSync(require.resolve('../../prototype/cafe-opportunities.js'),'utf8'),{window,document,cafeModel:{defaults:()=>({}),search:()=>({blocks:['one','two'].map(block)})},radiusRanking:()=>({blocks:['one','two'].map(block)}),discoveryEvidence:{lookup:()=>null},requestAnimationFrame(){},navigate(){},sessionStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k)}});
  return {profile,storage,window,shell,node,open:lead=>window.cafeOpportunities.openStorefront(lead),block:()=>window.cafeOpportunities.open('one'),
    click:dataset=>listeners.click({target:{closest:()=>({dataset})},preventDefault(){}}),
    field:(key,value,valid=true)=>listeners.input({target:{dataset:{opField:key},value,checkValidity:()=>valid}}),
    review:()=>listeners.change({target:{id:'op-reviewed',checked:true}}),
    saved:()=>JSON.parse(storage.get(storageKey)),get resumeWorksheet(){return resumeWorksheet;},get resumeHours(){return resumeHours;},get setupOpened(){return setupOpened;}};
}
const unitA={id:'shared-fixture-a',name:'Synthetic storefront A',address:'1 Fictional Street',leaseDetails:{unit:'A'},monthly:99999};
const unitB={...unitA,id:'shared-fixture-b',name:'Synthetic storefront B',leaseDetails:{unit:'B'}};
function complete(app){app.field('extras','500');app.field('askingRent','5200');app.review();}

test('both journeys share baseline and arithmetic without adopting listing terms or ranking storefronts',()=>{
  const app=controller();app.block();complete(app);
  const before=JSON.stringify(app.window.cafeOpportunities.mapSnapshot().result);
  assert(app.open(unitA));assert.match(app.shell.innerHTML,/id="op-askingRent"[^>]*value=""/);assert.match(app.shell.innerHTML,/id="op-extras"[^>]*value=""/);
  assert.match(app.shell.innerHTML,/id="op-staffing"[^>]*value="14000"/);assert.doesNotMatch(app.shell.innerHTML,/99999/);
  complete(app);assert.match(app.node('#op-results').innerHTML,/\$6,300/);assert.match(app.node('#op-results').innerHTML,/\$6,100/);
  assert.equal(JSON.stringify(app.window.cafeOpportunities.mapSnapshot().result),before);
  const saved=app.saved();const a=saved.drafts.one,b=saved.storefrontDrafts['storefront:'+unitA.id];
  assert.deepEqual(M.financialScenario(app.profile,a),M.financialScenario(app.profile,b));assert.equal(b.rentSource,'unknown');
  assert.deepEqual(Object.keys(saved.drafts),['one']);
});
test('two units and a block keep independent edits; no pin is needed and labels are escaped',()=>{
  const app=controller();app.block();complete(app);app.field('sales','41000');
  app.open(unitA);complete(app);app.field('sales','42000');
  app.open({...unitB,name:'<img onerror=bad>'});assert.match(app.shell.innerHTML,/&lt;img onerror=bad&gt;/);assert.doesNotMatch(app.shell.innerHTML,/<img onerror/);
  app.field('sales','43000');app.open(unitA);assert.match(app.shell.innerHTML,/id="op-sales"[^>]*value="42000"/);
  app.block();assert.match(app.shell.innerHTML,/id="op-sales"[^>]*value="41000"/);
  app.open(unitB);assert.match(app.shell.innerHTML,/id="op-sales"[^>]*value="43000"/);
});
test('baseline edits invalidate review, preserve deliberate amounts, and seed new locations from new baseline',()=>{
  const app=controller();app.open(unitA);complete(app);app.profile.money.staffing=15000;
  app.click({op:'worksheet'});assert(app.shell.hidden);app.resumeWorksheet();
  assert.match(app.shell.innerHTML,/Synthetic storefront A/);assert.match(app.shell.innerHTML,/Review the assumptions above/);assert.match(app.shell.innerHTML,/id="op-staffing"[^>]*value="14000"/);
  app.open(unitB);assert.match(app.shell.innerHTML,/id="op-staffing"[^>]*value="15000"/);
  app.click({op:'hours'});app.profile.hours[0]=[false,null,null];app.resumeHours();assert.match(app.shell.innerHTML,/Synthetic storefront B/);
});
test('source identity changes invalidate review while rename retains it and keeps entered amounts',()=>{
  const app=controller();app.open(unitA);complete(app);
  app.open({...unitA,name:'Renamed label'});assert.match(app.shell.innerHTML,/\$6,300/);
  app.open({...unitA,leaseDetails:{unit:'Changed unit'}});assert.match(app.shell.innerHTML,/Review the assumptions above/);assert.match(app.shell.innerHTML,/id="op-askingRent"[^>]*value="5200"/);
  app.review();app.open({...unitA,address:'Changed address'});assert.match(app.shell.innerHTML,/Review the assumptions above/);
});
test('reload preserves orphan drafts without claiming source refresh; scopes and cleanup stay private',()=>{
  const storage=new Map(),profile=fixture();let app=controller(profile,storage);app.open(unitA);complete(app);
  app=controller(profile,storage);app.window.cafeOpportunities.open();assert.match(app.shell.innerHTML,/Saved storefront scenarios/);
  app.click({opScenario:'storefront:'+unitA.id});assert.match(app.shell.innerHTML,/source has not been refreshed/);assert.match(app.shell.innerHTML,/Review the assumptions above/);assert.match(app.shell.innerHTML,/id="op-askingRent"[^>]*value="5200"/);
  const other=controller(profile,storage,'different');other.open(unitA);assert.match(other.shell.innerHTML,/id="op-askingRent"[^>]*value=""/);
  app.window.cafeOpportunities.clear();assert(!storage.has(storageKey));app.open(unitA);assert.match(app.shell.innerHTML,/id="op-extras"[^>]*value=""/);
  app.window.endCafeSetupSession();assert(!storage.has(storageKey));assert.equal(app.open(unitB),false);assert.equal(app.window.cafeOpportunities.mapSnapshot(),null);
});
test('no-baseline exploration and missing, zero and invalid values remain distinct',()=>{
  const app=controller(M.blank());assert(app.open(unitA));assert(!app.setupOpened);app.review();assert.match(app.node('#op-results').innerHTML,/Still needed/);
  for(const key of ['sales','variableRate','staffing','ownerPay','other','target','extras'])app.field(key,'0');
  app.review();assert.match(app.node('#op-results').innerHTML,/\$0/);app.field('sales','-1',false);assert.match(app.node('#op-status').textContent,/last valid value/);
  assert.equal(app.saved().storefrontDrafts['storefront:'+unitA.id].sales,0);
  app.field('sales','');app.review();assert.match(app.node('#op-results').innerHTML,/Monthly sales/);
  assert.equal(app.open({...unitA,googlePlaceId:'transient'}),false);
});

test('real café worksheet returns once after edits, completion, Back or unfinished exit; normal open cancels callback',()=>{
  function setup(profile){
    const storage=new Map([['site-selector-cafe-setup-session-v1',JSON.stringify({scope:'offline',data:profile})]]),handlers={},nodes=new Map();
    const get=s=>{if(!nodes.has(s))nodes.set(s,{value:'',innerHTML:'',textContent:'',focus(){},querySelectorAll:()=>[]});return nodes.get(s);};
    const shell={hidden:false,innerHTML:'',querySelector:get,addEventListener:(t,f)=>(handlers[t]??=[]).push(f)};
    const window={cafeSetupModel:M};
    const document={documentElement:{dataset:{}},body:{children:[shell],style:{}},getElementById:id=>id==='cafe-setup'?shell:null,querySelector:()=>null,addEventListener(){}};
    vm.runInNewContext(fs.readFileSync(require.resolve('../../prototype/cafe-setup.js'),'utf8'),{JSON,window,document,discoveryCorridors:[],sessionStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k)},requestAnimationFrame(){}});
    return {window,shell,click:dataset=>handlers.click.forEach(fn=>fn({target:{closest:s=>s==='button'?{dataset}:null},preventDefault(){}})),input:(id,value)=>handlers.input.forEach(fn=>fn({target:{id,value,dataset:{},checkValidity:()=>true}}))};
  }
  const app=setup(fixture());let returns=0;
  app.window.cafeSetup.editWorksheet(()=>returns++);assert.match(app.shell.innerHTML,/Return to scenario/);
  app.click({edit:'sales'});app.input('setup-money-sales','47000');app.click({action:'next'});
  assert.match(app.shell.innerHTML,/Review your café/);assert.equal(returns,0);app.click({action:'next'});
  assert.equal(returns,1);assert(app.shell.hidden);assert.equal(app.window.cafeSetup.snapshot().money.sales,47000);
  app.window.cafeSetup.editWorksheet(()=>returns++);assert.match(app.shell.innerHTML,/Review your café/);app.click({action:'back'});assert.equal(returns,2,app.shell.innerHTML.slice(0,900));
  app.window.cafeSetup.editWorksheet(()=>returns++);app.click({action:'explore'});assert.equal(returns,3);
  app.window.cafeSetup.editWorksheet(()=>returns++);app.window.cafeSetup.open();app.click({action:'explore'});assert.equal(returns,3);
  const blank=setup(M.blank());blank.window.cafeSetup.editWorksheet(()=>returns++);assert.match(blank.shell.innerHTML,/Return to scenario/);blank.click({action:'explore'});assert.equal(returns,4);
});

test('storefront source Back closes to its underlying route; saved-only entry returns to opportunities',()=>{
  const app=controller();app.open(unitA);assert.match(app.shell.innerHTML,/aria-label="Back to storefront"/);
  app.click({op:'worksheet'});app.resumeWorksheet();assert.match(app.shell.innerHTML,/aria-label="Back to storefront"/);
  app.click({op:'source'});assert(app.shell.hidden);
  app.window.cafeOpportunities.open();app.click({opScenario:'storefront:'+unitA.id});assert.match(app.shell.innerHTML,/aria-label="Back to opportunities"/);
  app.click({op:'back'});assert.match(app.shell.innerHTML,/Saved storefront scenarios/);
});

test('saved source-missing storefronts remain reachable without a café baseline',()=>{
  const storage=new Map();let app=controller(M.blank(),storage);app.open(unitA);app.field('sales','20000');
  app=controller(M.blank(),storage);app.window.cafeOpportunities.open();assert(!app.setupOpened);assert.match(app.shell.innerHTML,/Your storefront scenarios/);assert.doesNotMatch(app.shell.innerHTML,/data-op-block/);
  app.click({opScenario:'storefront:'+unitA.id});assert.match(app.shell.innerHTML,/source has not been refreshed/);assert.match(app.shell.innerHTML,/id="op-sales"[^>]*value="20000"/);
});

test('assessment, listing detail and map storefront review route stable IDs into the shared scenario',()=>{
  const opened=[],status={textContent:''},window={cafeOpportunities:{openStorefront:lead=>{opened.push(lead);return true;}}};
  const journey=vm.createContext({window,all:()=>[unitA],catalog:[],$:()=>status});
  vm.runInContext(fs.readFileSync('prototype/journeys.js','utf8'),journey);
  journey.handleJourney({target:{closest:()=>({dataset:{storefrontScenario:unitA.id}})}});assert.equal(opened.pop(),unitA);
  const explorerSource=fs.readFileSync('prototype/explorer.js','utf8');
  const estimate=explorerSource.slice(explorerSource.indexOf('  function estimateListing('),explorerSource.indexOf('  function searchSnapshot('));
  const record={id:'fixture-a',address:unitA.address,unit:'A'};
  const listing=vm.createContext({window,inventory:()=>[{id:unitA.id,name:unitA.name,record}],$:()=>status});vm.runInContext(estimate,listing);listing.estimateListing(unitA.id);
  const shared=opened.pop();assert.equal(shared.id,unitA.id);assert.equal(shared.leaseDetails.unit,'A');
  const buttons=[],target={innerHTML:'',append:button=>buttons.push(button)};
  const scout=vm.createContext({setInterval(){},window,$:id=>id==='location-selection'?target:null,document:{createElement:()=>({}),addEventListener(){}},leaseReviewPanel:()=>'',propertyEvidencePanel:()=>'',frontagePin:()=>({coords:null}),propertyEvidencePin:()=>null});
  vm.runInContext(fs.readFileSync('prototype/scout-locations.js','utf8'),scout);scout.showLocationReview(shared,'Synthetic source');assert.equal(buttons.length,1);buttons[0].onclick();assert.equal(opened.pop().id,unitA.id);
  scout.showLocationReview({...shared,googlePlaceId:'transient'},'Search result');assert.equal(buttons.length,1);
});

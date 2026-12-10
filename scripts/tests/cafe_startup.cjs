const {test}=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const M=require('../../prototype/cafe-setup-model.js'),source=fs.readFileSync('prototype/cafe-setup.js','utf8');
const key='site-selector-cafe-setup-session-v1',tick=()=>new Promise(resolve=>setImmediate(resolve));
function app({data=null,savedScope='offline',dataset={},fetcher=async()=>({ok:true,status:204}),tools=true,prefs=new Map(),entrySeen}={}){
 const nodes=new Map(),handlers={},storage=new Map(),requests=[],routes=[];
 if(data)storage.set(key,JSON.stringify({scope:savedScope,data,...(entrySeen===undefined?{}:{entrySeen})}));
 const get=selector=>{if(!nodes.has(selector))nodes.set(selector,{value:'',textContent:'',innerHTML:'',focus(){},querySelectorAll(){return []}});return nodes.get(selector)};
 const summary={textContent:'More'},buttons=[];
 const menu={prepend:b=>buttons.unshift(b),parentElement:{querySelector:()=>summary}};
 const shell={hidden:false,innerHTML:'Opening your workspace…',scrollTop:0,querySelector:get,replaceChildren(){this.innerHTML=''},addEventListener:(n,fn)=>{(handlers[n]??=[]).push(fn)}};
 const document={documentElement:{dataset},body:{children:[shell],style:{}},getElementById:id=>id==='cafe-setup'?shell:null,querySelector:()=>tools?menu:null,createElement:()=>({}),addEventListener(){}};
 const window={cafeSetupModel:M};
 const context={confirm:()=>true,localStorage:{getItem:k=>prefs.get(k),setItem:(k,v)=>prefs.set(k,v),removeItem:k=>prefs.delete(k)},JSON,window,document,discoveryCorridors:[],sessionStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k)},requestAnimationFrame(){},navigate:r=>routes.push(r),setTimeout,clearTimeout,AbortController,fetch:async(...args)=>{requests.push(args);return fetcher(...args)},location:{replace:r=>routes.push(r)}};
 vm.runInNewContext(source,context);
 return {window,shell,requests,routes,storage,prefs,summary,buttons,get,action(action){for(const fn of handlers.click||[])fn({preventDefault(){},target:{closest:selector=>selector==='button'?{dataset:{action}}:null}})}};
}
const café=()=>({...M.blank(),address:'Synthetic regression café'});
test('map priority editing uses worksheet goals and their follow-up screens, then returns without changing figures',()=>{
 const data=café();data.money.sales=30000;data.goals=['sales','customers','space'];data.customers=['residents'];
 const a=app({data});let returns=0;
 a.window.cafeSetup.editPriorities(()=>returns++);
 assert.match(a.shell.innerHTML,/Your priorities/);assert(!a.shell.innerHTML.includes('Return to opportunities'));
 a.action('next');assert.match(a.shell.innerHTML,/Customers you want/);assert(!a.shell.hidden);
 a.action('next');assert.match(a.shell.innerHTML,/Space you need/);assert.match(a.shell.innerHTML,/Apply priorities &amp; return to map|Apply priorities & return to map/);
 a.action('next');assert(a.shell.hidden);assert.equal(returns,1);assert.equal(a.window.cafeSetup.snapshot().money.sales,30000);
 a.window.cafeSetup.editPriorities(()=>returns++);a.action('explore');a.window.cafeSetup.open();
 assert(!a.shell.innerHTML.includes('Apply priorities'));assert.equal(returns,1);
 a.window.endCafeSetupSession();a.window.cafeSetup.editPriorities(()=>returns++);assert.equal(returns,1);
});
test('a returning café skips entry even with unfinished worksheet; Settings edits preserve data',()=>{
 const data=café();data.money.sales=30000;
 const a=app({data});assert(a.shell.hidden);assert.equal(a.requests.length,0);assert.equal(a.summary.textContent,'Settings');assert.equal(a.buttons[0].textContent,'Edit my café');
 a.buttons[0].onclick();assert(!a.shell.hidden);assert(a.shell.innerHTML.includes('Review your café'));assert(!a.shell.innerHTML.includes('Do you have a current café location?'));
 assert.equal(a.window.cafeSetup.snapshot().money.sales,30000);
 const restored=JSON.parse(a.storage.get(key)).data,b=app({data:restored});assert(b.shell.hidden);assert.equal(b.window.cafeSetup.snapshot().money.sales,30000);
});
test('first-time, foreign-scope and partial non-address drafts stay recoverable without profile overwrite',()=>{
 const first=app();assert(!first.shell.hidden);assert(first.shell.innerHTML.includes('Do you have a current café location?'));assert.equal(first.buttons[0].textContent,'Add my café');
 const foreign=app({data:café(),savedScope:'other',dataset:{scope:'current',owner:'guest'}});assert(!foreign.shell.hidden);assert.equal(foreign.window.cafeSetup.snapshot().address,'');assert.equal(foreign.storage.has(key),false);
 const partial=M.blank();partial.money.sales=20000;
 const a=app({data:partial,savedScope:'one',dataset:{scope:'one',owner:'owner',profileFigures:'enabled'}});assert.equal(a.requests.length,0);assert.equal(a.window.cafeSetup.snapshot().money.sales,20000);
});
test('blank personal startup reads a valid saved café once and enters Explore without showing entry',async()=>{
 const saved=café(),a=app({dataset:{scope:'one',owner:'owner',profileFigures:'enabled'},fetcher:async()=>({ok:true,status:200,json:async()=>({scenario:{setup:saved}})})});
 assert.equal(a.shell.innerHTML,'Opening your workspace…');assert.equal(a.requests.length,1);assert.equal(a.requests[0][0],'/api/worksheet');assert.equal(a.requests[0][1].method,'GET');assert.equal(a.requests[0][1].headers['X-Preview-Scope'],'one');
 await tick();assert(a.shell.hidden);assert.equal(a.window.cafeSetup.snapshot().address,saved.address);assert.equal(a.buttons[0].textContent,'Edit my café');assert.deepEqual(a.routes,['Discovery']);
});
test('absent or failed saved profiles retain entry and a retry path',async()=>{
 const personal={scope:'one',owner:'owner',profileFigures:'enabled'};
 const absent=app({dataset:personal});await tick();assert(!absent.shell.hidden);assert(absent.shell.innerHTML.includes('Open saved setup'));
 const failed=app({dataset:personal,fetcher:async()=>{throw Error('offline')}});await tick();assert(!failed.shell.hidden);assert(failed.shell.innerHTML.includes('Could not open your saved café'));assert(failed.shell.innerHTML.includes('Open saved setup'));
});
test('late startup responses never overwrite an opened editor or restore a logged-out café',async()=>{
 const dataset={scope:'one',owner:'owner',profileFigures:'enabled'};let finish;
 const a=app({dataset,fetcher:()=>new Promise(resolve=>finish=resolve)});a.window.cafeSetup.open();
 finish({ok:true,status:200,json:async()=>({scenario:{setup:café()}})});await tick();assert.equal(a.window.cafeSetup.snapshot().address,'');assert(!a.shell.hidden);assert(a.shell.innerHTML.includes('Do you have a current café location?'));
 let end;const b=app({dataset,fetcher:()=>new Promise(resolve=>end=resolve)});b.window.endCafeSetupSession();end({ok:true,status:200,json:async()=>({scenario:{setup:café()}})});await tick();assert.equal(b.window.cafeSetup.snapshot().address,'');assert.equal(b.shell.innerHTML,'');assert(!b.storage.has(key));
});

test('Explore remembers entry across fresh tabs without persisting café data',()=>{
 const prefs=new Map(),first=app({prefs});first.action('explore');assert(first.shell.hidden);
 assert.deepEqual([...prefs.values()],['1']);assert.equal(prefs.size,1);
 const next=app({prefs});assert(next.shell.hidden);assert.equal(next.window.cafeSetup.snapshot().address,'');assert.equal(next.buttons[0].textContent,'Add my café');
 next.buttons[0].onclick();assert(!next.shell.hidden);
});
test('legacy Explore drafts migrate; explicit Clear restores first-time entry',()=>{
 const legacy=app({data:M.blank()});assert(legacy.shell.hidden);
 legacy.window.cafeSetup.open();legacy.action('clear');assert(!legacy.shell.hidden);assert.equal(legacy.prefs.size,0);
 const saved=JSON.parse(legacy.storage.get(key));assert.equal(saved.entrySeen,false);
 const reset=app({data:saved.data,entrySeen:saved.entrySeen,prefs:legacy.prefs});assert(!reset.shell.hidden);assert(reset.shell.innerHTML.includes('Do you have a current café location?'));
});
test('entry preference is isolated by personal owner and guest session',async()=>{
 const prefs=new Map(),dataset={scope:'one',owner:'alice',profileFigures:'enabled'};
 const first=app({prefs,dataset});await tick();first.action('explore');
 const same=app({prefs,dataset:{...dataset,scope:'two'}});await tick();assert(same.shell.hidden);
 const other=app({prefs,dataset:{...dataset,owner:'bob'}});await tick();assert(!other.shell.hidden);
 const guest=app({prefs,dataset:{scope:'guest-one',owner:'guest'}});assert(!guest.shell.hidden);guest.action('explore');
 assert(!app({prefs,dataset:{scope:'guest-two',owner:'guest'}}).shell.hidden);
});

test('contextual hours editing returns to its caller and clears return context on dismissal, reload and session end',()=>{
 const data=café();data.futureMode='unknown';data.hours=Array.from({length:7},(_,i)=>i<5?[true,420,960]:[false,null,null]);data.money.sales=30000;
 const a=app({data});let returns=0;
 a.window.cafeSetup.editHours(()=>returns++);assert.match(a.shell.innerHTML,/Opening hours/);assert.match(a.shell.innerHTML,/Return to opportunities/);assert.match(a.shell.innerHTML,/Using your current café hours for now/);
 a.action('next');assert(a.shell.hidden);assert.equal(returns,1);assert.equal(a.window.cafeSetup.snapshot().futureMode,'unknown');assert.equal(a.window.cafeSetup.snapshot().money.sales,30000);
 a.window.cafeSetup.editHours(()=>returns++);a.action('back');assert.equal(returns,2);assert(a.shell.hidden);
 a.window.cafeSetup.editHours(()=>returns++);a.action('explore');a.window.cafeSetup.open();assert(!a.shell.innerHTML.includes('Return to opportunities'));assert.equal(returns,2);
 a.window.cafeSetup.editHours(()=>returns++);a.window.cafeSetup.open();assert(!a.shell.innerHTML.includes('Return to opportunities'));
 const stored=JSON.parse(a.storage.get(key)).data,b=app({data:stored});b.window.cafeSetup.open();assert(!b.shell.innerHTML.includes('Return to opportunities'));
 const invalid=café();invalid.hours[0]=[true,600,500];const c=app({data:invalid});c.window.cafeSetup.editHours(()=>returns++);c.action('next');assert(!c.shell.hidden);assert.equal(returns,2);assert.match(c.get('#setup-error').textContent,/Closing time/);
 a.window.cafeSetup.editHours(()=>returns++);a.window.endCafeSetupSession();a.action('back');assert.equal(returns,2);assert.equal(a.window.cafeSetup.snapshot().address,'');
});

test('opening newer setup or hours directly clears the legacy calculator without changing saved figures',()=>{
 const data=café();data.money.sales=30000;const a=app({data});let closes=0;
 a.window.areaExplorer={closeCalculator:()=>closes++};
 a.window.cafeSetup.open();assert.equal(closes,1);assert.equal(a.window.cafeSetup.snapshot().money.sales,30000);
 a.window.cafeSetup.editHours(()=>{});assert.equal(closes,2);assert.equal(a.window.cafeSetup.snapshot().money.sales,30000);
});
test('review shows entered money, cents and included owner pay without mutating the financial baseline',()=>{
 const data=café();data.money={sales:30000.5,variable:9000.15,staffing:9000,ownerPay:1234.56,other:3000,rent:4000,extras:500,target:5000.75};data.ownerInStaffing=true;
 data.hours=data.hours.map((_,i)=>i<5?[true,420,900]:[false,null,null]);data.futureMode='unknown';data.otherGoal='<script>synthetic</script>';
 const before=JSON.stringify(data),profit=M.baseline(data).profit,a=app({data});a.window.cafeSetup.open();
 for(const amount of ['$30,000.50/month','$9,000.15/month','$9,000/month','$3,000/month','$4,000/month','$500/month','$5,000.75/month'])assert(a.shell.innerHTML.includes(amount),amount);
 assert(a.shell.innerHTML.includes('Included in staffing'));assert(!a.shell.innerHTML.includes('$1,234.56'));
 assert(a.shell.innerHTML.includes('30.0% · derived'));assert(a.shell.innerHTML.includes('07:00–15:00'));assert(a.shell.innerHTML.includes('Closed'));
 assert(a.shell.innerHTML.includes('Unknown · using current café hours for now'));assert(a.shell.innerHTML.includes('&lt;script&gt;synthetic&lt;/script&gt;'));assert(!a.shell.innerHTML.includes('<script>synthetic</script>'));
 assert(a.shell.innerHTML.includes('not assessed'));assert.equal(JSON.stringify(a.window.cafeSetup.snapshot()),before);assert.equal(M.baseline(a.window.cafeSetup.snapshot()).profit,profit);
});
test('review distinguishes zero, unknown and separate owner pay; explicit future hours stay distinct',()=>{
 const data=café();data.ownerInStaffing=false;data.money.ownerPay=0;data.money.rent=0;data.money.extras=null;data.futureMode='different';data.hours[0]=[true,420,900];data.futureHours[0]=[true,600,1080];
 data.goals=['space'];data.space={area:0,kitchen:true,restroom:false,stepFree:true};
 const a=app({data});a.window.cafeSetup.open();
 assert.match(a.shell.innerHTML,/<dt>Your own pay<\/dt><dd>\$0\/month<\/dd>/);assert.match(a.shell.innerHTML,/<dt>Current base rent<\/dt><dd>\$0\/month<\/dd>/);assert.match(a.shell.innerHTML,/<dt>Current occupancy extras<\/dt><dd>Unknown<\/dd>/);
 assert(a.shell.innerHTML.includes('07:00–15:00'));assert(a.shell.innerHTML.includes('10:00–18:00'));assert(a.shell.innerHTML.includes('Different hours'));assert(a.shell.innerHTML.includes('0 sq ft'));assert(a.shell.innerHTML.includes('Not selected'));
 assert.equal(a.window.cafeSetup.snapshot().ownerInStaffing,false);assert.equal(a.window.cafeSetup.snapshot().futureMode,'different');
});
test('legacy combined-cost warning stays on review and is not silently allocated or counted twice',async()=>{
 const legacy={transactions:2000,ticket:8,labor:7000,rent:4000,costs:4567.89};
 const a=app({data:café(),savedScope:'one',dataset:{scope:'one',owner:'owner',profileFigures:'enabled'},fetcher:async()=>({ok:true,status:200,json:async()=>({scenario:legacy})})});
 a.action('load');await tick();
 assert(a.shell.innerHTML.includes('Existing combined non-rent costs: $4,567.89'));assert(a.shell.innerHTML.includes('Split this between variable and other operating costs yourself'));
 assert(a.shell.innerHTML.includes('Older calculator figures opened'));assert.equal(a.window.cafeSetup.snapshot().money.variable,null);assert.equal(a.window.cafeSetup.snapshot().money.other,null);assert.equal(M.baseline(a.window.cafeSetup.snapshot()).profit,null);
});
test('an unknown legacy combined cost stays Unknown in review rather than displaying a zero',async()=>{
 const a=app({data:café(),savedScope:'one',dataset:{scope:'one',owner:'owner',profileFigures:'enabled'},fetcher:async()=>({ok:true,status:200,json:async()=>({scenario:{transactions:2000,ticket:8,labor:7000,rent:4000,costs:null}})})});
 a.action('load');await tick();assert(a.shell.innerHTML.includes('Existing combined non-rent costs: Unknown'));assert(!a.shell.innerHTML.includes('Existing combined non-rent costs: $0'));assert.equal(a.window.cafeSetup.snapshot().money.variable,null);assert.equal(a.window.cafeSetup.snapshot().money.other,null);
});

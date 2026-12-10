const {test}=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const model=require('../../prototype/cafe-confirmation-model.js'),tick=()=>new Promise(r=>setImmediate(r));
function app(fetcher,{personal=true,guest=false}={}){
 const handlers={},status={textContent:''},cafe={name:'Synthetic café',source:'overture',class:'review',kind:'ambiguous'},block={id:'block',name:'Street',bounds:['A','B'],cafe:{status:'unclear',cafes:[cafe]}},ctx={window:{areaExplorer:{captureViewport(){},refresh(){}}},document:{documentElement:{dataset:personal?{scope:'one',owner:guest?'guest':'owner'}:{}},addEventListener(n,f){handlers[n]=f},getElementById:()=>status},cafeConfirmationModel:model,cafeModel:{block:()=>block},esc:String,AbortController,setTimeout,clearTimeout,Date,confirm:()=>true,fetch:fetcher};vm.createContext(ctx);vm.runInContext(fs.readFileSync('prototype/cafe-confirmations.js','utf8'),ctx);
 const click=undo=>handlers.click({target:{closest:()=>({dataset:{cafeBlock:'block',cafeKey:model.key(cafe)},hasAttribute:k=>k===(undo?'data-cafe-undo':'data-cafe-confirm')})}});
 return {ctx,api:ctx.window.cafeConfirmations,cafe,block,status,click,retry:()=>handlers.click({target:{closest:()=>({hasAttribute:k=>k==='data-cafe-reload'})}})};
}
test('confirmation appears only after successful persistence and shared reload; failed saves stay retryable',async()=>{
 let saved=false;const requests=[];const a=app(async(_,o)=>{requests.push(o);if(o.method==='PUT'){saved=true;return {ok:true}}return {ok:true,json:async()=>saved?[{block_id:'block',cafe_key:'overture|Synthetic café',confirmed_at:'2026-12-10T12:00:00Z'}]:[]};});
 await tick();assert(!a.api.hasBlock('block'));a.click();await tick();assert(a.api.hasBlock('block'));assert(a.api.controls(a.block,a.cafe).includes('User-confirmed café on this block'));assert.equal(requests[1].headers['X-Preview-Scope'],'one');assert.deepEqual(JSON.parse(requests[1].body),{block_id:'block',cafe_key:'overture|Synthetic café'});
 const fail=app(async(_,o)=>o.method==='GET'?{ok:true,json:async()=>[]}:{ok:false,status:503});await tick();fail.click();await tick();assert(!fail.api.hasBlock('block'));assert(fail.status.textContent.includes('unavailable'));assert(!fail.api.controls(fail.block,fail.cafe).includes(' disabled'));
});
test('unsigned preview cannot submit; late reads after logout cannot restore shared state',async()=>{
 let calls=0;const local=app(async()=>{calls++;return {ok:true,json:async()=>[]};},{personal:false});await tick();local.click();await tick();assert.equal(calls,1);assert(!local.api.controls(local.block,local.cafe).includes('data-cafe-confirm '));
 let finish;const a=app(()=>new Promise(r=>finish=r));a.ctx.window.endCafeSetupSession();finish({ok:true,json:async()=>[{block_id:'block',cafe_key:'overture|Synthetic café',confirmed_at:'2026-12-10T12:00:00Z'}]});await tick();assert(!a.api.hasBlock('block'));
});

test('older shared snapshots cannot erase a confirmation saved while initial lookup was pending',async()=>{
 let finish;let calls=0;const a=app(async(_,o)=>{
  if(o.method==='PUT')return {ok:true};
  if(++calls===1)return new Promise(r=>finish=r);
  return {ok:true,json:async()=>[{block_id:'block',cafe_key:'overture|Synthetic café',confirmed_at:'2026-12-10T12:00:00Z'}]};
 });a.click();await tick();assert(a.api.hasBlock('block'));finish({ok:true,json:async()=>[]});await tick();assert(a.api.hasBlock('block'));
});
test('successful save followed by refresh failure exposes retry and preserves last-known facts',async()=>{
 let reads=0;const a=app(async(_,o)=>{
  if(o.method==='PUT')return {ok:true};reads++;if(reads===2)return {ok:false,status:503};
  return {ok:true,json:async()=>reads>2?[{block_id:'block',cafe_key:'overture|Synthetic café',confirmed_at:'2026-12-10T12:00:00Z'}]:[]};
 });await tick();a.click();await tick();assert(a.status.textContent.includes('Saved, but status'));assert(a.api.controls(a.block,a.cafe).includes('data-cafe-reload'));
 a.retry();await tick();assert(a.api.hasBlock('block'));assert(!a.api.controls(a.block,a.cafe).includes('data-cafe-reload'));assert(a.api.controls(a.block,a.cafe).includes('Shared status refreshed.'));
});

test('shared-preview guests get the implemented personal-account sign-in route',async()=>{
 const a=app(async()=>({ok:true,json:async()=>[]}),{guest:true});await tick();
 const html=a.api.controls(a.block,a.cafe);assert(html.includes('href="/account"'));assert(!html.includes('href="/profile"'));
});

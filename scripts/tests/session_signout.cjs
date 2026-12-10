const {test}=require('node:test'),assert=require('node:assert/strict');
const createHandler=require('../../prototype/session-signout.js');
const event=()=>({preventDefault(){this.prevented=true;}});
function harness(fetcher){const calls=[],state={cleared:0,busy:false,status:''};return {state,calls,submit:createHandler({fetcher:async(...args)=>{calls.push(args);return fetcher(...args);},onBusy:v=>state.busy=v,onStatus:v=>state.status=v,onConfirmed:()=>state.cleared++})};}
test('sign-out preserves entries until the server confirms; request is same-origin and bounded',async()=>{
 let resolve;const h=harness(()=>new Promise(r=>resolve=r)),e=event(),pending=h.submit(e);
 assert(e.prevented);assert(h.state.busy);assert.equal(h.state.cleared,0);assert.equal(h.calls.length,1);
 const [path,options]=h.calls[0];assert.equal(path,'/logout');assert.equal(options.method,'POST');assert.equal(options.credentials,'same-origin');assert.equal(options.redirect,'error');assert.equal(options.headers.Accept,'application/json');assert(options.signal instanceof AbortSignal);
 await h.submit(event());assert.equal(h.calls.length,1);
 resolve(new Response(null,{status:204}));await pending;assert.equal(h.state.cleared,1);assert.equal(h.state.busy,false);
});
test('failed, unexpected and interrupted sign-out leaves entries intact and supports retry',async()=>{
 for(const failure of [403,503,200,'network','abort']){
  let fail=true;const h=harness(async()=>{if(!fail)return new Response(null,{status:204});if(typeof failure==='number')return new Response('',{status:failure});throw Error(failure);});
  await h.submit(event());assert.equal(h.state.cleared,0,String(failure));assert.equal(h.state.busy,false);assert.match(h.state.status,/Could not sign out/);
  fail=false;await h.submit(event());assert.equal(h.state.cleared,1);assert.equal(h.calls.length,2);
 }
});

test('a stalled request times out without clearing the workspace',async()=>{
 let cleared=0,status='';const submit=createHandler({timeout:5,fetcher:(_url,{signal})=>new Promise((resolve,reject)=>signal.addEventListener('abort',()=>reject(Error('timeout')))),onBusy(){},onStatus:text=>status=text,onConfirmed:()=>cleared++});
 await submit(event());assert.equal(cleared,0);assert.match(status,/Could not sign out/);
});

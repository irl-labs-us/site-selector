const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const handlers={},calls=[];
const document={addEventListener:(k,v)=>handlers[k]=v,dispatchEvent:()=>{},querySelectorAll:()=>[]};
let parcel={address:'465 PACIFIC STREET',bbl:'3001857504',block:185,lot:7504,longitude:-73.98,latitude:40.68};
const alternate={properties:{name:'474 ATLANTIC AVENUE',borough:'Brooklyn',addendum:{pad:{bbl:'3001857504'}}}};
const ctx={window:{},document,URL,Intl,setTimeout,clearTimeout,AbortController,CustomEvent:class {},fetch:async url=>{
  calls.push(url);
  if(url.host==='geosearch.planninglabs.nyc')return {ok:true,json:async()=>({features:[alternate]})};
  if(url.pathname.includes('64uk-42ks'))return {ok:true,json:async()=>url.searchParams.get('$where').includes('bbl')?[parcel]:[]};
  if(url.pathname.includes('w9ak-ipjd'))return {ok:false,status:503};
  return {ok:true,json:async()=>[]};
}};
vm.runInNewContext(fs.readFileSync(require('node:path').join(__dirname,'../../prototype/property-evidence.js'),'utf8'),ctx);
const l={id:'temporary',address:'474 Atlantic Ave',capture:{pin:[-73.98,40.68]}};
const draw=()=>ctx.window.propertyEvidencePanel(l);
let input=l.address;
const node={dataset:{propertyEvidence:l.id},querySelector:()=>({value:input,focus(){}})};
const click=confirm=>handlers.click({target:{closest:s=>({'[data-property-evidence]':node,'[data-property-search]':!confirm,'[data-confirm-alternate]':confirm&&{dataset:{confirmAlternate:'0'}}})[s]}});
(async()=>{
  assert.match(draw(),/474 Atlantic Ave/);assert.equal(calls.length,0);
  await click(false);assert.equal(calls.length,3);
  assert.match(draw(),/Use this city parcel/);assert.equal(ctx.window.propertyEvidencePin(l),null);
  await click(true);assert.equal(calls.length,9);assert.match(draw(),/465 PACIFIC STREET/);assert.match(draw(),/474 Atlantic Ave/);assert.match(draw(),/1 of five record collections unavailable/);assert.match(draw(),/No matching records/);
  input='3001857504';calls.length=0;await click(false);assert.equal(calls.length,7);assert.equal(calls.filter(u=>u.host.includes('geosearch')).length,0);
  console.log('Verified local render, reviewed address fallback, BBL lookup and independently failing record source.');
})().catch(e=>{console.error(e);process.exit(1)});

// Exercise the owner click boundary with simulated public-service responses.
async function recoveryCase(sequence){
  const listeners={},requests=[],timers=new Map(),delays=[];
  let timerId=0;
  const page={addEventListener:(k,v)=>listeners[k]=v,dispatchEvent(){},querySelectorAll:()=>[]};
  const context={window:{},document:page,URL,Intl,AbortController,CustomEvent:class {},
    setTimeout:(fn,ms)=>{delays.push(ms);const id=++timerId;if(ms===750)queueMicrotask(fn);else timers.set(id,fn);return id},
    clearTimeout:id=>timers.delete(id),
    fetch:async(url,options)=>{
      requests.push({url,options});
      const next=sequence.shift();
      if(next instanceof Error)throw next;
      if(next==='timeout'){
        [...timers.values()].forEach(fn=>fn());
        assert.equal(options.signal.aborted,true);
        throw Object.assign(new Error('aborted'),{name:'AbortError'});
      }
      const status=next??200;
      return {ok:status===200,status,body:{cancel:async()=>{}},json:async()=>status==='malformed'?{}:url.pathname.includes('64uk-42ks')?[{...parcel,address:'5205 5 AVENUE'}]:[]};
    }
  };
  vm.runInNewContext(fs.readFileSync(require('node:path').join(__dirname,'../../prototype/property-evidence.js'),'utf8'),context);
  const lead={id:'recovery',address:'5205 5 Avenue'};
  const draw=()=>context.window.propertyEvidencePanel(lead);
  const node={dataset:{propertyEvidence:lead.id},querySelector:()=>({value:lead.address})};
  const click=()=>listeners.click({target:{closest:s=>({'[data-property-evidence]':node,'[data-property-search]':{}})[s]}});
  draw();assert.equal(requests.length,0);
  await click();assert.equal(timers.size,0,'deadline timers cleared');
  assert.match(draw(),/value="5205 5 Avenue"/,'address preserved');
  assert.doesNotMatch(draw(),/data-property-search disabled/,'manual retry available');
  return {draw,click,requests,delays};
}
(async()=>{
  for(const status of [502,503,504]){
    const recovered=await recoveryCase([status,200]);
    assert.match(recovered.draw(),/Five record collections responded/);
    assert.equal(recovered.requests.length,7);
    assert.equal(recovered.requests[0].options.signal,recovered.requests[1].options.signal,'one shared deadline across retry');
    assert.equal(recovered.delays.filter(ms=>ms===750).length,1);
    assert.equal(String(recovered.requests[0].url),String(recovered.requests[1].url));
  }
  const down=await recoveryCase([503,503]);
  assert.equal(down.requests.length,2);
  assert.match(down.draw(),/temporarily unavailable \(HTTP 503\).*Try the lookup again shortly/);
  assert.doesNotMatch(down.draw(),/No Brooklyn parcel matched|No matching records/);
  await down.click();assert.match(down.draw(),/Five record collections responded/,'explicit retry recovers');
  for(const status of [400,403,404,429]){
    const rejected=await recoveryCase([status]);
    assert.equal(rejected.requests.length,1,'permanent and rate-limit errors not retried');
    assert.match(rejected.draw(),new RegExp('HTTP '+status));
  }
  const timeout=await recoveryCase(['timeout']);
  assert.match(timeout.draw(),/took too long to respond.*Try again/);assert.equal(timeout.requests.length,1);
  const network=await recoveryCase([new TypeError('Failed to fetch')]);
  assert.match(network.draw(),/Check your connection/);assert.equal(network.requests.length,1);
  console.log('Verified simulated 502/503/504 recovery, persistent outage, manual retry, HTTP errors, shared deadline, timeout and network failure.');
})().catch(e=>{console.error(e);process.exitCode=1});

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
  await click(true);assert.equal(calls.length,8);assert.match(draw(),/465 PACIFIC STREET/);assert.match(draw(),/474 Atlantic Ave/);assert.match(draw(),/1 of five record collections unavailable/);assert.match(draw(),/No matching records/);
  input='3001857504';calls.length=0;await click(false);assert.equal(calls.length,6);assert.equal(calls.filter(u=>u.host.includes('geosearch')).length,0);
  console.log('Verified local render, reviewed address fallback, BBL lookup and independently failing record source.');
})().catch(e=>{console.error(e);process.exit(1)});

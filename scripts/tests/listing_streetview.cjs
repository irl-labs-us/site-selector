// Synthetic provider responses exercise the real listing-detail and snapshot code.
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs');
const base=process.env.EXPLORER_URL||'http://127.0.0.1:8977';
const output=process.env.STREETVIEW_OUTPUT||'/private/tmp/ss-streetview-controlled';
fs.mkdirSync(output,{recursive:true});
const png=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jG2kAAAAASUVORK5CYII=','base64');
(async()=>{
 const browser=await chromium.launch({channel:'chrome'}),results=[];
 try{
  for(const [device,width,height] of [['phone',402,874],['desktop',1280,900]]){
   const context=await browser.newContext({viewport:{width,height}}),page=await context.newPage();
   let mode='ok',held=null,release=null;const errors=[];
   page.on('pageerror',e=>errors.push(e.message));
   await context.route(/^https:/,async route=>{
    const u=new URL(route.request().url());
    if(u.pathname==='/maps/api/streetview/metadata'){
     const currentMode=mode;mode='ok';
     if(currentMode==='hold')await new Promise(resolve=>{release=resolve;held=true;});
     const [lat,lng]=u.searchParams.get('location').split(',').map(Number);
     return route.fulfill({json:currentMode==='missing'?{status:'ZERO_RESULTS'}:{status:'OK',pano_id:currentMode==='hold'?'old-panorama':'current-panorama',location:{lat,lng},date:'2026-09'}}).catch(()=>{});
    }
    if(u.pathname==='/maps/api/streetview')return route.fulfill({contentType:'image/png',body:png});
    return route.abort();
   });
   await page.goto(base);
   await page.evaluate(()=>{window.siteGoogleMapsKey='synthetic-test-key';window.siteGoogleMapsEnabled=true;window.google={maps:{places:{}}};
    const street=radiusStreets.find(s=>s.slice(3,7).some(Boolean)),a=street[7][0],b=street[7][1];
    const pin=[(a[0]+b[0])/2+.0001,(a[1]+b[1])/2+.0001];
    const record={address:'Synthetic test frontage',unit:'Suite',areaId:'360470009002',pin,precision:'address',evidenceType:'advertised',sourceUrl:'https://example.test/offer',observedOn:'2026-11-29',checkedOn:'2026-11-29',recheckOn:'2026-12-13',monthly:4000,sf:900};
    curatedStorefronts.active=()=>[{...record,id:'fixture-a'},{...record,id:'fixture-b'}];
   });
   await page.addScriptTag({path:path.resolve(__dirname,'../../prototype/google-locations.js')});
   const open=(id,history=true)=>page.evaluate(({id,history})=>areaExplorer.openListing('shared-'+id,history),{id,history});
   const loaded=()=>page.waitForFunction(()=>{const p=document.querySelector('.listing-detail-snapshot .google-streetview'),i=p?.querySelector('img');return i?.complete&&i.naturalWidth>0&&p.querySelector('button').hidden;});
   await open('fixture-a');await loaded();
   assert(await page.locator('.listing-detail-snapshot').evaluate(host=>{
    const title=host.closest('.listing-detail').querySelector('#listing-title');
    // Dated inventory provenance may sit between the summary and image.
    return !!(title.compareDocumentPosition(host)&Node.DOCUMENT_POSITION_FOLLOWING)&&host.nextElementSibling.classList.contains('listing-lease-terms');
   }));
   results.push(device+': first image auto-loads below summary');
   await open('fixture-b',false);await loaded();
   assert.equal(await page.locator('.google-streetview').count(),1);
   assert.equal(await page.locator('.google-streetview').getAttribute('data-listing-id'),'shared-fixture-b');
   results.push(device+': switching listing replaces image');
   await page.getByRole('button',{name:'← Back to map and results',exact:true}).click();
   await page.waitForFunction(()=>view==='Discovery'&&document.querySelector('.radius-card'));
   results.push(device+': direct detail switch preserves the map parent on Back');
   mode='missing';await open('fixture-a');
   await page.getByRole('button',{name:'Try Street View again',exact:true}).waitFor();
   assert.equal(await page.locator('.google-streetview img').count(),0);
   await page.getByRole('button',{name:'Try Street View again',exact:true}).click();await loaded();
   results.push(device+': unavailable imagery retains working retry');
   mode='hold';held=null;await open('fixture-a');
   await page.waitForFunction(()=>document.querySelector('.google-streetview [role=status]').textContent.includes('Looking for outdoor'));
   const deadline=Date.now()+5000;
   while(!held){assert(Date.now()<deadline,'Delayed metadata fixture reached');await new Promise(resolve=>setTimeout(resolve,10));}
   await open('fixture-b');await loaded();release();
   assert.equal(await page.locator('.google-streetview').getAttribute('data-listing-id'),'shared-fixture-b');
   assert(!(await page.locator('.google-streetview img').getAttribute('src')).includes('old-panorama'));
   results.push(device+': late prior response cannot replace selected image');
   await page.locator('.listing-detail').screenshot({path:output+'/'+device+'.png'});
   assert.deepEqual(errors,[]);assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
   await context.close();
  }
 }finally{await browser.close();}
 fs.writeFileSync(output+'/results.json',JSON.stringify(results,null,2));console.log(JSON.stringify({passed:results},null,2));
})().catch(e=>{console.error(e);process.exitCode=1;});

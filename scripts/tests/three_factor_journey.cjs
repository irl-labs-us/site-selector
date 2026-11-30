// Local browser regression for the owner-approved profile, saved migration and context.
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const assert=require('node:assert/strict');
const base=process.env.EXPLORER_URL||'http://127.0.0.1:8991';
(async()=>{
 const browser=await chromium.launch({channel:'chrome'});
 try{for(const [name,width,height] of [['phone',390,844],['tablet',768,1024],['laptop',1280,900]]){
  const context=await browser.newContext({viewport:{width,height}});
  await context.route(/^https:/,route=>route.abort());
  const page=await context.newPage();page.setDefaultTimeout(7000);
  const errors=[];page.on('pageerror',error=>errors.push(error.message));
  const button=name=>page.getByRole('button',{name,exact:true});
  async function ready(){await page.locator('#explorer-toolbar').waitFor();}
  async function filters(){await button('Filters & priorities').click();if(width<=650)await button('Priorities').click();}
  async function state(){return page.evaluate(()=>areaExplorer.snapshot());}
  await page.goto(base);await ready();
  let current=await state();
  assert.equal(current.radius.weights.traffic,60);assert.equal(current.radius.weights.wealth,20);assert.equal(current.radius.weights.cafes,20);
  assert.equal(current.radius.cafePreference,'more');assert.equal(current.radius.requireCommercial,false);
  const ranking=await page.evaluate(()=>rankRadiusBlocks([-73.95,40.65],10).recommendations.map(r=>[r.geoid,r.score]));
  assert.equal(ranking.length,1971);assert.equal(ranking[0][0],'360470553001');assert.equal(ranking[1][0],'360470009001');
  assert(Math.abs(ranking[1][1]-98.73263406659655)<1e-9);
  await filters();
  assert.equal(await page.locator('#filter-fields [data-weight]').count(),3);
  assert.equal(await page.locator('#require-commercial').count(),0);
  assert.equal(await page.locator('[name="cafes"][value="more"]').isChecked(),true);
  await page.locator('#weight-traffic').fill('50');await page.locator('#weight-traffic').dispatchEvent('input');
  await button('Show blocks').click();
  current=await state();assert.equal(current.radius.weights.traffic,50);assert.equal(current.radius.weights.cafes,25);
  await page.reload();await ready();assert.equal((await state()).radius.weights.traffic,50);
  // Explicit new-profile direction choices remain editable and persist.
  await filters();await page.locator('[name="cafes"][value="fewer"]').check();await button('Show blocks').click();
  await page.reload();await ready();assert.equal((await state()).radius.cafePreference,'fewer');
  // Legacy reload preserves search scope, retires old priorities, and explains the reset.
  await page.evaluate(()=>{
    const storageKey=key+'-exploration-v1',saved=JSON.parse(localStorage.getItem(storageKey));
    saved.radius.weights={traffic:10,wealth:10,cafes:10,rent:70};
    delete saved.radius.compositeProfileVersion;saved.radius.requireCommercial=true;saved.radius.cafePreference='fewer';
    saved.radius.day='weekend';saved.radius.miles=1.2;localStorage.setItem(storageKey,JSON.stringify(saved));
    history.replaceState(null,''); // Isolate localStorage restoration from an existing navigation snapshot.
  });
  await page.reload();await ready();current=await state();
  assert.equal(current.radius.weights.traffic,60);assert.equal(current.radius.weights.rent,0);
  assert.equal(current.radius.cafePreference,'more');assert.equal(current.radius.requireCommercial,false);
  assert.equal(current.radius.day,'weekend');assert.equal(current.radius.miles,1.2);
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  assert(await page.locator('.filter-context').getByText('Your previous scoring settings were replaced', {exact:false}).isVisible());
  await filters();await button('Reset').click();await button('Show blocks').click();
  current=await state();assert.equal(current.radius.cafePreference,'more');assert.equal(current.radius.requireCommercial,false);
  assert.equal(current.radius.day,'weekday');assert.equal(current.radius.weights.traffic,60);
  const map=await page.evaluate(()=>({controls:document.querySelectorAll('[data-map-weight]').length,html:componentSwitches()}));
  assert.equal(map.controls,3);assert(!map.html.includes('data-component="rent"'));assert(!map.html.includes('data-component="transit"'));
  // Compare shows only three scored factors plus two explicitly unscored context rows.
  await page.evaluate(()=>{
    blockComparison.selections=radiusSearch.result.recommendations.slice(0,2).map(r=>({id:r.id,geoid:r.geoid,label:r.name,pin:r.pin}));
    showBlockComparison();
  });
  assert.equal(await page.locator('#block-comparison-dialog tbody tr').count(),6);
  assert.equal(await page.locator('#block-comparison-dialog').getByText('Context only',{exact:true}).count(),2);
  await page.getByRole('button',{name:'Close block comparison',exact:true}).click();
  await filters();
  for(const key of ['traffic','wealth','cafes'])await page.locator('[data-filter-component="'+key+'"]').uncheck();
  await button('Show blocks').click();await page.reload();await ready();
  assert.equal(Object.values((await state()).radius.weights).reduce((a,b)=>a+b,0),0);
  assert(await page.evaluate(()=>radiusSearch.result.recommendations.every(r=>r.score===null)));
  await filters();await page.locator('[data-filter-component="traffic"]').check();await button('Show blocks').click();
  assert.equal((await state()).radius.weights.traffic,100);
  // Old history state must not resurrect removed priorities or the retail screen.
  await page.evaluate(()=>{
    const legacy=areaExplorer.snapshot();delete legacy.radius.compositeProfileVersion;
    legacy.radius.weights={rent:100};legacy.radius.requireCommercial=true;legacy.radius.cafePreference='fewer';
    history.pushState({siteSelector:legacy},'');window.dispatchEvent(new PopStateEvent('popstate',{state:history.state}));
  });
  current=await state();assert.equal(current.radius.weights.traffic,60);assert.equal(current.radius.weights.rent,0);
  assert.equal(current.radius.cafePreference,'more');assert.equal(current.radius.requireCommercial,false);
  assert.deepEqual(errors,[]);assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  console.log('PASS',name,'defaults/ranks, three controls, custom reload, legacy reload/history, reset and subway/rent context');
  await context.close();
 }}finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});

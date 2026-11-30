// Synthetic research fixtures; real Google verification is recorded separately.
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const assert=require('node:assert/strict');
const base=process.env.EXPLORER_URL||'http://127.0.0.1:8994';
const row={id:'synthetic-research',address:'199 Atlantic Avenue',unit:'Synthetic suite',neighborhood:'Brooklyn',checkedOn:'2026-11-30',recheckOn:'2026-12-14',needsRecheck:false,sources:[],facts:[],location:{pin:[-73.992,40.689],precision:'parcel'}};
(async()=>{
 const browser=await chromium.launch({channel:'chrome'});
 try{
  for(const [width,height] of [[390,844],[1280,900]]){
   const context=await browser.newContext({viewport:{width,height}});
   await context.route(/^https:/,route=>route.abort());
   await context.route('**/api/local-research',route=>route.fulfill({json:{records:[row,{...row,id:'synthetic-unplaced',location:{pin:null}}]}}));
   const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
   await page.goto(base);await page.evaluate(()=>localResearch.ready);
   assert.equal(await page.getByText('Your previous scoring settings were replaced',{exact:false}).count(),0);
   for(const view of ['Discovery','Listing leads']){
    await page.evaluate(view=>navigate(view),view);
    const show=page.getByRole('button',{name:'Show results',exact:true});if(await show.isVisible())await show.click();
    const controls=page.locator('.explorer-listings #local-research-controls');
    assert.equal(await controls.count(),1,'Research controls belong inside queue');
    assert((await controls.innerText()).includes('1 mapped unit leads · 1 unplaced'));
    await controls.locator('#show-local-research').uncheck();assert.equal(await page.locator('.local-research-pin').count(),0);
    await controls.locator('#show-local-research').check();assert((await page.locator('.local-research-pin').count())>0);
    await controls.locator('[data-zoom-research]').click();
    assert(await page.locator('#browse-map').isVisible(),'Zoom reveals map on phone');
    if(await show.isVisible())await show.click();
    await controls.locator('summary').click();assert.equal(await controls.locator('[data-open-research]').count(),2);
    await controls.locator('[data-open-research=synthetic-research]').click();
    assert(await page.locator('.local-research-preview').isVisible(),'Unit details must be visible');
    await page.locator('[data-close-research]').click();
    if(await show.isVisible())await show.click();
    await controls.locator('summary').click();
    await controls.locator('[data-open-research=synthetic-unplaced]').click();
    assert(await page.locator('.local-research-preview').isVisible(),'Unplaced unit details must be visible');
    await page.locator('[data-close-research]').click();
    if(await show.isVisible())await show.click();
    await page.evaluate(()=>render());assert.equal(await page.locator('.explorer-listings #local-research-controls').count(),1);
   }
   assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
   await page.locator('#local-research-controls').screenshot({path:'/private/tmp/ss-queue-controls-'+width+'.png'});
   await page.evaluate(()=>navigate('Shortlist'));assert.equal(await page.locator('#local-research-controls').isVisible(),false);
   assert.deepEqual(errors,[]);await context.close();
  }
  console.log('PASS phone/desktop queue placement, migration notice removal, map toggle, zoom, units, rerender, navigation and viewport fit (synthetic research).');
 }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});

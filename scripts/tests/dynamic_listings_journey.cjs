// Synthetic boundary cases stay in the test browser, never the shared inventory.
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const assert=require('node:assert/strict'),fs=require('node:fs');
const base=process.env.EXPLORER_URL||'http://127.0.0.1:8983',output=process.env.EXPLORER_OUTPUT||'/private/tmp/ss-dynamic-listings';
fs.mkdirSync(output,{recursive:true});
(async()=>{
  const browser=await chromium.launch({channel:'chrome'}),results=[];
  try{
    for(const [device,width,height] of [['phone',402,874],['tablet',768,1024],['desktop',1280,900]]){
      const context=await browser.newContext({viewport:{width,height},hasTouch:device==='phone',acceptDownloads:true});
      await context.route(/^https:/,route=>route.abort());
      const page=await context.newPage();page.setDefaultTimeout(6000);
      let errors=[];page.on('pageerror',error=>errors.push(error.message));
      const button=name=>page.getByRole('button',{name,exact:true});
      async function fresh(){
        await page.goto(base);await page.evaluate(()=>{localStorage.clear();sessionStorage.clear();history.replaceState({},'');});await page.reload();
        await page.locator('#explorer-toolbar').waitFor();errors=[];
      }
      async function leads(){await page.locator('.scout-tabs [data-show-listing-leads]').click();if(width<=650&&await button('Show map').isVisible())await button('Show map').click();}
      async function fixture(){
        await page.evaluate(()=>{
          const seed={id:'synthetic-a',address:'Synthetic test frontage',unit:'Suite A',areaId:'360470009002',pin:[-73.98,40.685],precision:'address',
            evidenceType:'advertised',sourceUrl:'https://example.test/offer',observedOn:'2026-11-29',checkedOn:'2026-11-29',recheckOn:'2026-12-13',monthly:4000,sf:900};
          curatedStorefronts.active=()=>[seed,{...seed,id:'synthetic-b',unit:'Suite B',monthly:null,sf:null,pin:[-73.981,40.685]},
            {...seed,id:'synthetic-outside',unit:'Suite C',pin:[-73.94,40.71]}];
          render();
        });
      }
      async function test(name,fn){
        if(process.env.DYNAMIC_CASE&&!name.includes(process.env.DYNAMIC_CASE))return;
        await fresh();try{await fn();assert.deepEqual(errors,[]);assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'Horizontal overflow');results.push({device,name,outcome:'passed'});}
        catch(error){results.push({device,name,outcome:'failed',failure:error.message});await page.screenshot({path:output+'/'+device+'-failure.png'});}
        fs.writeFileSync(output+'/results.json',JSON.stringify(results,null,2));
      }
      await test('Visible boundaries replace radius and map/list state survives filtering',async()=>{
        await fixture();await leads();
        await page.evaluate(()=>browseMap.setView([40.685,-73.98],16,{animate:false}));
        await page.locator('#search-map-area').click();
        const query=await page.evaluate(()=>areaExplorer.listingQuery());assert.equal(query.geometry.type,'bounds');
        const ids=await page.evaluate(()=>areaExplorer.matchingListings().map(item=>item.id));
        assert(ids.includes('shared-synthetic-a'));assert(ids.includes('shared-synthetic-b'));assert(!ids.includes('shared-synthetic-outside'));
        const before=await page.evaluate(()=>({center:[browseMap.getCenter().lng,browseMap.getCenter().lat],zoom:browseMap.getZoom(),geometry:areaExplorer.listingQuery().geometry}));
        await button('Filters & priorities').click();
        await page.locator('[data-explorer-filter=maxRent]').fill('4500');
        await page.locator('[data-listing-unknown=rent]').uncheck();await page.locator('#listing-evidence').selectOption('advertised');
        await button('Show blocks').click();
        assert.deepEqual(await page.evaluate(()=>areaExplorer.matchingListings().map(item=>item.id)),['shared-synthetic-a']);
        const after=await page.evaluate(()=>({center:[browseMap.getCenter().lng,browseMap.getCenter().lat],zoom:browseMap.getZoom(),geometry:areaExplorer.listingQuery().geometry}));
        assert.equal(after.zoom,before.zoom);assert.deepEqual(after.geometry,before.geometry);
        const centerShift=await page.evaluate(({before,after})=>{
          const a=browseMap.latLngToContainerPoint([before[1],before[0]]),b=browseMap.latLngToContainerPoint([after[1],after[0]]);
          return Math.hypot(a.x-b.x,a.y-b.y);
        },{before:before.center,after:after.center});
        assert(centerShift<=1,'Filter layout moved the viewport by more than one CSS pixel');
        assert.equal(await page.locator('.listing-pin button').count(),1);
        if(width<=650)await button('Show results').click();
        assert.equal(await page.locator('.explorer-listing').count(),1);
        if(await page.locator('.queue-source-summary').count())await page.locator('.queue-source-summary summary').click();
        assert((await page.locator('.explorer-listings').innerText()).includes('1 shared offers'));
        await page.reload();assert.deepEqual(await page.evaluate(()=>areaExplorer.listingQuery().geometry),before.geometry);
      });
      await test('In-area units without matching block measurements keep one consistent count',async()=>{
        await fixture();await leads();
        await button('Filters & priorities').click();await page.locator('#listing-evidence').selectOption('advertised');await button('Show blocks').click();
        await page.evaluate(()=>{
          const item={...curatedStorefronts.active()[0],areaId:'360470999999'};curatedStorefronts.active=()=>[item];
          radiusSearch.result.blocks=[];radiusSearch.result.recommendations=[];areaExplorer.afterRender();
        });
        assert.equal(await page.locator('.scout-tabs [data-show-listing-leads]').innerText(),'Listing leads (1)');
        if(width<=650)await button('Show results').click();
        assert.equal(await page.locator('.explorer-listing').count(),1);
      });
      await test('Coverage and example identity stay honest with no shared offers',async()=>{
        await leads();if(width<=650)await button('Show results').click();
        if(await page.locator('.queue-source-summary').count())await page.locator('.queue-source-summary summary').click();
        const text=await page.locator('.explorer-listings').innerText();
        assert(text.includes('0 shared offers'));assert(text.includes('Prototype research example'));
        await page.locator('.listing-coverage>summary').click();
        assert((await page.locator('.listing-coverage').innerText()).includes('partial street-search records'));
        assert.equal(await page.evaluate(()=>curatedStorefronts.active().length),0);
      });
      await test('Invalid area range stays editable; reset and cancel preserve applied filters',async()=>{
        await button('Filters & priorities').click();
        await page.locator('[data-explorer-filter=minArea]').fill('1000');await page.locator('[data-explorer-filter=maxArea]').fill('500');
        await button('Show blocks').click();assert(await page.locator('#filter-dialog').isVisible());
        assert((await page.locator('#listing-filter-error').innerText()).includes('Minimum area'));
        await page.locator('[data-explorer-filter=maxArea]').fill('1500');
        await page.locator('[data-listing-unknown=area]').uncheck();await button('Show blocks').click();
        assert.equal((await page.evaluate(()=>areaExplorer.listingQuery())).filters.includeUnknownArea,false);
        await button('Filters & priorities').click();await button('Reset').click();await page.keyboard.press('Escape');
        assert.equal((await page.evaluate(()=>areaExplorer.listingQuery())).filters.minArea,1000);
      });
      await test('Invalid saved search and outside-Brooklyn location recover without a blank screen',async()=>{
        await page.evaluate(()=>{
          const storageKey=key+'-exploration-v1',saved=JSON.parse(localStorage.getItem(storageKey));
          saved.settings.mapBounds={type:'bounds',west:0,east:1,south:0,north:1};localStorage.setItem(storageKey,JSON.stringify(saved));
          history.replaceState({},'');
        });
        await page.reload();await page.locator('#explorer-toolbar').waitFor();
        assert.equal((await page.evaluate(()=>areaExplorer.snapshot().settings)).mapBounds,null);
        await page.evaluate(()=>setAreaCenter({label:'Outside Brooklyn',pin:[0,0]}));
        await leads();if(width<=650)await button('Show results').click();
        assert.equal(await page.evaluate(()=>areaExplorer.matchingListings().length),0);
        // Optional research mode keeps unplaced leads in a separately labeled section;
        // none may be presented as a geographic match outside Brooklyn.
        const unplaced=page.locator('.unplaced-research-queue .explorer-listing');
        assert.equal(await page.locator('.explorer-listing').count(),await unplaced.count());
        assert.equal(await unplaced.locator('.research-queue-tag').count(),await unplaced.count());
        await button('Find more listings here').click();assert((await page.locator('#status').innerText()).includes('Brooklyn'));
      });
      await test('Merged reset controls include new listing filters and map bounds',async()=>{
        await leads();
        await page.evaluate(()=>browseMap.setView([40.685,-73.98],16,{animate:false}));
        await page.locator('#search-map-area').click();
        const bounds=await page.evaluate(()=>areaExplorer.listingQuery().geometry);
        await button('Filters & priorities').click();
        await page.locator('[data-explorer-filter=maxArea]').fill('1200');
        await page.locator('[data-listing-unknown=rent]').uncheck();
        await page.locator('[data-listing-unknown=area]').uncheck();
        await page.locator('#listing-evidence').selectOption('confirmed');
        await button('Show blocks').click();
        const filtered=await page.evaluate(()=>areaExplorer.listingQuery());
        async function reset(name){await page.locator('.search-reset>summary').click();await button(name).click();}
        await reset('Clear filters');
        let query=await page.evaluate(()=>areaExplorer.listingQuery());
        assert.deepEqual(query.geometry,bounds);assert.equal(query.filters.maxArea,null);
        assert.equal(query.filters.includeUnknownRent,true);assert.equal(query.filters.includeUnknownArea,true);assert.equal(query.filters.evidence,'any');
        await page.goBack();assert.deepEqual(await page.evaluate(()=>areaExplorer.listingQuery()),filtered);
        await reset('Clear area');query=await page.evaluate(()=>areaExplorer.listingQuery());
        assert.deepEqual(query.geometry,{type:'bounds',west:-74.06,south:40.54,east:-73.83,north:40.75});
        assert.deepEqual(query.filters,filtered.filters);
        await reset('Reset all');query=await page.evaluate(()=>areaExplorer.listingQuery());
        assert.equal(query.filters.maxArea,null);assert.equal(query.filters.evidence,'any');assert.equal(query.filters.includeUnknownRent,true);
      });
      await test('Request download preserves submitted geometry and excludes private data',async()=>{
        await leads();if(width<=650)await button('Show results').click();
        await button('Find more listings here').click();
        assert((await page.locator('#research-feedback').innerText()).includes('not been sent'));
        const downloadEvent=page.waitForEvent('download');await button('Download for handoff').click();const download=await downloadEvent;
        const data=JSON.parse(fs.readFileSync(await download.path(),'utf8'));
        assert.deepEqual(Object.keys(data).sort(),['preparedAt','query','version']);
        assert.deepEqual(Object.keys(data.query).sort(),['filters','geometry']);
        await button('Send research request').click();assert((await page.locator('#research-feedback').innerText()).includes('authenticated private preview'));
        await button('Close').click();
      });
      await test('Queued requests retain original intent; unavailable receiving leaves download',async()=>{
        await leads();if(width<=650)await button('Show results').click();
        await page.evaluate(()=>{document.documentElement.setAttribute('data-private-preview','');document.documentElement.dataset.owner='synthetic-owner';document.documentElement.dataset.scope='synthetic-scope';});
        let captured;
        await context.route('**/api/listing-research',async route=>{
          captured=JSON.parse(route.request().postData());await route.fulfill({status:201,contentType:'application/json',body:JSON.stringify({request:{id:'test',status:'queued'},duplicate:false})});
        });
        await button('Find more listings here').click();await button('Send research request').click();
        await page.getByText('Request saved to the private queue.',{exact:false}).waitFor();
        assert.equal(captured.geometry.type,'bounds');assert(!('owner' in captured));
        await button('Close').click();await context.unroute('**/api/listing-research');
        await context.route('**/api/listing-research',route=>route.fulfill({status:503,body:'Research receiving is unavailable. Your request has not been sent.'}));
        await button('Find more listings here').click();await button('Send research request').click();
        await page.getByText('Research receiving is unavailable.',{exact:false}).waitFor();assert(await button('Download for handoff').isVisible());
        await button('Close').click();await context.unroute('**/api/listing-research');
      });
      await test('Late request response cannot overwrite a newer dialog',async()=>{
        await leads();if(width<=650)await button('Show results').click();
        await page.evaluate(()=>{document.documentElement.setAttribute('data-private-preview','');document.documentElement.dataset.owner='synthetic-owner';});
        let held;
        await context.route('**/api/listing-research',route=>{held=route;});
        await button('Find more listings here').click();await button('Send research request').click();
        await page.waitForFunction(()=>document.querySelector('[data-research-send]').disabled);
        await button('Close').click();await button('Find more listings here').click();
        if(held)await held.fulfill({status:201,contentType:'application/json',body:JSON.stringify({request:{status:'queued'}})});
        await page.waitForTimeout(100);assert((await page.locator('#research-feedback').innerText()).includes('not been sent'));
        await button('Close').click();await context.unroute('**/api/listing-research');
      });
      await fresh();await leads();if(width<=650)await button('Show results').click();
      await page.screenshot({path:output+'/'+device+'-listings.png'});await button('Find more listings here').click();await page.screenshot({path:output+'/'+device+'-request.png'});
      await context.close();
    }
  }finally{await browser.close();}
  const failed=results.filter(row=>row.outcome==='failed');console.log(JSON.stringify({passed:results.length-failed.length,total:results.length,failed},null,2));if(failed.length)process.exitCode=1;
})().catch(error=>{console.error(error);process.exitCode=1;});

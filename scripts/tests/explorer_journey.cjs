// Run with a local preview and PLAYWRIGHT_MODULE when Playwright is outside this repository.
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const base=process.env.EXPLORER_URL||'http://127.0.0.1:8977';
const output=process.env.EXPLORER_OUTPUT||'/private/tmp/site-selector-explorer';
fs.mkdirSync(output,{recursive:true});
const results=[];
(async()=>{
  const browser=await chromium.launch({channel:'chrome'});
  try {
    for(const [device,width,height] of [['phone',390,844],['ipad',768,1024],['laptop',1280,900]]){
      const context=await browser.newContext({viewport:{width,height},hasTouch:device!=='laptop'});
      // Keep the recorded local data usable while testing remote-service failure recovery.
      await context.route(/^https:/,route=>route.abort());
      const page=await context.newPage();
      await page.clock.install();
      page.setDefaultTimeout(5000);
      let errors=[];
      page.on('pageerror',error=>errors.push(error.message));
      const button=name=>page.getByRole('button',{name,exact:true});
      async function tool(name){
        const menu=page.locator('.app-tools');
        if(!(await menu.getAttribute('open')) && !await button(name).isVisible())await menu.locator('summary').click();
        await button(name).click();
      }
      async function filterSavedBlocks(){
        await button('Filters & priorities').click();
        await page.locator('#filter-saved-blocks').check();
        await button('Show blocks').click();
      }
      async function estimateFirstBlock(){
        await page.locator('.radius-card .block-title').first().click();
        await button('Estimate rent here').click();
      }
      async function listingMap(){
        await list();
        await page.locator('.explorer-listings [data-explorer-listing]').first().click();
        await button('Explore block and listings').click();
        if(width<=650)await button('Show map').click();
      }
      async function fresh(){
        await page.goto(base);
        await page.evaluate(()=>{localStorage.clear();sessionStorage.clear();history.replaceState({},'');});
        await page.reload();
        await page.locator('#explorer-toolbar').waitFor();
        errors=[];
      }
      async function list(){
        if(width<=650 && await button('Show results').isVisible())await button('Show results').click();
      }
      async function test(name,run){
        if(process.env.EXPLORER_CASE&&!name.includes(process.env.EXPLORER_CASE))return;
        await fresh();
        const row={device,name};
        try {
          await run();
          assert.deepEqual(errors,[],'Unexpected browser error');
          assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'Horizontal page overflow');
          row.outcome='passed';
        } catch(error){row.outcome='failed';row.failure=error.message;}
        results.push(row);
        fs.writeFileSync(output+'/results.json',JSON.stringify(results,null,2));
      }
      await test('Multi-neighborhood search and reload',async()=>{
        await button('Explore an area Explore Brooklyn').click();
        await page.locator('#neighborhood-choices input[value="Park Slope"]').check();
        await page.locator('#neighborhood-choices input[value="Windsor Terrace"]').check();
        await button('Explore selected areas').click();
        assert((await page.locator('#choose-area').innerText()).includes('Park Slope + Windsor Terrace'));
        const count=await page.locator('.radius-card').count();
        assert(count>0);
        await page.reload();
        assert((await page.locator('#choose-area').innerText()).includes('Park Slope + Windsor Terrace'));
      });
      await test('Typed neighborhood search survives reload and listing history',async()=>{
        await button('Explore an area Explore Brooklyn').click();
        await page.locator('#area-query').fill('Park Slope');
        await page.locator('#location-search').evaluate(form=>form.requestSubmit());
        await page.locator('#location-dialog').waitFor({state:'hidden'});
        const center=await page.evaluate(()=>radiusSearch.center);
        assert(center&&center.label.includes('Park Slope'));
        await page.reload();
        assert.deepEqual(await page.evaluate(()=>radiusSearch.center),center);
        assert((await page.locator('#choose-area').innerText()).includes('Park Slope'));
        await list();
        await page.locator('.explorer-listings [data-explorer-listing]').first().click();
        await page.goBack();
        assert.deepEqual(await page.evaluate(()=>radiusSearch.center),center);
        assert((await page.locator('#choose-area').innerText()).includes('Park Slope'));
      });
      await test('History restores distinct searches and applied ranking configuration',async()=>{
        async function search(name){
          await page.locator('#choose-area').click();
          await page.locator('#area-query').fill(name);
          await page.locator('#location-search').evaluate(form=>form.requestSubmit());
          await page.locator('#location-dialog').waitFor({state:'hidden'});
        }
        await search('Park Slope');
        await button('Filters & priorities').click();
        await page.locator('.filter-scope-disclosure>summary').click();
        await page.locator('#area-radius').fill('1');await page.locator('#area-radius').dispatchEvent('input');
        await page.locator('[name="day"][value="weekend"]').check();
        if(width<=650)await button('Priorities').click();
        await page.locator('#cafe-weight-foot_traffic').fill('1.5');await page.locator('#cafe-weight-foot_traffic').dispatchEvent('input');
        await button('Show blocks').click();
        const original=await page.evaluate(()=>areaExplorer.snapshot().radius);
        const originalMap=await page.evaluate(()=>({center:browseMap.getCenter(),zoom:browseMap.getZoom()}));
        await button('Check an address').click();
        await search('Windsor Terrace');
        await button('Filters & priorities').click();
        if(width<=650)await button('Priorities').click();
        await page.locator('#cafe-weight-foot_traffic').fill('0.5');await page.locator('#cafe-weight-foot_traffic').dispatchEvent('input');
        await button('Show blocks').click();
        const second=await page.evaluate(()=>areaExplorer.snapshot().radius);
        await button('Saved places').click();
        await page.goBack();await page.goBack();
        assert.deepEqual(await page.evaluate(()=>areaExplorer.snapshot().radius),original);
        assert((await page.locator('#choose-area').innerText()).includes('Park Slope'));
        const restoredMap=await page.evaluate(()=>({center:browseMap.getCenter(),zoom:browseMap.getZoom()}));
        assert(Math.abs(restoredMap.center.lat-originalMap.center.lat)<0.00001);
        assert(Math.abs(restoredMap.center.lng-originalMap.center.lng)<0.00001);
        assert.equal(restoredMap.zoom,originalMap.zoom);
        await page.reload();
        assert.deepEqual(await page.evaluate(()=>areaExplorer.snapshot().radius),original);
        await page.goForward();
        assert.deepEqual(await page.evaluate(()=>areaExplorer.snapshot().radius),second);
        assert((await page.locator('#choose-area').innerText()).includes('Windsor Terrace'));
      });
      await test('Listing shortcut retains selected block and exposes filtered search alternatives',async()=>{
        await button('Explore an area Explore Brooklyn').click();
        assert(await page.getByRole('heading',{name:'Recommended Areas to Explore',exact:true}).isVisible());
        assert(await page.getByRole('heading',{name:'Select Multiple Neighborhoods',exact:true}).isVisible());
        await page.keyboard.press('Escape');
        await page.locator('[data-show-listing-leads]').click();
        const baseline=await page.locator('.explorer-listings [data-explorer-listing]').evaluateAll(nodes=>nodes.map(n=>n.dataset.explorerListing).sort());
        assert(baseline.length>0);
        await button('Blocks').click();
        const block=await page.locator('.radius-card [data-listings-block]').first().getAttribute('data-listings-block');
        await page.locator('.radius-card [data-listings-block]').first().click();
        assert.equal((await page.evaluate(()=>areaExplorer.snapshot().settings)).block,block);
        const selected=await page.locator('.explorer-listings [data-explorer-listing]').evaluateAll(nodes=>nodes.map(n=>n.dataset.explorerListing).sort());
        assert.deepEqual(selected,baseline,'Selecting a block hides other leads from the same search');
        const heading=await page.locator('#listing-leads-title').boundingBox();
        assert(heading.y>=0&&heading.y<height,'Listing results did not scroll into view');
        assert(await page.locator('.other-search-listings').isVisible());
        await page.locator('.other-search-listings [data-explorer-listing]').first().click();
        assert(await page.locator('#listing-title').isVisible());
        await page.goBack();
        assert.equal((await page.evaluate(()=>areaExplorer.snapshot().settings)).block,block);
        await button('Filters & priorities').click();
        await page.locator('[data-explorer-filter=maxRent]').fill('3000');
        await page.locator('[data-explorer-filter=minArea]').fill('800');
        await button('Show blocks').click();
        const filtered=await page.locator('.explorer-listings [data-explorer-listing]').evaluateAll(nodes=>nodes.map(n=>n.dataset.explorerListing).sort());
        assert(filtered.length>0&&filtered.length<baseline.length);
        await button('Blocks').click();
        await page.locator('.radius-card [data-listings-block]').first().click();
        assert.deepEqual(await page.locator('.explorer-listings [data-explorer-listing]').evaluateAll(nodes=>nodes.map(n=>n.dataset.explorerListing).sort()),filtered,'Alternative leads bypass listing limits');
        await button('Filters & priorities').click();
        await page.locator('[data-explorer-filter=minTraffic]').fill('999999');
        await button('Show blocks').click();
        assert.equal(await page.locator('.explorer-listings [data-explorer-listing]').count(),0,'Alternative leads bypass block requirements');
        assert((await page.locator('[data-show-listing-leads]').innerText()).includes('(0)'));
      });
      async function chooseSyntheticAreas(names,miles='1.5'){
        await page.locator('#choose-area').click();
        for(const name of names)await page.locator('#neighborhood-choices input[value="'+name+'"]').check();
        await button('Explore selected areas').click();
        await button('Filters & priorities').click();
        await page.locator('.filter-scope-disclosure>summary').click();
        await page.locator('#area-radius').fill(miles);await page.locator('#area-radius').dispatchEvent('input');
        await button('Show blocks').click();
      }
      await test('Synthetic Ari: multiple neighborhoods, selected block, listing Back Forward and reload',async()=>{
        assert.equal(await page.locator('.scout-tabs [data-route="Locations"]').count(),0);
        assert(await button('Listing leads').isVisible());
        await chooseSyntheticAreas(['Park Slope','Windsor Terrace']);await list();
        await page.locator('.radius-card [data-listings-block]').first().click();
        const state=await page.evaluate(()=>areaExplorer.snapshot().settings);
        assert.deepEqual(state.areas,['Park Slope','Windsor Terrace']);assert(state.block);
        assert.equal(await page.evaluate(()=>view),'Listing leads');
        assert.equal(await button('Listing leads').getAttribute('aria-pressed'),'true');
        await page.locator('.explorer-listings [data-explorer-listing]').first().click();
        const title=await page.locator('#listing-title').innerText();
        await page.goBack();
        assert.equal(await page.evaluate(()=>view),'Listing leads');
        assert.deepEqual(await page.evaluate(()=>areaExplorer.snapshot().settings),state);
        await page.goForward();assert.equal(await page.locator('#listing-title').innerText(),title);
        await button('← Back to map and results').click();
        assert.deepEqual(await page.evaluate(()=>areaExplorer.snapshot().settings),state);
        await page.reload();
        assert.equal(await page.evaluate(()=>view),'Listing leads');
        assert.deepEqual(await page.evaluate(()=>areaExplorer.snapshot().settings),state);
      });
      await test('Synthetic Bea: multi-area filters and weights survive listing and Blocks navigation',async()=>{
        await chooseSyntheticAreas(['Park Slope','Sunset Park']);await list();
        await button('Filters & priorities').click();
        await page.locator('[data-explorer-filter=maxRent]').fill('3000');
        await page.locator('[data-explorer-filter=minArea]').fill('800');
        if(width<=650)await button('Priorities').click();
        await page.locator('#cafe-weight-foot_traffic').fill('1.5');await page.locator('#cafe-weight-foot_traffic').dispatchEvent('input');
        await button('Show blocks').click();
        const eligible=await page.locator('.explorer-listings [data-explorer-listing]').evaluateAll(nodes=>nodes.map(n=>n.dataset.explorerListing).sort());
        assert(eligible.length>0);
        await page.locator('.radius-card [data-listings-block]').first().click();
        const selected=await page.evaluate(()=>areaExplorer.snapshot().settings);
        assert.deepEqual(await page.locator('.explorer-listings [data-explorer-listing]').evaluateAll(nodes=>nodes.map(n=>n.dataset.explorerListing).sort()),eligible);
        const historyLength=await page.evaluate(()=>history.length);
        await button('Listing leads').click();assert.equal(await page.evaluate(()=>history.length),historyLength,'Active tab adds a duplicate history entry');
        await button('Blocks').click();assert.equal(await page.locator('.radius-card').count(),1);
        await page.goBack();assert.equal(await page.evaluate(()=>view),'Listing leads');
        assert.deepEqual(await page.evaluate(()=>areaExplorer.snapshot().settings),selected);
        assert.equal(await page.evaluate(()=>radiusSearch.weights.traffic),60);
        await page.locator('.explorer-listings [data-explorer-listing]').first().click();
        await page.goBack();assert.deepEqual(await page.evaluate(()=>areaExplorer.snapshot().settings),selected);
      });
      await test('Synthetic Chen: honest empty area and investigation Back preserve listing context',async()=>{
        await chooseSyntheticAreas(['Greenpoint','Williamsburg'],'0.5');
        await button('Listing leads').click();
        assert.equal(await page.locator('[data-explorer-listing]').count(),0);
        assert((await page.locator('.explorer-listings').innerText()).includes('No recorded listing leads'));
        await chooseSyntheticAreas(['Park Slope','Sunset Park']);
        await button('Blocks').click();await list();
        await page.locator('.radius-card [data-listings-block]').first().click();
        const selected=await page.evaluate(()=>areaExplorer.snapshot().settings);
        await button('Check an address').click();
        assert(await page.locator('#spot-address').isVisible());
        await page.locator('#spot-address').fill('199 Atlantic Avenue');await button('Review location').click();
        assert((await page.locator('#location-selection').innerText()).includes('199 Atlantic Avenue'));
        await page.goBack();
        assert.equal(await page.evaluate(()=>view),'Listing leads');
        assert.deepEqual(await page.evaluate(()=>areaExplorer.snapshot().settings),selected);
        assert(await page.locator('.explorer-listings [data-explorer-listing]').count()>0);
      });
      await test('Scoped resets clear only the requested search state and Back restores it',async()=>{
        async function reset(name){await page.locator('.search-reset>summary').click();await button(name).click();assert(await page.locator('.search-reset>summary').evaluate(el=>el===document.activeElement));}
        await chooseSyntheticAreas(['Park Slope','Sunset Park']);await list();
        await page.locator('.radius-card [data-watch]').first().click();
        const saved=await page.evaluate(()=>[...s.watchedBlocks]);
        await tool('Estimate rent budget');await page.locator('#edit-shop').click();
        for(const [name,value] of Object.entries({ticket:'8',transactions:'2500',labor:'10500',costs:'4500',rent:'2000'}))await page.locator('[name="'+name+'"]').fill(value);
        await button('Save in this tab and return').click();
        await filterSavedBlocks();
        await button('Filters & priorities').click();
        await page.locator('[data-explorer-filter=minTraffic]').fill('100');
        await page.locator('[data-explorer-filter=minIncome]').fill('80000');
        await page.locator('[data-explorer-filter=maxRent]').fill('3000');
        await page.locator('[data-explorer-filter=minArea]').fill('800');
        if(width<=650)await button('Priorities').click();
        await page.locator('#cafe-weight-foot_traffic').fill('1.25');await page.locator('#cafe-weight-foot_traffic').dispatchEvent('input');
        await button('Show blocks').click();
        await page.locator('.radius-card [data-listings-block]').first().click();
        const before=await page.evaluate(()=>areaExplorer.snapshot());
        await reset('Clear filters');
        let state=await page.evaluate(()=>areaExplorer.snapshot());
        for(const name of ['minTraffic','minIncome','maxRent','minArea'])assert.equal(state.settings[name],'');
        assert.equal(state.radius.requireCommercial,false);assert.equal(state.settings.interestsOnly,false);
        assert.deepEqual(state.settings.areas,before.settings.areas);assert.equal(state.settings.block,before.settings.block);
        assert.deepEqual(state.radius.cafeWeights,before.radius.cafeWeights);
        await page.goBack();assert.deepEqual(await page.evaluate(()=>areaExplorer.snapshot().settings),before.settings);
        await reset('Reset priorities');state=await page.evaluate(()=>areaExplorer.snapshot());
        assert.deepEqual(state.radius.cafeWeights,await page.evaluate(()=>cafeModel.defaults()));
        assert.deepEqual(state.settings,before.settings);
        await reset('Clear area');state=await page.evaluate(()=>areaExplorer.snapshot());
        assert.deepEqual(state.settings.areas,[]);assert.equal(state.settings.block,null);assert.equal(state.radius.center,null);
        assert.equal(state.settings.maxRent,'3000');assert.deepEqual(state.radius.cafeWeights,await page.evaluate(()=>cafeModel.defaults()));
        await page.locator('#choose-area').click();
        assert.equal(await page.locator('#neighborhood-choices input:checked').count(),0);
        await page.keyboard.press('Escape');await page.goBack();
        assert.deepEqual((await page.evaluate(()=>areaExplorer.snapshot())).settings,before.settings);
        await page.reload();assert.deepEqual((await page.evaluate(()=>areaExplorer.snapshot())).settings,before.settings);
        const shop=await page.evaluate(()=>rentScenario.values());
        await reset('Reset all');state=await page.evaluate(()=>areaExplorer.snapshot());
        assert.deepEqual(state.settings.areas,[]);assert.equal(state.settings.block,null);assert.equal(state.settings.maxRent,'');
        assert.equal(state.radius.miles,.5);assert.equal(state.radius.day,'weekday');assert.equal(state.radius.requireCommercial,false);
        assert.deepEqual(state.radius.cafeWeights,await page.evaluate(()=>cafeModel.defaults()));
        assert.deepEqual(await page.evaluate(()=>s.watchedBlocks),saved);assert.deepEqual(await page.evaluate(()=>rentScenario.values()),shop);
        assert.equal(await page.evaluate(()=>view),'Listing leads');
        await page.locator('.search-reset>summary').click();await page.keyboard.press('Escape');
        assert.equal(await page.locator('.search-reset').getAttribute('open'),null);
        assert(await page.locator('.search-reset>summary').evaluate(el=>el===document.activeElement));
      });
      await test('Hard traffic filter with café-model priorities',async()=>{
        await button('Filters & priorities').click();
        await page.locator('[data-explorer-filter="minTraffic"]').fill('300');
        if(width<=650)await button('Priorities').click();
        // SS-BK-17: priorities are the café-model sliders (1x = the model).
        const slider=page.locator('#cafe-weight-foot_traffic');
        await slider.fill('1.5');await slider.dispatchEvent('input');
        await button('Show blocks').click();
        await list();
        const values=await page.evaluate(()=>radiusSearch.result.blocks.map(b=>b.values.traffic));
        assert(values.length>0&&values.every(value=>value>=300));
        const weight=await page.evaluate(()=>radiusSearch.cafeWeights.foot_traffic);
        assert.equal(weight,1.5);
        assert.equal(await page.locator('.explorer-summary').count(),1);
        assert((await page.locator('.filter-context .explorer-summary').innerText()).includes('300+ pedestrians/hr'));
        assert((await page.locator('.filter-context .explorer-summary').innerText()).includes('Foot traffic 1.5×'));
        await page.locator('.filter-context .explorer-summary details>summary').click();
        assert.notEqual(await page.locator('.filter-context .explorer-summary details').getAttribute('open'),null,'Priorities summary does not expand');
      });
      await test('Cancel and reset preserve or clear applied limits',async()=>{
        await button('Filters & priorities').click();
        await page.locator('[data-explorer-filter="minTraffic"]').fill('999999');
        await page.keyboard.press('Escape');
        assert(await page.locator('.radius-card').count()>0);
        await button('Filters & priorities').click();
        await page.locator('[data-explorer-filter="minTraffic"]').fill('999999');
        await button('Show blocks').click();
        await list();assert.equal(await page.locator('.radius-card').count(),0);
        await button('Filters & priorities').click();
        await button('Reset').click();await button('Show blocks').click();
        assert(await page.locator('.radius-card').count()>0);
      });
      await test('Real listing details and browser Back/Forward',async()=>{
        await list();
        await page.locator('.explorer-listings [data-explorer-listing]').first().click();
        const title=await page.locator('#listing-title').innerText();
        assert(title.length>0);
        await page.goBack();await page.locator('#explorer-toolbar').waitFor();
        await page.goForward();await page.locator('#listing-title').waitFor();
        assert.equal(await page.locator('#listing-title').innerText(),title);
        await page.reload();assert.equal(await page.locator('#listing-title').innerText(),title);
        await button('← Back to map and results').click();await page.locator('#explorer-toolbar').waitFor();
      });
      await test('Save block, filter interests, and reload',async()=>{
        await list();
        await page.locator('.radius-card [data-watch]').first().click();
        await filterSavedBlocks();
        assert.equal(await page.locator('.radius-card').count(),1);
        await page.reload();await list();
        assert.equal(await page.locator('.radius-card').count(),1);
        assert.equal(await page.locator('.radius-card [data-watch]').innerText(),'Remove from saved blocks');
      });
      await test('Capture lease sign, full assessment and saved lead',async()=>{
        await button('Add a storefront').click();
        await page.locator('#lead-description').fill('Synthetic browser rehearsal');
        await page.locator('#lead-coordinate-fields summary').click();
        await page.locator('#lead-lat').fill('40.659');
        await page.locator('#lead-lng').fill('-73.991');
        await page.locator('#dlg details').last().locator('summary').click();
        await page.locator('#lead-size').fill('750');
        await page.locator('#lead-ask').fill('48');
        await page.locator('#lead-unit').selectOption('annualPerSqFt');
        await button('Save lead').click();
        assert((await page.locator('#cards').innerText()).includes('$3,000.00/month'));
        await page.reload();
        assert((await page.locator('#cards').innerText()).includes('Synthetic browser rehearsal'));
        await button('See saved entrance counts').click();
        assert(await page.locator('#morning-worksheet').isVisible());
      });
      await test('Owner-entered calculator and preserved shop references',async()=>{
        await tool('Estimate rent budget');
        assert.equal(await page.locator('#estimate-source').inputValue(),'projection');
        for(const [key,value] of Object.entries({orders:'2500',ticket:'8',labor:'9000',costs:'5000',profit:'3000'}))
          await page.locator('[data-projection="'+key+'"]').fill(value);
        assert((await page.locator('#scenario-results').innerText()).includes('$3,000.00/month base-rent capacity'));
        await page.locator('[data-projection=costs]').fill('5500');
        assert((await page.locator('#scenario-results').innerText()).includes('$2,500.00/month base-rent capacity'));
        assert.equal(await page.locator('#traffic-response').count(),0);
        await page.locator('#estimate-source').selectOption('shop');
        assert((await page.locator('#scenario-results').innerText()).includes('retired'));
        await page.locator('#edit-shop').click();
        for(const [name,value] of Object.entries({ticket:'8',transactions:'2000',labor:'9000',costs:'5000',rent:'4000'}))
          await page.locator('#shop-form [name="'+name+'"]').fill(value);
        await button('Save in this tab and return').click();
        assert.equal(await page.evaluate(()=>rentScenario.ceiling()),null);
        await page.locator('#estimate-source').selectOption('projection');
        assert((await page.locator('#scenario-results').innerText()).includes('$2,500.00/month base-rent capacity'));
        assert.equal(await button('Use as maximum rent filter').count(),0);
        assert.equal(await page.evaluate(()=>areaExplorer.snapshot().settings.maxRent),'');
      });
      await test('Map pin preview and phone results navigation',async()=>{
        await listingMap();
        await page.locator('.listing-pin button').first().click();
        await page.locator('.listing-preview [data-explorer-listing]').first().waitFor();
        if(width<=650){
          const preview=await page.locator('.listing-preview').boundingBox();
          assert(preview.y<height&&preview.y+preview.height>0);
          await list();
          await page.evaluate(()=>scrollTo(0,document.body.scrollHeight));
          const toggle=await button('Show map').boundingBox();
          assert(toggle.y>=0&&toggle.y<height);
          await button('Show map').click();
        }
      });
      await test('Field count and private backup recovery',async()=>{
        await button('Add a storefront').click();
        await page.locator('#lead-description').fill('Synthetic entrance count');
        await page.locator('#lead-coordinate-fields summary').click();
        await page.locator('#lead-lat').fill('40.659');
        await page.locator('#lead-lng').fill('-73.991');
        await button('Save lead').click();
        await button('Count foot traffic').click();
        await page.locator('#count-minutes').fill('15');
        await button('+1 crossing').click();
        await page.locator('#entrance-lat').fill('40.659');
        await page.locator('#entrance-lng').fill('-73.991');
        await page.locator('#dlg .primary').click();
        assert(await page.locator('#count-history').isVisible());
        const [file]=await Promise.all([page.waitForEvent('download'),tool('Export backup')]);await file.saveAs(output+'/backup-'+device+'.json');
        const backup=JSON.parse(fs.readFileSync(output+'/backup-'+device+'.json','utf8'));
        assert.equal(backup.entranceCounts[0].crossings,1);
        assert.deepEqual(backup.worksheet,{});
        page.once('dialog',dialog=>dialog.accept());
        await page.locator('#importFile').setInputFiles(output+'/backup-'+device+'.json');
        await page.waitForFunction(()=>document.querySelector('#status').textContent==='Backup restored.');
      });
      await test('City-record lookup failure preserves listing evidence',async()=>{
        await list();await page.locator('.explorer-listings [data-explorer-listing]').first().click();
        await page.locator('.listing-property>summary').click();
        await page.locator('[data-building-records] summary').first().click();
        await page.locator('[data-property-address]').fill('705 5th Avenue');
        await page.locator('[data-property-search]').click();
        await page.waitForFunction(()=>document.querySelector('[data-property-evidence]').textContent.includes('Lookup incomplete'));
        assert((await page.locator('#cards').innerText()).includes('Additional lease terms'));
      });
      await test('Advertised lead retains pin, count and comparison tools',async()=>{
        await list();await page.locator('[data-explorer-listing="pros"]').first().click();
        await button('Full assessment and field counts').click();
        await button('Set entrance pin').click();
        assert(await page.locator('#model-lat').isVisible());await button('Cancel').click();
        await button('Count foot traffic').click();
        assert(await page.locator('#count-minutes').isVisible());await button('Cancel').click();
        await button('Compare with another storefront').click();
        assert(await page.locator('[data-compare-id=pros]').isChecked());
        const second=await page.locator('[data-compare-id]:not(:checked)').first().getAttribute('data-compare-id');
        await page.locator('[data-compare-id="'+second+'"]').check();
        await button('Compare selected storefronts').click();
        await page.reload();
        assert.equal(await page.locator('[data-pair]').count(),2);
        assert((await page.locator('#cards').innerText()).includes('1240 Prospect Avenue'));
      });
      await test('Explicit scenario survives reload without reviving traffic conversion',async()=>{
        await tool('Estimate rent budget');
        for(const [key,value] of Object.entries({orders:'2000',ticket:'8',labor:'7000',costs:'4500',profit:'2000'}))
          await page.locator('[data-projection="'+key+'"]').fill(value);
        await page.reload();await tool('Estimate rent budget');
        assert.equal(await page.locator('#estimate-source').inputValue(),'projection');
        assert.equal(await page.locator('[data-projection=orders]').inputValue(),'2000');
        assert((await page.locator('#scenario-results').innerText()).includes('$2,500.00/month base-rent capacity'));
        assert.equal(await page.locator('#traffic-response').count(),0);
      });
      await test('Filtered map polygons match reloaded search and interests',async()=>{
        await list();await page.locator('.radius-card [data-watch]').first().click();
        await filterSavedBlocks();
        await page.locator('.radius-card [data-watch]').click();
        // SS-BK-17: no census layer is on by default, so there may be no overlay at all.
        assert.equal(await page.evaluate(()=>censusOverlay?.getLayers().length??0),0);
        await page.reload();await list();
        assert.equal(await page.locator('.radius-card').count(),0);
        assert.equal(await page.evaluate(()=>censusOverlay?.getLayers().length??0),0);
      });
      await test('Locations clears exploration pins and previews',async()=>{
        await listingMap();
        await page.locator('.listing-pin button').first().click();
        await page.locator('.listing-preview').waitFor();
        await button('Check an address').click();
        await page.evaluate(()=>{browseMap.setZoom(browseMap.getZoom()+1,{animate:false});});
        assert.equal(await page.locator('.listing-pin').count(),0);
        assert.equal(await page.locator('.listing-preview').count(),0);
      });
      await test('Locations panel lookup, listing review and responsive hierarchy',async()=>{
        await button('Check an address').click();
        assert(await page.locator('#spot-address').isVisible());
        assert((await page.locator('#spot-address').boundingBox()).y<height,'Lookup should appear on the first screen');
        assert(await page.locator('.location-collection').first().isVisible());
        const order=await page.locator('.locations-panel').evaluate(el=>Array.from(el.children).map(x=>x.id||x.className));
        assert.equal(order[0],'location-search-card');assert.equal(order[1],'location-selection');
        await page.locator('#spot-address').fill('199 Atlantic Avenue');
        await button('Review location').click();
        assert((await page.locator('#location-selection').innerText()).includes('199 Atlantic Avenue'));
        await page.locator('.location-reference>summary').click();
        await button('Review listing · 199 Atlantic Avenue').click();
        await page.locator('[data-atlantic-option]').selectOption('1');
        assert((await page.locator('#location-selection').innerText()).includes('$10,000'));
        await page.locator('#location-selection').getByText('Edit and save privately',{exact:true}).click();
        assert(await page.locator('#location-selection').getByRole('button',{name:'Save private lease details',exact:true}).isVisible());
        await button('Add a location').click();
        assert(await page.locator('#dlg').isVisible());
        await page.keyboard.press('Escape');
        await button('Scout map').click();
        await button('Check an address').click();
        await button('Manage and compare leads').click();
        assert.equal(await page.evaluate(()=>view),'Storefronts');
      });
      await test('Locations panel map pin stays available on phone and cancels cleanly',async()=>{
        await button('Check an address').click();
        await button('Choose a pin on the map').click();
        assert(await page.locator('#browse-map').isVisible());
        assert(await page.locator('#spot-pin-hint').isVisible());
        // Pick map background, not a recommendation button which intentionally ignores pin mode.
        const pinPoint=await page.locator('#browse-map').evaluate(map=>{
          const box=map.getBoundingClientRect();
          for(let y=90;y<box.height-40;y+=40)for(let x=40;x<box.width-40;x+=40){
            const target=document.elementFromPoint(box.left+x,box.top+y);
            if(target && map.contains(target) && !target.closest('.leaflet-control,.gm-control-active,.gmnoprint,button,a,[role="button"]'))return {x,y};
          }
          return null;
        });
        assert(pinPoint,'No available map background point');
        await page.locator('#browse-map').click({position:pinPoint});
        assert((await page.locator('#location-selection').innerText()).includes('Selected map pin'));
        assert.equal(await button('Choose a pin on the map').getAttribute('aria-pressed'),'false');
        assert(await page.locator('#spot-pin-hint').isHidden());
        await button('Choose a pin on the map').click();
        await button('Choose a pin on the map').click();
        assert.equal(await button('Choose a pin on the map').getAttribute('aria-pressed'),'false');
      });
      await test('Listing tab map previews clear when returning to Blocks',async()=>{
        await button('Listing leads').click();
        assert.equal((await page.evaluate(()=>areaExplorer.snapshot().settings)).block,null);
        if(width<=650)await button('Show map').click();
        await page.locator('.listing-pin button').first().click();
        assert(await page.locator('.listing-preview').isVisible());
        await button('Blocks').click();
        assert.equal(await page.evaluate(()=>view),'Discovery');
        assert.equal(await page.locator('.listing-preview').count(),0);
        assert.equal(await page.locator('.listing-pin').count(),0);
        assert.equal((await page.evaluate(()=>areaExplorer.snapshot().settings)).block,null);
      });
      await test('Opening estimate survives saved-block rerender',async()=>{
        await list();await estimateFirstBlock();
        assert(await page.locator('#rent-panel').isVisible());
        await page.locator('.radius-card [data-watch]').first().click();
        assert(await page.locator('#rent-panel').isVisible());
      });
      await test('Shared inventory expires while listing details stay open',async()=>{
        await page.clock.setSystemTime(new Date('2026-11-29T23:59:00-05:00'));
        // A synthetic provider boundary exercises the existing date gate without changing bundled inventory.
        await page.evaluate(()=>{
          const block=radiusSearch.result.blocks[0],deadline=Date.parse('2026-11-30T00:00:00-05:00');
          const record={id:'date-regression',address:'Synthetic expiration check',unit:'Test unit',areaId:block.geoid,
            pin:block.pin,precision:'address',evidenceType:'advertised',sourceUrl:'https://example.com/test',
            observedOn:'2026-11-16',checkedOn:'2026-11-16',recheckOn:'2026-11-30',monthly:null,sf:null,terms:'',cafeUse:''};
          curatedStorefronts.active=()=>Date.now()<deadline?[record]:[];
          render();refreshDatedInventory();
        });
        await list();
        assert(await page.locator('[data-explorer-listing="shared-date-regression"]').count()>0);
        await page.clock.fastForward(90000);
        assert.equal(await page.locator('[data-explorer-listing="shared-date-regression"]').count(),0);
        await page.clock.setSystemTime(new Date('2026-11-29T23:59:00-05:00'));
        await page.evaluate(()=>refreshDatedInventory());
        await page.locator('[data-explorer-listing="shared-date-regression"]').first().click();
        await page.clock.fastForward(90000);
        assert((await page.locator('#cards').innerText()).includes('no longer available'));
        assert(await button('← Back to map and results').isVisible());
        await page.clock.setSystemTime(new Date());await page.clock.resume();
      });
      await test('Block overview precedes map and listing criteria remain grouped',async()=>{
        await list();
        await page.locator('.radius-card .block-title').first().click();
        const overview=await page.locator('.block-overview').boundingBox();
        const map=await page.locator('.block-exploration .browse-map').boundingBox();
        const action=await button('View listing leads').boundingBox();
        assert(overview.y+overview.height<=map.y,'Map precedes block identity and actions');
        assert(action.y+action.height<height,'Primary block action is below first viewport');
        // SS-BK-17: the model's inputs replace the composite factor evidence.
        assert.equal(await page.locator('.cafe-inputs .cafe-input').count(),13,'Model evidence was lost');
        await button('View listing leads').click();
        assert(await page.locator('[data-explorer-all]').isVisible());
        await button('Filters & priorities').click();
        const rent=page.locator('[data-explorer-filter=maxRent]'),area=page.locator('[data-explorer-filter=minArea]');
        const helper=page.locator('[data-filter-calculator]');
        const sequence=await page.locator('#explorer-filter-limits').evaluate(el=>{
          const nodes=[...el.querySelectorAll('input,button')];
          return [nodes.findIndex(x=>x.dataset.explorerFilter==='maxRent'),nodes.findIndex(x=>x.dataset.explorerFilter==='minArea'),nodes.findIndex(x=>x.hasAttribute('data-filter-calculator'))];
        });
        assert(sequence[0]<sequence[1]&&sequence[1]<sequence[2],'Rent helper interrupts listing fields');
        await rent.fill('5000');await area.fill('800');await helper.click();
        const config=await page.evaluate(()=>areaExplorer.snapshot().settings);
        assert.equal(config.maxRent,'5000');assert.equal(config.minArea,'800');
        assert(await page.locator('#rent-panel').isVisible());
      });
      await test('Compact hierarchy, contextual listing pins and visible legend',async()=>{
        const map=await page.locator('#browse-map').boundingBox();
        assert(map.y<350,'Map begins too far below search');
        assert.equal(await page.locator('.listing-pin').count(),0,'Listing prices precede block selection');
        assert((await page.locator('.explorer-map-key').innerText()).includes('Top fit'));
        const zoom=await page.evaluate(()=>browseMap.getZoom());
        await page.locator('[data-zoom-ranked]').click();
        assert(await page.evaluate(()=>browseMap.getZoom())>zoom,'Ranked-block zoom does not reveal candidate geography');
        assert(await page.locator('[data-map-block-ids]').count()>1,'Ranked blocks remain one indistinguishable cluster');
        await list();
        const action=await page.locator('[data-listings-block]').first().boundingBox();
        assert(action.y+action.height<height,'First listing action falls below the first screen');
        await button('Filters & priorities').click();
        const content=await page.locator('#explorer-filter-limits').innerText();
        assert(content.indexOf('Area and time')<content.indexOf('Block requirements'));
        assert(content.indexOf('Block requirements')<content.indexOf('Listing requirements'));
        const rent=page.locator('[data-explorer-filter=maxRent]');
        await rent.scrollIntoViewIfNeeded();
        const input=await rent.boundingBox(),footer=await page.locator('.filter-footer').boundingBox();
        assert(input.y+input.height<=footer.y,'Filter footer covers the rent input');
        await page.locator('.filter-scope-disclosure>summary').click();
        await page.locator('#area-radius').fill('1');
        await page.locator('#area-radius').dispatchEvent('input');
        await page.locator('[name=day][value=weekend]').check();
        await button('Show blocks').click();
        assert.equal(await page.evaluate(()=>radiusSearch.miles),1);
        assert.equal(await page.evaluate(()=>radiusSearch.day),'weekend');
      });
      await test('Map action clears legend and detail disclosures are explicit',async()=>{
        assert(!await page.locator('#search-map-area').isVisible());
        await page.locator('.leaflet-control-zoom-in').click();
        await page.locator('#search-map-area').waitFor({state:'visible'});
        const action=await page.locator('#search-map-area').boundingBox();
        const legend=await page.locator('.explorer-map-key').boundingBox();
        assert(action.y+action.height<legend.y||legend.y+legend.height<action.y,'Map action overlaps legend');
        await list();await page.locator('[data-explorer-listing]').first().click();
        const disclosure=page.locator('.listing-lease-terms>summary');
        assert.equal(await disclosure.evaluate(el=>getComputedStyle(el,'::after').content),'"+"');
        await disclosure.click();
        assert(await page.locator('.listing-lease-terms .lease-review').isVisible());
      });
      await fresh();await page.screenshot({path:output+'/'+device+'-map.png'});
      await list();await page.screenshot({path:output+'/'+device+'-results.png'});
      await context.close();
    }
  } finally {await browser.close();}
  const failed=results.filter(row=>row.outcome!=='passed');
  console.log(JSON.stringify({passed:results.length-failed.length,total:results.length,failed},null,2));
  if(failed.length)process.exitCode=1;
})().catch(error=>{console.error(error);process.exitCode=1;});

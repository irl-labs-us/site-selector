// Run against a local preview with EXPLORER_URL and, optionally, PLAYWRIGHT_MODULE.
const {chromium} = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const assert = require('node:assert/strict');

(async () => {
  const browser = await chromium.launch({channel:'chrome'});
  try {
    const page = await browser.newPage({viewport:{width:390,height:844},hasTouch:true});
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.route(/^https:/, route => route.abort());
    await page.goto(process.env.EXPLORER_URL || 'http://127.0.0.1:8977');

    const listToggle = page.locator('button[data-explorer-mode]');
    if(await listToggle.isVisible() && (await listToggle.textContent()).includes('Show results'))await listToggle.click();
    // SS-BK-17: café-model cards no longer carry "Explore other leads"; the Listing leads tab opens the same unscoped list.
    await page.locator('button[data-route="Listing leads"]').click();
    assert.equal(await page.evaluate(() => areaExplorer.snapshot().settings.block),null);
    assert(await page.locator('.explorer-listings [data-explorer-listing]').count()>0);
    await page.goBack();

    const filters = page.locator('#open-filters');
    const count = page.locator('#filter-result-count');
    await filters.click();
    const original = await count.textContent();
    await page.getByLabel('Blocks with a storefront lead').check();
    await page.waitForFunction(previous => document.querySelector('#filter-result-count').textContent !== previous,original);
    const projected = await count.textContent();
    await page.keyboard.press('Escape');
    assert.equal(await page.evaluate(() => areaExplorer.snapshot().settings.withLead),false);

    await filters.click();
    await page.getByLabel('Blocks with a storefront lead').check();
    await page.locator('#filter-form .primary').click();
    const applied = await page.evaluate(() => ({
      groups:radiusSearch.result.recommendations.length,
      leads:areaExplorer.matchingListings().length,
      active:areaExplorer.snapshot().settings.withLead
    }));
    assert(applied.active);
    // SS-BK-17: each café-model block face is its own result, so the preview counts ranked blocks.
    assert.equal(projected,applied.groups.toLocaleString('en-US')+' ranked '+(applied.groups===1?'block':'blocks')+
      ' · '+applied.leads+' matching '+(applied.leads===1?'lead':'leads'));

    if((await listToggle.textContent()).includes('Show map'))await listToggle.click();
    const originalArea = await page.evaluate(() => areaExplorer.listingQuery().geometry);
    await page.evaluate(() => browseMap.setView([40.67,-73.98],15,{animate:false}));
    assert.deepEqual(await page.evaluate(() => areaExplorer.listingQuery().geometry),originalArea);
    await page.locator('#search-map-area').click();
    assert.equal(await page.evaluate(() => areaExplorer.listingQuery().geometry.type),'bounds');
    await page.evaluate(() => {
      const record = {
        id:'recheck-fixture', address:'Synthetic test storefront', unit:'Suite A',
        areaId:'360470009002', pin:[-73.98,40.685], precision:'address', status:'active',
        permission:{status:'granted',scope:'shared-pilot',reference:'synthetic'},
        evidenceType:'advertised', sourceUrl:'https://example.test/synthetic',
        observedOn:'2026-11-01', checkedOn:'2026-11-01'
      };
      const reviewed=curatedStorefronts.reviewed;
      curatedStorefronts.reviewed=()=>reviewed([record],new Date('2026-12-20T17:00:00Z'));
      areaExplorer.openListing('shared-recheck-fixture');
    });
    await page.locator('#listing-title').waitFor();
    await page.getByRole('button',{name:'Estimate rent for this location'}).click();
    assert(await page.locator('#rent-panel').isVisible());
    assert.deepEqual(errors,[]);
    console.log('Phone search, filter count, cancellation and explicit bounds passed.');
  } finally {
    await browser.close();
  }
})().catch(error => {console.error(error);process.exitCode=1;});

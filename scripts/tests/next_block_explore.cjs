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
    assert.equal(projected,applied.groups.toLocaleString('en-US')+' block '+(applied.groups===1?'group':'groups')+
      ' · '+applied.leads+' matching '+(applied.leads===1?'lead':'leads'));

    const originalArea = await page.evaluate(() => areaExplorer.listingQuery().geometry);
    await page.evaluate(() => browseMap.setView([40.67,-73.98],15,{animate:false}));
    assert.deepEqual(await page.evaluate(() => areaExplorer.listingQuery().geometry),originalArea);
    await page.locator('#search-map-area').click();
    assert.equal(await page.evaluate(() => areaExplorer.listingQuery().geometry.type),'bounds');
    assert.deepEqual(errors,[]);
    console.log('Phone search, filter count, cancellation and explicit bounds passed.');
  } finally {
    await browser.close();
  }
})().catch(error => {console.error(error);process.exitCode=1;});

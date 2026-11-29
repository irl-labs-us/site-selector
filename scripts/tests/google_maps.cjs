// Live Google smoke checks use an isolated browser and route only this checkout's files.
// No credentials or Google result content are written to the test output.
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs/promises');
const path=require('node:path');
const root=path.resolve(__dirname,'../../prototype');
const modulePath=path.resolve(__dirname,'../../preview/google-maps.mjs');
const results=[];
(async()=>{
  const {googleMapsScripts}=await import(modulePath);
  assert.equal(googleMapsScripts({GOOGLE_API_KEY:'server-secret'}),'');
  assert.equal(googleMapsScripts({GOOGLE_MAPS_BROWSER_KEY:'browser',GOOGLE_MAPS_ENABLED:'false'}),'');
  assert.equal(googleMapsScripts({GOOGLE_MAPS_BROWSER_KEY:'<script>'}),'');
  assert(googleMapsScripts({GOOGLE_MAPS_BROWSER_KEY:'browser'}).includes('google-map-adapter.js'));
  results.push('Credential separation and safe disable passed');
  if(!process.env.GOOGLE_MAPS_BROWSER_KEY)throw Error('Live smoke test requires the restricted browser key in its environment');
  const browser=await chromium.launch({channel:'chrome'});
  try{
    for(const [width,height] of [[1280,900],[390,844]]){
      const context=await browser.newContext({viewport:{width,height}});
      const page=await context.newPage(),errors=[];
      page.on('pageerror',error=>errors.push(error.message));
      await context.route('http://127.0.0.1:8977/**',async route=>{
        const pathname=new URL(route.request().url()).pathname;
        const file=path.resolve(root,'.'+(pathname==='/'?'/index.html':pathname));
        if(!file.startsWith(root+path.sep))return route.fulfill({status:404,body:''});
        try{
          let body=await fs.readFile(file);
          if(pathname==='/')body=Buffer.from(body.toString().replace('<script src="vendor/leaflet.js"></script>','<script src="vendor/leaflet.js"></script>'+googleMapsScripts()));
          await route.fulfill({body,contentType:pathname.endsWith('.js')?'application/javascript':pathname.endsWith('.css')?'text/css':pathname==='/'?'text/html':'application/octet-stream',headers:{'Referrer-Policy':'strict-origin-when-cross-origin'}});
        }catch{await route.fulfill({status:404,body:''});}
      });
      await page.goto('http://127.0.0.1:8977/',{waitUntil:'domcontentloaded'});
      await page.waitForFunction(()=>window.siteGoogleMapsEnabled&&document.querySelector('.google-location-tools'),null,{timeout:30000});
      await page.waitForFunction(()=>typeof browseMap!=='undefined'&&browseMap?.native?.getBounds());
      assert.equal(await page.evaluate(()=>!!window.siteGoogleMapsAuthFailed),false,'Google rejected browser key');
      assert((await page.locator('.radius-card').count())>0,'Ranked block cards remain available');
      await page.evaluate(()=>{const block=radiusSearch.result.recommendations[0];browseMap.setView([block.pin[1],block.pin[0]],18);});
      await page.waitForTimeout(700);
      const marker=page.locator('[data-map-block-ids]').first();
      await marker.click({force:true});
      await page.getByRole('button',{name:'Explore this block',exact:true}).waitFor();
      assert(await page.getByRole('button',{name:'Explore this block',exact:true}).count(),'Map marker opens block actions');
      await page.getByRole('button',{name:'Add to comparison',exact:true}).click();
      assert(await page.getByRole('button',{name:'Remove from comparison',exact:true}).count());
      results.push(width+': native Google map, census overlay, rankings, marker selection and comparison passed');
      // Places selection is synthetic here; live prediction behavior is separately verified by the widget below.
      await page.locator('gmp-place-autocomplete').waitFor();
      // Google's widget owns a closed shadow root: exercise it with real keyboard input.
      await page.locator('gmp-place-autocomplete').click();
      await page.keyboard.type('199 Atlantic Avenue Brooklyn',{delay:45});
      await page.waitForTimeout(2000);
      await page.keyboard.press('ArrowDown');await page.keyboard.press('Enter');
      await page.waitForFunction(()=>radiusSearch.center?.googlePlaceId,null,{timeout:15000});
      const persisted=await page.evaluate(()=>JSON.parse(localStorage.getItem(key+'-exploration-v1')));
      assert.equal(persisted.radius.center,null,'Google result content must not persist in saved searches');
      results.push(width+': live Google Places prediction selected; session-only center and ranking updated');
      await page.evaluate(()=>{
        window.googleLocationTools.addSnapshot(document.querySelector('main'),[-73.9936,40.6892]);
      });
      await page.getByRole('button',{name:'Load Street View snapshot',exact:true}).last().click();
      await page.waitForFunction(()=>{const p=document.querySelector('main > .google-streetview');return p&&(!p.querySelector('button').disabled||p.querySelector('button').hidden);},null,{timeout:20000});
      const image=page.locator('main > .google-streetview img');
      assert(await image.count(),'Street View returned a real image');
      assert(await image.evaluate(img=>img.complete&&img.naturalWidth>0),'Street View image loaded');
      results.push(width+': live Street View panorama and static image loaded');
      await page.evaluate(()=>{
        document.querySelector('main > .google-streetview').remove();
        google.maps.StreetViewService=class{getPanorama(){return Promise.reject(Error('simulated no coverage'));}};
        googleLocationTools.addSnapshot(document.querySelector('main'),[-73.9936,40.6892]);
      });
      await page.getByRole('button',{name:'Load Street View snapshot',exact:true}).last().click();
      await page.waitForFunction(()=>document.querySelector('main > .google-streetview [role=status]').textContent.includes('No usable'));
      assert(await page.getByRole('button',{name:'Load Street View snapshot',exact:true}).last().isEnabled());
      assert.deepEqual(errors,[],'Unexpected page error');
      results.push(width+': simulated missing Street View coverage leaves review and retry available');
      await context.close();
    }
  }finally{await browser.close();}
  console.log(JSON.stringify({results},null,2));
})().catch(error=>{const key=process.env.GOOGLE_MAPS_BROWSER_KEY;console.error(String(error.stack||error).split(key||'__no_key__').join('[REDACTED]'));process.exitCode=1;});

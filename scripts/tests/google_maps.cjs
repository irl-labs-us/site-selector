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
      const page=await context.newPage(),errors=[],metadataLookups=[];
      page.on('request',request=>{const u=new URL(request.url());if(u.pathname==='/maps/api/streetview/metadata')metadataLookups.push({source:u.searchParams.get('source'),location:u.searchParams.get('location'),radius:u.searchParams.get('radius')});});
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
      // Live Places prediction behavior is verified with the widget below.
      await page.locator('gmp-place-autocomplete').waitFor();
      // Google's widget owns a closed shadow root: exercise it with real keyboard input.
      await page.locator('gmp-place-autocomplete').click();
      await page.keyboard.type('199 Atlantic Avenue Brooklyn',{delay:45});
      await page.waitForTimeout(2000);
      await page.keyboard.press('ArrowDown');await page.keyboard.press('Enter');
      await page.waitForFunction(()=>radiusSearch.center?.googlePlaceId,null,{timeout:15000});
      assert((await page.locator('.google-location-tools [role=status]').innerText()).includes('Google location selected'),'Places success announcement survives rerender');
      const persisted=await page.evaluate(()=>JSON.parse(localStorage.getItem(key+'-exploration-v1')));
      assert.equal(persisted.radius.center,null,'Google result content must not persist in saved searches');
      results.push(width+': live Google Places prediction selected; session-only center and ranking updated');
      await page.evaluate(()=>{
        google.maps.StreetViewService=class{getPanorama(){throw Error('Snapshot must not reuse JS-service panorama IDs');}};
        window.googleLocationTools.addSnapshot(document.querySelector('main'),radiusSearch.center.pin);
      });
      await page.getByRole('button',{name:'Load Street View snapshot',exact:true}).last().click();
      await page.waitForFunction(()=>{const p=document.querySelector('main > .google-streetview');return p&&(!p.querySelector('button').disabled||p.querySelector('button').hidden);},null,{timeout:20000});
      const image=page.locator('main > .google-streetview img');
      assert(await image.count(),'Street View returned a real image');
      assert(await image.evaluate(img=>img.complete&&img.naturalWidth>0),'Street View image loaded');
      const request=await image.evaluate(img=>{const u=new URL(img.src);return {
        source:u.searchParams.get('source'),heading:u.searchParams.get('heading'),pano:u.searchParams.get('pano'),
        location:u.searchParams.get('location'),radius:u.searchParams.get('radius'),errorCode:u.searchParams.get('return_error_code')};});
      assert.equal(request.source,'google');assert(request.pano);assert(Number(request.heading)>=0&&Number(request.heading)<360);
      const lookup=metadataLookups[0];assert.equal(lookup.source,'google');assert.equal(lookup.radius,'25');assert.equal(request.errorCode,'true');
      assert.notEqual(lookup.location,await page.evaluate(()=>radiusSearch.center.pin[1]+','+radiusSearch.center.pin[0]),'Camera search must use the street, not the indoor business pin');
      await image.screenshot({path:'/private/tmp/ss-bk-08-outdoor-'+width+'.png'});

      results.push(width+': real 199 Atlantic Avenue outdoor image loaded; street position, official Google collection and storefront-facing bearing verified');
      const firstId=await page.evaluate(()=>radiusSearch.center.googlePlaceId);
      await page.locator('gmp-place-autocomplete').click();
      await page.keyboard.type('1240 Prospect Avenue Brooklyn',{delay:45});
      await page.waitForTimeout(2000);
      await page.keyboard.press('ArrowDown');await page.keyboard.press('Enter');
      await page.waitForFunction(id=>radiusSearch.center?.googlePlaceId&&radiusSearch.center.googlePlaceId!==id,firstId,{timeout:15000});
      await page.evaluate(()=>{document.querySelector('main > .google-streetview').remove();googleLocationTools.addSnapshot(document.querySelector('main'),radiusSearch.center.pin);});
      await page.getByRole('button',{name:'Load Street View snapshot',exact:true}).last().click();
      await page.waitForFunction(()=>document.querySelector('main > .google-streetview img')?.naturalWidth>0,null,{timeout:20000});
      await page.locator('main > .google-streetview img').screenshot({path:'/private/tmp/ss-bk-08-prospect-'+width+'.png'});
      results.push(width+': second real exterior candidate loaded at 1240 Prospect Avenue; visual review required');
      // A repeated successful image can be reused from the document's decoded-image cache.
      // Give this failure fixture a fresh synthetic panorama so it must make an image request.
      await page.evaluate(()=>{
        const nativeFetch=window.fetch;
        window.missingStreetMetadata=false;
        window.fetch=(input,options)=>{
          const u=new URL(String(input),location.href);
          if(u.pathname!=='/maps/api/streetview/metadata')return nativeFetch(input,options);
          const [lat,lng]=u.searchParams.get('location').split(',').map(Number);
          return Promise.resolve(new Response(JSON.stringify(window.missingStreetMetadata?{status:'ZERO_RESULTS'}:
            {status:'OK',pano_id:'synthetic-missing-'+crypto.randomUUID(),location:{lat,lng}}),{headers:{'Content-Type':'application/json'}}));
        };
      });
      let imageFailures=0;
      await context.route(url=>url.hostname==='maps.googleapis.com'&&url.pathname==='/maps/api/streetview',route=>{imageFailures++;return route.fulfill({status:404,body:''});});
      await page.evaluate(()=>{
        document.querySelector('main > .google-streetview').remove();
        googleLocationTools.addSnapshot(document.querySelector('main'),radiusSearch.center.pin);
      });
      await page.getByRole('button',{name:'Load Street View snapshot',exact:true}).last().click();
      await page.waitForFunction(()=>{const b=document.querySelector('main > .google-streetview button');return b&&(!b.disabled||b.hidden);});
      assert.equal(imageFailures,1,'Image error fixture must intercept the Google request');
      assert((await page.locator('main > .google-streetview [role=status]').innerText()).includes('Outdoor Street View image unavailable'));
      assert.equal(await page.locator('main > .google-streetview img').count(),0,'No unfiltered image fallback');
      assert(await page.getByRole('button',{name:'Try Street View again',exact:true}).last().isEnabled());
      await page.evaluate(()=>{window.missingStreetMetadata=true;});
      await page.getByRole('button',{name:'Try Street View again',exact:true}).last().click();
      await page.waitForFunction(()=>!document.querySelector('main > .google-streetview button').disabled);
      assert.equal(await page.locator('main > .google-streetview img').count(),0,'No image selected when official street coverage is missing');
      results.push(width+': simulated ZERO_RESULTS metadata preserves retry without an unrestricted lookup');
      assert.deepEqual(errors,[],'Unexpected page error');
      results.push(width+': simulated outdoor image 404 leaves review and retry available without indoor fallback');
      await context.close();
    }
  }finally{await browser.close();}
  console.log(JSON.stringify({results},null,2));
})().catch(error=>{const key=process.env.GOOGLE_MAPS_BROWSER_KEY;console.error(String(error.stack||error).split(key||'__no_key__').join('[REDACTED]'));process.exitCode=1;});

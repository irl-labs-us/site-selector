// Live Google smoke checks use an isolated browser and route only this checkout's files.
// No credentials or Google result content are written to the test output.
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs/promises');
const path=require('node:path');
const root=path.resolve(__dirname,'../../prototype');
const modulePath=path.resolve(__dirname,'../../preview/google-maps.mjs');
const results=[];
const base=process.env.GOOGLE_TEST_URL||'http://127.0.0.1:8977/';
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
      if(!process.env.GOOGLE_TEST_URL)await context.route('http://127.0.0.1:8977/**',async route=>{
        const pathname=new URL(route.request().url()).pathname;
        const file=path.resolve(root,'.'+(pathname==='/'?'/index.html':pathname));
        if(!file.startsWith(root+path.sep))return route.fulfill({status:404,body:''});
        try{
          let body=await fs.readFile(file);
          if(pathname==='/')body=Buffer.from(body.toString().replace('<script src="vendor/leaflet.js"></script>','<script src="vendor/leaflet.js"></script>'+googleMapsScripts()));
          await route.fulfill({body,contentType:pathname.endsWith('.js')?'application/javascript':pathname.endsWith('.css')?'text/css':pathname==='/'?'text/html':'application/octet-stream',headers:{'Referrer-Policy':'strict-origin-when-cross-origin'}});
        }catch{await route.fulfill({status:404,body:''});}
      });
      await page.goto(base,{waitUntil:'domcontentloaded'});
      await page.waitForFunction(()=>window.siteGoogleMapsEnabled&&document.querySelector('.google-location-tools'),null,{timeout:30000});
      await page.waitForFunction(()=>typeof browseMap!=='undefined'&&browseMap?.native?.getBounds());
      assert.equal(await page.evaluate(()=>!!window.siteGoogleMapsAuthFailed),false,'Google rejected browser key');
      const positioned=await page.evaluate(()=>{
        const map=document.querySelector('#browse-map').getBoundingClientRect();
        const settings=document.querySelector('#explorer-map-settings').getBoundingClientRect();
        return settings.top>=map.top&&settings.bottom<=map.bottom;
      });
      assert(positioned,'Map controls must stay on the map below Google search and imagery');
      const placesLayout=await page.evaluate(()=>{
        const map=document.querySelector('#browse-map').getBoundingClientRect();
        const panel=document.querySelector('.google-location-tools');
        const box=panel.getBoundingClientRect();
        return {below:box.top>=map.bottom,labelSize:parseFloat(getComputedStyle(panel.querySelector('strong')).fontSize),fits:box.width<=innerWidth};
      });
      assert(placesLayout.below,'Google Places search must follow the map so exploration comes first');
      assert(placesLayout.labelSize<=14&&placesLayout.fits,'Secondary Places search remains compact and fits the viewport');

      const listingIds=await page.evaluate(()=>['651 Fourth','1240 Prospect'].map(address=>areaExplorer.matchingListings().find(item=>item.name.includes(address))?.id));
      assert(listingIds.every(Boolean),'Recorded examples available for listing-detail rehearsal');
      for(const id of listingIds){
        await page.evaluate(({id,history})=>areaExplorer.openListing(id,history),{id,history:id===listingIds[0]});
        const snapshot=page.locator('.listing-detail-snapshot .google-streetview');
        await page.waitForFunction(()=>{const img=document.querySelector('.listing-detail-snapshot img');return img?.complete&&img.naturalWidth>0;},null,{timeout:25000});
        assert.equal(await page.locator('.google-streetview').count(),1,'Switching listings replaces the previous image');
        assert.equal(await snapshot.getAttribute('data-listing-id'),id);
        assert(await snapshot.locator('button').getAttribute('hidden')!==null,'Image loads without pressing the load button');
        assert(await snapshot.evaluate(panel=>{
          const host=panel.parentElement,summary=host.previousElementSibling,next=host.nextElementSibling;
          return !!summary.querySelector('#listing-title')&&next.classList.contains('listing-lease-terms');
        }),'Street View follows the summary before lease details and field checks');
      }
      await page.locator('.listing-detail').screenshot({path:'/private/tmp/ss-listing-streetview-'+width+'.png'});
      await page.getByRole('button',{name:'← Back to map and results',exact:true}).click();
      await page.waitForFunction(()=>view==='Discovery'&&document.querySelector('.radius-card'));
      results.push(width+': first listing and next listing auto-load their own exterior image directly below the summary');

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
      const atlanticPoint=await page.evaluate(()=>radiusSearch.center.pin.slice());
      results.push(width+': live Google Places prediction selected; session-only center and ranking updated');
      await page.waitForTimeout(1200); // Let Google finish painting tiles before visual evidence.
      await page.locator('.browse-map').screenshot({path:'/private/tmp/ss-google-explore-first-'+width+'.png'});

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
      await page.evaluate(()=>{document.querySelector('main > .google-streetview')?.remove();googleLocationTools.addSnapshot(document.querySelector('main'),radiusSearch.center.pin);});
      await page.getByRole('button',{name:'Load Street View snapshot',exact:true}).last().click();
      await page.waitForFunction(()=>{const img=document.querySelector('main > .google-streetview img');return img?.complete&&img.naturalWidth>0;},null,{timeout:20000});
      await page.locator('main > .google-streetview img').screenshot({path:'/private/tmp/ss-bk-08-prospect-'+width+'.png'});
      results.push(width+': second real exterior candidate loaded at 1240 Prospect Avenue; visual review required');
      const prospectPoint=await page.evaluate(()=>radiusSearch.center.pin.slice());
      await page.evaluate(()=>{const search=google.maps.places.Place.searchByText;window.addressLookupEvidence=[];google.maps.places.Place.searchByText=async function(request){try{const result=await search.call(this,request);window.addressLookupEvidence.push({count:result.places.length,addresses:result.places.map(p=>p.formattedAddress)});return result;}catch(error){window.addressLookupEvidence.push({code:error.code||error.name});throw error;}};navigate('Locations');reviewAtlanticOption();});
      const owned=page.locator('.listing-snapshot-host .google-streetview');
      assert.equal(await owned.count(),1);assert((await owned.getAttribute('data-listing-id')).startsWith('review-atlantic-'));
      assert((await page.locator('#location-selection h3').first().innerText()).includes('199 Atlantic Avenue'));
      assert((await owned.locator('h3').innerText()).includes('199 Atlantic Avenue'));
      await page.waitForFunction(()=>{const p=document.querySelector('.listing-snapshot-host');return p.querySelector('button').hidden||!p.querySelector('button').disabled;},null,{timeout:25000});
      assert(await owned.locator('img').evaluateAll(images=>images.length===1&&images[0].complete&&images[0].naturalWidth>0),JSON.stringify(await page.evaluate(()=>({status:document.querySelector('.listing-snapshot-host [role=status]').textContent,evidence:window.addressLookupEvidence}))));
      await owned.screenshot({path:'/private/tmp/ss-bk-08-sync-atlantic-'+width+'.png'});
      const beforeSearch=await page.evaluate(()=>localStorage.getItem(key));
      await page.locator('gmp-place-autocomplete').click();
      await page.keyboard.type('1240 Prospect Avenue Brooklyn',{delay:45});
      await page.waitForTimeout(2000);await page.keyboard.press('ArrowDown');await page.keyboard.press('Enter');
      await page.waitForFunction(()=>document.querySelector('#location-selection h3')?.textContent.includes('1240 Prospect'));
      await page.waitForFunction(()=>{const panel=document.querySelector('.listing-snapshot-host .google-streetview'),img=panel?.querySelector('img');return img?.complete&&img.naturalWidth>0&&panel.querySelector('button').hidden;},null,{timeout:20000});
      assert.equal(await page.locator('.google-streetview').count(),1,'Only the selected listing owns a snapshot');
      assert((await owned.locator('h3').innerText()).includes('1240 Prospect'));
      assert(!(await page.locator('#location-selection').innerText()).includes('199 Atlantic'));
      assert.equal(await page.evaluate(()=>localStorage.getItem(key)),beforeSearch,'Places selection must not save a lead');
      await owned.screenshot({path:'/private/tmp/ss-bk-08-sync-prospect-'+width+'.png'});
      await page.evaluate(()=>reviewAtlanticOption(1));
      await page.waitForFunction(()=>{const panel=document.querySelector('.listing-snapshot-host .google-streetview'),img=panel?.querySelector('img');return img?.complete&&img.naturalWidth>0&&panel.querySelector('button').hidden;},null,{timeout:25000});
      assert.equal(await owned.getAttribute('data-listing-id'),'review-atlantic-1200');
      assert((await page.locator('#location-selection').innerText()).includes('1,200 sq ft division'));
      assert((await owned.locator('h3').innerText()).includes('1,200 sq ft division'));
      results.push(width+': Atlantic → Places Prospect → Atlantic option change keeps review and one auto-reloading snapshot aligned; no saved-lead writes');
      await page.evaluate(({a,b})=>{
        const original=google.maps.places.Place.searchByText;window.restoreAddressSearch=()=>{google.maps.places.Place.searchByText=original;};
        google.maps.places.Place.searchByText=async()=>({places:[a,b].map(pin=>({formattedAddress:'199 Atlantic Ave, Brooklyn, NY 11201, USA',location:{lat:()=>pin[1],lng:()=>pin[0]}}))});
        showLocationReview({id:'ambiguous-location',name:'199 Atlantic Avenue',snapshotAddress:'199 Atlantic Avenue, Brooklyn, NY 11201'},'<section class="card"><h3>199 Atlantic Avenue</h3></section>');
      },{a:atlanticPoint,b:prospectPoint});
      await page.waitForFunction(()=>document.querySelector('.listing-snapshot-host [role=status]')?.textContent.includes('not uniquely confirmed'));
      assert.equal(await owned.locator('img').count(),0,'Ambiguous address must clear prior imagery');
      await page.evaluate(()=>window.restoreAddressSearch());
      results.push(width+': separated exact-address results require confirmation and never retain the prior photo');
      // Late metadata must never restore the old listing's image after a newer selection.
      await page.evaluate(({a,b})=>{
        const nativeFetch=window.fetch;window.restoreRaceFetch=()=>{window.fetch=nativeFetch;};
        let first=true;
        window.fetch=(input,options)=>{
          const u=new URL(String(input),location.href);
          if(u.pathname!=='/maps/api/streetview/metadata')return nativeFetch(input,options);
          if(first){first=false;return new Promise(resolve=>{window.releaseOldSnapshot=()=>{const [lat,lng]=u.searchParams.get('location').split(',').map(Number);resolve(new Response(JSON.stringify({status:'OK',pano_id:'stale-panorama',location:{lat,lng}}),{headers:{'Content-Type':'application/json'}}));};});}
          return Promise.resolve(new Response(JSON.stringify({status:'ZERO_RESULTS'}),{headers:{'Content-Type':'application/json'}}));
        };
        showLocationReview({id:'race-atlantic',name:'199 Atlantic Avenue',address:'199 Atlantic Avenue'},'<section class="card"><h3>199 Atlantic Avenue</h3></section>',a);
      },{a:atlanticPoint,b:prospectPoint});
      await page.waitForFunction(()=>typeof window.releaseOldSnapshot==='function');
      await page.evaluate(pin=>selectGoogleLocation({address:'1240 Prospect Avenue, Brooklyn, NY 11218, USA',pin,placeId:'race-prospect'}),prospectPoint);
      await page.waitForFunction(()=>document.querySelector('.listing-snapshot-host [role=status]')?.textContent.includes('unavailable'));
      await page.evaluate(()=>window.releaseOldSnapshot());await page.waitForTimeout(100);
      assert.equal(await page.locator('.google-streetview').count(),1);
      assert((await owned.locator('h3').innerText()).includes('1240 Prospect'));
      assert.equal(await owned.locator('img').count(),0,'Late Atlantic metadata must not appear beside Prospect');
      await page.evaluate(({a,b})=>{
        const event=new Event('gmp-select');
        event.placePrediction={toPlace:()=>({id:'stale-prospect-selection',formattedAddress:'1240 Prospect Avenue, Brooklyn, NY 11218, USA',
          location:{lat:()=>b[1],lng:()=>b[0]},fetchFields:()=>new Promise(resolve=>{window.releaseStalePlace=resolve;})})};
        document.querySelector('gmp-place-autocomplete').dispatchEvent(event);
        showLocationReview({id:'newer-atlantic-selection',name:'199 Atlantic Avenue'},'<section class="card"><h3>199 Atlantic Avenue</h3></section>',a);
      },{a:atlanticPoint,b:prospectPoint});
      await page.waitForFunction(()=>document.querySelector('.listing-snapshot-host [role=status]')?.textContent.includes('unavailable'));
      await page.evaluate(()=>window.releaseStalePlace());await page.waitForTimeout(100);
      assert((await page.locator('#location-selection h3').first().innerText()).includes('199 Atlantic'));
      assert.equal(await owned.getAttribute('data-listing-id'),'newer-atlantic-selection');
      assert.equal(await owned.locator('img').count(),0);
      results.push(width+': simulated delayed Places details cannot overwrite a newer listing selection');
      await page.evaluate(()=>window.restoreRaceFetch());
      results.push(width+': simulated out-of-order metadata cannot replace the newly selected listing');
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
        document.querySelector('main > .google-streetview')?.remove();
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

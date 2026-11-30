// Optional local register acceptance test; researched records remain ignored and untracked.
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const assert=require('node:assert/strict'),fs=require('node:fs');
const base=process.env.EXPLORER_URL||'http://127.0.0.1:8986';
const output=process.env.RESEARCH_OUTPUT||'/private/tmp/ss-research-map';fs.mkdirSync(output,{recursive:true});
(async()=>{
 const response=await fetch(base+'/api/local-research');assert.equal(response.status,200);
 const data=await response.json();assert.equal(data.records.length,14);
 assert.equal(data.records.filter(row=>row.location.pin).length,9);
 assert(data.records.every(row=>row.confirmedOn===null&&row.monthly===undefined&&row.permission===undefined));
 assert.equal((await fetch(base+'/api/local-research',{headers:{Origin:'https://example.test'}})).status,403);
 assert.equal((await fetch(base+'/.inventory-local/storefront-inventory.json')).status,404);
 const browser=await chromium.launch({channel:'chrome'}),results=[];
 try{
  for(const [device,width,height] of [['phone',402,874],['desktop',1280,900]]){
   const context=await browser.newContext({viewport:{width,height}});await context.route(/^https:/,route=>route.abort());
   const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
   await page.goto(base+'/?research=1');await page.evaluate(()=>localResearch.ready);
   if(await page.getByRole('button',{name:'Show results',exact:true}).isVisible())await page.getByRole('button',{name:'Show results',exact:true}).click();
   await page.locator('.explorer-listings #local-research-controls').waitFor();
   assert((await page.locator('#local-research-controls').innerText()).includes('9 mapped unit leads · 5 unplaced'));
   assert((await page.locator('.local-research-pin').count())>0);
   assert((await page.locator('.local-research-pin').count())<=8);
   assert.equal(await page.evaluate(()=>curatedStorefronts.active().length),0);
   assert.equal(await page.evaluate(()=>areaExplorer.matchingListings().filter(item=>item.id.startsWith('research-')).length),9);
   await page.screenshot({path:output+'/'+device+'-research-map.png',fullPage:true});
   if(await page.getByRole('button',{name:'Show map',exact:true}).isVisible())await page.getByRole('button',{name:'Show map',exact:true}).click();
   await page.locator('.local-research-pin button').first().click();
   assert((await page.locator('.local-research-preview .local-research-unit').count())>=1);
   await page.locator('[data-close-research]').click();
   if(await page.getByRole('button',{name:'Show results',exact:true}).isVisible())await page.getByRole('button',{name:'Show results',exact:true}).click();
   await page.locator('#local-research-controls summary').click();
   await page.locator('[data-open-research="research-231-5th-a"]').click();
   assert.equal(await page.locator('.local-research-preview .local-research-unit').count(),2);
   const unitB=page.locator('.local-research-preview .local-research-unit').filter({has:page.getByRole('heading',{name:'231 5th Avenue · Space B',exact:true})});
   assert((await unitB.innerText()).includes('Approximate parcel point'));
   await unitB.getByRole('button',{name:'Inspect property',exact:true}).click();
   assert((await page.locator('#location-selection').innerText()).includes('Research only'));
   assert.equal(await page.locator('#location-selection input[name=monthly]').inputValue(),'');
   assert.equal(await page.locator('#location-selection input[name=sf]').inputValue(),'');
   assert((await page.locator('#location-selection a').filter({hasText:'Directions by address'}).getAttribute('href')).includes('231%205th%20Avenue'));
   await page.evaluate(()=>navigate('Discovery'));
   if(await page.getByRole('button',{name:'Show results',exact:true}).isVisible())await page.getByRole('button',{name:'Show results',exact:true}).click();
   await page.locator('#show-local-research').uncheck();assert.equal(await page.locator('.local-research-pin').count(),0);
   await page.locator('#show-local-research').check();assert((await page.locator('.local-research-pin').count())>0);
   await page.locator('#local-research-controls summary').click();
   await page.locator('[data-open-research="research-651-4th-c"]').click();
   assert.equal(await page.locator('.local-research-preview .local-research-unit').count(),3);
   assert((await page.locator('.local-research-preview').innerText()).includes('No reliable point matched'));
   const panel=await page.locator('.local-research-preview').boundingBox();assert(panel.height<=height*.56,'Research details must stay bounded');
   const heading=await page.locator('.local-research-preview h3').first().boundingBox();
   const search=await page.locator('#search-map-area').boundingBox();
   if(search)assert(search.y+search.height<=heading.y || search.y>=heading.y+heading.height || search.x+search.width<=heading.x || search.x>=heading.x+heading.width,'Map search obscures research heading');
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
   await page.screenshot({path:output+'/'+device+'-unplaced-units.png',fullPage:true});
   await page.evaluate(()=>{
    // Isolate the Google on/emit-only contract at the research cleanup boundary.
    // Leaflet's own layer disposal still needs its real detach method.
    const previous=browseMap,detach=previous.off;navigate('Locations');
    Object.defineProperty(previous,'off',{configurable:true,get(){
      const caller=new Error().stack.split('\n')[2]||'';
      return caller.includes('/local-research.js:')?undefined:detach;
    }});
    navigate('Discovery');
   });
   assert((await page.locator('.local-research-pin').count())>0,'Research pins must survive a provider without off');
   assert.deepEqual(errors,[]);
   results.push({device,result:'passed',checks:'9 mapped records / 8 address pins; separate suites; 5 unplaced; directions and property review; unknown financial fields; independent toggle; on/emit-only provider cleanup simulation; no shared promotion, private endpoint leak, overflow or runtime errors'});
   await context.close();
  }
  const failureContext=await browser.newContext({viewport:{width:402,height:874}});
  await failureContext.route('**/api/local-research',route=>route.fulfill({status:503,body:'Unavailable'}));
  await failureContext.route(/^https:/,route=>route.abort());
  const failurePage=await failureContext.newPage(),failureErrors=[];failurePage.on('pageerror',e=>failureErrors.push(e.message));
  await failurePage.goto(base);await failurePage.evaluate(()=>localResearch.ready);
  assert((await failurePage.locator('#local-research-controls').innerText()).includes('could not be loaded'));
  assert(await failurePage.locator('#browse-map').isVisible());assert.equal(await failurePage.locator('.local-research-pin').count(),0);
  assert.deepEqual(failureErrors,[]);await failureContext.close();
  results.push({device:'phone',result:'passed',checks:'Unavailable local research endpoint preserves usable base map and shows explicit error'});
  fs.writeFileSync(output+'/results.json',JSON.stringify(results,null,2));console.log(JSON.stringify(results,null,2));
 }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});

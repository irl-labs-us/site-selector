// Run against preview/local.mjs with no provider credentials. Requests stay on loopback.
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const base=process.env.EXPLORER_URL||'http://127.0.0.1:18978';
assert.equal(new URL(base).hostname,'127.0.0.1');
const output=process.env.SHOP_OUTPUT||'/private/tmp/site-selector-shop-location';
fs.mkdirSync(output,{recursive:true});
(async()=>{
 const browser=await chromium.launch({channel:'chrome'});
 const results=[];
 try {
  for(const [device,width,personal] of [['phone',390,false],['desktop',1280,false],['signed-in pilot',390,false],['profile',390,true]]){
   const context=await browser.newContext({viewport:{width,height:844}});
   const page=await context.newPage();page.setDefaultTimeout(5000);
   const errors=[],puts=[];let profileReads=0,waitPut=null,putStarted=null,profileCopy=null,waitGet=null,getStarted=null;
   page.on('pageerror',e=>errors.push(e.message));
   await page.route('**/*',async route=>{
    const url=new URL(route.request().url());
    if(url.origin!==new URL(base).origin)return route.abort();
    if(device==='signed-in pilot'&&url.pathname==='/api/worksheet'){errors.push('Pilot worksheet request');return route.abort();}
    if(personal&&url.pathname==='/api/worksheet'){
     if(route.request().method()==='DELETE')profileCopy=null;
     if(route.request().method()==='PUT'){
      profileCopy=route.request().postDataJSON();puts.push(profileCopy);if(putStarted)putStarted();
      if(waitPut)await waitPut;
     }
     if(route.request().method()==='GET'){
      profileReads++;if(getStarted)getStarted();if(waitGet)await waitGet;
      if(profileCopy)return route.fulfill({json:profileCopy});
     }
     return route.fulfill({status:204});
    }
    if((personal||device==='signed-in pilot')&&url.pathname==='/'){
     const html=fs.readFileSync(path.join(__dirname,'../../prototype/index.html'),'utf8');
     return route.fulfill({contentType:'text/html',body:html.replace('<html lang="en"','<html data-profile-figures="'+(personal?'enabled':'session')+'" data-scope="shop-test" data-owner="synthetic" data-until="'+(Date.now()+600000)+'" lang="en"')});
    }
    return route.continue();
   });
   await page.goto(base,{waitUntil:'domcontentloaded'});
   const button=name=>page.getByRole('button',{name,exact:true});
   const open=async()=>{
    if(!await page.locator('#edit-shop').isVisible()){
     await page.locator('.app-tools summary').click();await page.locator('[data-explorer-calculator]').first().click();
    }
    await page.locator('#edit-shop').click();
   };
   await open();
   assert.equal(profileReads,0,'Opening the calculator must wait for an explicit profile read');
   if(!personal)assert.equal(await page.locator('#save-figures').count(),0);
   await button('Cancel').click();
   await page.locator('#estimate-source').selectOption('example');
   assert.equal(await page.locator('[name=origin]').inputValue(),'');
   assert.match(await page.locator('#scenario-results').innerText(),/Example.*2,500/);
   await page.locator('#estimate-source').selectOption('shop');
   await open();
   assert(await page.locator('#origin-search').isVisible());
   assert.equal(await page.locator('#origin-search').evaluate(el=>!!el.closest('details')),false);
   const origin=()=>page.locator('[name=origin]').inputValue();
   const candidate=await page.locator('[name=candidate]').inputValue();
   await page.locator('[name=ticket]').fill('8');
   await page.locator('[name=transactions]').fill('2500');
   await page.locator('#origin-search').fill('5205 Fifth Avenue');
   assert.equal(await origin(),'');
   assert.match(await page.locator('#origin-suggestion').innerText(),/^5th Ave/);
   await page.locator('#origin-search').press('Enter');
   assert(await page.locator('#shop-setup').isVisible());assert.equal(await origin(),'');
   await button('Save in this tab and return').click();
   assert(await page.locator('#shop-setup').isVisible());
   assert.match(await page.locator('#origin-status').innerText(),/Confirm a location/);
   if(personal){await button('Save to my profile').click();assert.equal(puts.length,0);}
   await button('Confirm location').click();
   const first=await origin();assert(first);
   await button('Save in this tab and return').click();
   assert.equal(await page.locator('#shop-setup').isVisible(),false);
   await open();
   await page.locator('#origin-search').fill('461 Sixth Avenue');
   assert.equal(await origin(),first);
   await button('Change stretch').click();
   assert(await page.locator('#origin-choice').isVisible());
   const second=await page.locator('#origin-choice option').nth(2).getAttribute('value');
   await page.locator('#origin-choice').selectOption(second);
   assert.equal(await origin(),first);
   await button('Confirm location').click();assert.equal(await origin(),second);
   await page.locator('[name=ticket]').fill('9');
   await button('Cancel').click();
   assert.equal(await origin(),first);assert.equal(await page.locator('[name=ticket]').inputValue(),'8');
   assert.equal(await page.locator('[name=candidate]').inputValue(),candidate);
   await open();await page.locator('#origin-search').fill('461 Sixth Avenue');await button('Confirm location').click();
   await page.keyboard.press('Escape');assert.equal(await origin(),first);
   await open();await page.locator('#origin-search').fill('unmapped test street');
   assert.match(await page.locator('#origin-suggestion').innerText(),/No matching/);assert.equal(await origin(),first);
   await page.locator('#origin-search').fill('');assert.equal(await origin(),first);
   await page.locator('#origin-search').fill('461 Sixth Avenue');await button('Cancel search').click();assert.equal(await origin(),first);
   if(personal){
    page.once('dialog',dialog=>dialog.accept());
    await button('Save to my profile').click();await page.locator('#shop-setup').waitFor({state:'hidden'});
    assert.equal(puts.at(-1).scenario.origin,first);
    await open();
    let release;waitPut=new Promise(resolve=>{release=resolve;});
    const started=new Promise(resolve=>{putStarted=resolve;});
    page.once('dialog',dialog=>dialog.accept());
    await button('Save to my profile').click();await started;
    await page.locator('#origin-search').fill('461 Sixth Avenue');
    release();waitPut=null;
    await page.waitForFunction(()=>!document.querySelector('#save-figures').disabled);
    assert(await page.locator('#shop-setup').isVisible());assert.equal(await origin(),first);
    await button('Cancel search').click();
    profileCopy={scenario:{origin:first,ticket:7,transactions:2500}};
    page.once('dialog',dialog=>dialog.accept());
    await button('Open saved figures').click();
    await page.waitForFunction(()=>document.querySelector('[name=ticket]').value==='7');
    assert.equal(await origin(),first);
    assert.equal(await page.locator('#origin-search').inputValue(),'');
    let releaseGet;waitGet=new Promise(resolve=>{releaseGet=resolve;});
    const getBegan=new Promise(resolve=>{getStarted=resolve;});
    page.once('dialog',dialog=>dialog.accept());
    await button('Open saved figures').click();await getBegan;
    await page.locator('#origin-search').fill('461 Sixth Avenue');
    releaseGet();waitGet=null;
    await page.waitForFunction(()=>!document.querySelector('#load-figures').disabled);
    assert.equal(await page.locator('#origin-search').inputValue(),'461 Sixth Avenue');
    assert.equal(await origin(),first);
    await button('Cancel search').click();
    page.once('dialog',dialog=>dialog.accept());
    await button('Delete saved figures').click();
    await page.waitForFunction(()=>document.querySelector('#worksheet-status').textContent.includes('deleted'));
    assert.equal(profileCopy,null);
    await page.locator('[name=ticket]').fill('8');
   }
   await page.locator('#origin-search').fill('5205 Fifth Avenue');
   await page.screenshot({path:output+'/'+device+'-suggestion.png'});
   await button('Cancel search').click();await button('Save in this tab and return').click();
   await page.reload({waitUntil:'domcontentloaded'});await open();
   assert.equal(await origin(),first);assert.equal(await page.locator('[name=ticket]').inputValue(),'8');
   await button('Cancel').click();
   await page.locator('#estimate-source').selectOption('example');
   assert.match(await page.locator('#scenario-results').innerText(),/Example.*2,500/);
   await page.locator('[data-projection=orders]').fill('2345');
   assert.match(await page.locator('#scenario-results').innerText(),/Example.*5,260/);
   await page.locator('#estimate-source').selectOption('projection');
   assert.equal(await page.locator('[data-projection=orders]').inputValue(),'');
   for(const [key,value] of Object.entries({orders:2000,ticket:8,labor:7000,costs:4500,profit:2000}))
     await page.locator('[data-projection='+key+']').fill(String(value));
   assert.match(await page.locator('#scenario-results').innerText(),/Projection.*2,500/);
   assert.equal(await page.locator('[data-apply-rent-filter]').count(),0);
   assert.equal(await page.evaluate(()=>JSON.stringify(localStorage).includes('2345')),false);
   assert.equal(await page.evaluate(()=>JSON.stringify(deviceWorkspace()).includes('2345')),false);
   await page.reload({waitUntil:'domcontentloaded'});
   assert.equal(await page.locator('#estimate-source').inputValue(),'projection');
   await page.locator('#estimate-source').evaluate(el=>{el.value='example';el.dispatchEvent(new Event('change',{bubbles:true}));});
   assert.equal(await page.locator('[data-projection=orders]').inputValue(),'2345');
   assert.deepEqual(errors,[]);
   results.push(device+': visible search, confirmation, cancel/escape, recovery, save and reload');
   await context.close();
  }
 } finally {await browser.close();}
 console.log(JSON.stringify({passed:results},null,2));
})().catch(error=>{console.error(error);process.exitCode=1;});

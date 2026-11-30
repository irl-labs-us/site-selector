// All injected listings are synthetic QA fixtures, never distributed inventory.
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const assert=require('node:assert/strict'),fs=require('node:fs');
const base=process.env.EXPLORER_URL||'http://127.0.0.1:8986';
const output=process.env.INVENTORY_OUTPUT||'/private/tmp/ss-inventory-qa';
fs.mkdirSync(output,{recursive:true});
(async()=>{
 const browser=await chromium.launch({channel:'chrome'}),results=[];
 try{
  for(const [device,width,height] of [['phone',402,874],['desktop',1280,900]]){
   const context=await browser.newContext({viewport:{width,height}});
   await context.route(/^https:/,route=>route.abort());
   const page=await context.newPage(),errors=[];page.on('pageerror',error=>errors.push(error.message));
   await page.goto(base);await page.locator('#explorer-toolbar').waitFor();
   assert.equal(await page.evaluate(()=>curatedStorefronts.active().length),0);
   await page.evaluate(()=>{
    const now=new Date('2026-12-10T17:00:00Z');
    const grant={status:'granted',scope:'shared-pilot',reference:'synthetic-only'};
    const evidence={evidenceType:'advertised',sourceUrl:'https://example.test/synthetic',observedOn:'2026-11-29',checkedOn:'2026-12-10'};
    const row={...evidence,id:'fixture',address:'Synthetic QA storefront',unit:'Suite A',areaId:'360470009002',
      pin:[-73.98,40.685],precision:'address',status:'active',permission:grant,evidenceType:'confirmed',confirmedOn:'2026-12-01',
      facts:{monthly:{...evidence,value:4000,permission:grant,observedOn:'2026-11-20',checkedOn:'2026-11-20'},
        sf:{...evidence,value:900,permission:grant,scope:'Ground floor; synthetic'}}};
    const active=curatedStorefronts.active,reviewed=curatedStorefronts.reviewed;
    curatedStorefronts.active=()=>active([row],now);curatedStorefronts.reviewed=()=>reviewed([row],now);
    window.inventoryFixture=row;window.inventoryFixtureNow=now;window.inventoryFixtureActive=active;
    areaExplorer.openListing('shared-fixture');
   });
   await page.locator('#listing-title').waitFor();
   assert((await page.locator('.listing-detail').innerText()).includes('Rent unknown'));
   await page.getByText('Evidence and dates',{exact:true}).click();
   const detail=await page.locator('.listing-detail').innerText();
   assert(detail.includes('Availability confirmed'));assert(detail.includes('2026-12-01'));
   assert(detail.includes('Needs recheck; excluded from calculations'));assert(detail.includes('900 sq ft'));
   await page.screenshot({path:output+'/'+device+'-synthetic-detail.png',fullPage:true});
   await page.evaluate(()=>{navigate('Locations');showCuratedOffer(curatedStorefronts.active()[0]);});
   assert((await page.locator('#location-selection').innerText()).includes('Availability confirmed'));
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
   await page.locator('#location-selection').getByText('Edit and save privately',{exact:true}).click();
   await page.getByRole('button',{name:'Save private lease details',exact:true}).click();
   assert.equal(await page.evaluate(()=>s.leads.find(item=>item.curatedId==='fixture').inventoryEvidence.factEvidence.monthly.checkedOn),'2026-11-20');
   const savedId=await page.evaluate(()=>s.leads.find(item=>item.curatedId==='fixture').id);
   await page.reload();
   assert.equal(await page.evaluate(id=>s.leads.find(item=>item.id===id).inventoryEvidence.confirmedOn,savedId),'2026-12-01');
   await page.evaluate(id=>areaExplorer.openListing(id),savedId);
   await page.getByText('Additional lease terms and private edits',{exact:true}).click();
   await page.getByText('Original shared evidence snapshot',{exact:true}).click();
   assert((await page.locator('.listing-detail').innerText()).includes('Historical source evidence saved with this private copy'));
   assert.deepEqual(errors,[]);
   results.push({device,result:'passed',coverage:'Synthetic confirmed offer in both detail paths; stale rent unknown; source failure unit-tested; original claim dates persist after private save/reload; no overflow or runtime errors'});
   await context.close();

  }
  if(process.env.CURATOR_REVIEW){
   const context=await browser.newContext({viewport:{width:402,height:874}});
   const page=await context.newPage();
   await page.goto(require('node:url').pathToFileURL(process.env.CURATOR_REVIEW).href);
   assert.equal(await page.locator('article').count(),14);
   await page.locator('#search').fill('231 5th');
   assert.equal(await page.locator('article:visible').count(),2);
   await page.locator('#search').fill('');
   await page.locator('#state').selectOption('needs recheck');
   assert.equal(await page.locator('article:visible').count(),0);
   await page.locator('#state').selectOption('');
   assert(await page.getByText('14 leads shown',{exact:true}).isVisible());
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
   await page.screenshot({path:output+'/phone-private-curator.png',fullPage:true});
   results.push({device:'phone',result:'passed',coverage:'Private curator page: 14 records, two suites, search/state filtering and no overflow'});
   await context.close();
  }
  fs.writeFileSync(output+'/results.json',JSON.stringify(results,null,2));console.log(JSON.stringify(results,null,2));
 }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});

// SS-BK-17 Blocks journey. Run against a local preview with EXPLORER_URL and, optionally, PLAYWRIGHT_MODULE
// and EXPLORER_OUTPUT (screenshots). External requests are blocked; map tiles may be blank.
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const base=process.env.EXPLORER_URL||'http://127.0.0.1:8977';
const output=process.env.EXPLORER_OUTPUT||'/private/tmp/site-selector-cafe-blocks';
fs.mkdirSync(output,{recursive:true});
const storage='site-selector-workspace-v1-exploration-v1';
const savedSearch=radius=>JSON.stringify({version:1,settings:{areas:[],minTraffic:'',minIncome:'',maxRent:'',minArea:'',maxArea:'',
  includeUnknownRent:true,includeUnknownArea:true,showResearch:true,evidence:'any',mapBounds:null,mapView:null,interestsOnly:false,withLead:false,block:null,mode:'list'},
  radius:{miles:.5,day:'weekday',showPlaces:false,...radius}});
(async()=>{
  const browser=await chromium.launch();
  try{
    for(const [device,width,height] of [['phone',390,844],['desktop',1280,900]]){
      const shot=name=>page.screenshot({path:output+'/'+device+'-'+name+'.png',fullPage:name.includes('detail')});
      const context=await browser.newContext({viewport:{width,height},hasTouch:device==='phone'});
      await context.route(/^https:/,route=>route.abort());
      let page=await context.newPage();
      page.setDefaultTimeout(8000);
      const errors=[];
      const watch=p=>p.on('pageerror',error=>errors.push(error.message));
      watch(page);
      const showList=async()=>{const b=page.getByRole('button',{name:'Show results'});if(await b.isVisible())await b.click();};
      await page.goto(base);await page.locator('.cafe-card').first().waitFor({state:'attached'});await showList();

      // 1. Blocks opens ranked by the café model, with no reset notice for a new visitor.
      await assert.doesNotReject(page.getByRole('heading',{name:'Blocks ranked by the café model'}).waitFor());
      assert.equal(await page.locator('.cafe-notice').count(),0);
      assert.match(await page.locator('.cafe-card small').first().innerText(),/Rank 1 of 9,463 · Top 10%/);
      assert.equal(await page.locator('.cafe-card').count(),5);
      assert.match(await page.locator('.list-heading p').innerText(),/9,463 commercial block faces/);
      await shot('1-blocks');

      // 2. Café-status chips filter the list.
      await page.locator('[data-cafe-chip="unclear"]').click();
      await page.locator('[data-cafe-chip="unclear"][aria-pressed="true"]').waitFor();
      for(const text of await page.locator('.cafe-card .cafe-status').allInnerTexts())assert.equal(text,'Unclear');
      assert.match(await page.locator('.list-heading p').innerText(),/1,239 commercial block faces/);
      await shot('2-unclear');

      // 3. The block detail names the places that may be cafés and shows every input.
      const title=await page.locator('.cafe-card .block-title').first().innerText();
      await page.locator('.cafe-card .block-title').first().click();
      await page.locator('#cafe-block-title').waitFor();
      assert.equal(await page.locator('#cafe-block-title').innerText(),title);
      assert.match(await page.locator('.cafe-places h3').innerText(),/Places that may be cafés/);
      assert(await page.locator('.cafe-places li').count()>=1);
      assert.equal(await page.locator('.cafe-input').count(),13);
      assert.match(await page.locator('.cafe-footnote').innerText(),/not how a new café would do/);
      await page.getByRole('button',{name:'Save this block'}).click();
      await page.getByRole('button',{name:'Remove from saved blocks'}).first().waitFor();
      await shot('3-detail');
      await page.goBack();await page.locator('.cafe-card').first().waitFor({state:'attached'});await showList();

      // 4. Sliders nudge the order; the list says the order is the owner's; restoring brings back the model's.
      await page.getByRole('button',{name:'Filters & priorities'}).click();
      const tab=page.getByRole('button',{name:'Priorities',exact:true});if(await tab.isVisible())await tab.click();
      await page.locator('#cafe-weight-foot_traffic').fill('2');
      await page.locator('#filter-fields .cafe-adjust-note strong').waitFor();
      assert.match(await page.locator('#filter-result-count').innerText(),/ranked blocks/);
      await shot('4-filters');
      await page.getByRole('button',{name:'Show blocks'}).click();
      await page.locator('.cafe-adjusted').waitFor({state:'attached'});await showList();
      assert.match(await page.locator('.cafe-adjusted').innerText(),/Foot traffic counts for more than in the café model, so this order is yours, not the model’s/);
      assert.match(await page.locator('.cafe-card small').first().innerText(),/Adjusted rank/);
      await shot('5-adjusted');
      await page.getByRole('button',{name:'Restore the café model’s order'}).click();
      await page.locator('.cafe-adjusted').waitFor({state:'detached'});
      assert.doesNotMatch(await page.locator('.cafe-card small').first().innerText(),/Adjusted/);

      // 5. A visitor with custom 60/20/20 weights sees the reset notice once.
      await page.close();
      page=await context.newPage();watch(page);
      await page.addInitScript(([key,value])=>{if(!sessionStorage.getItem('seeded')){localStorage.setItem(key,value);sessionStorage.setItem('seeded','1');}},
        [storage,savedSearch({compositeProfileVersion:3,weights:{traffic:80,households:0,jobs:0,wealth:10,destinations:0,transit:0,cafes:0,trend:0,rent:0,retail:10}})]);
      await page.goto(base);await page.locator('.cafe-card').first().waitFor({state:'attached'});await showList();
      assert.match(await page.locator('.cafe-notice').first().innerText(),/Blocks now ranks by the café model/);
      await shot('6-reset-notice');
      await page.reload();await page.locator('.cafe-card').first().waitFor({state:'attached'});await showList();
      assert.equal(await page.locator('.cafe-notice').count(),0);

      // 6. Inside Prospect Park no commercial block is ranked: an empty state, not the old score.
      await page.close();
      page=await context.newPage();watch(page);
      await page.addInitScript(([key,value])=>localStorage.setItem(key,value),
        [storage,savedSearch({compositeProfileVersion:4,miles:.1,center:{label:'Prospect Park',pin:[-73.9690,40.6602]}})]);
      await page.goto(base);await page.locator('.cafe-empty').waitFor({state:'attached'});await showList();
      assert.match(await page.locator('.cafe-empty').innerText(),/No commercial blocks are ranked here/);
      await shot('7-empty');
      await page.locator('[data-widen-area]').click();
      await page.locator('.list-heading p').filter({hasText:'within 0.2 miles'}).waitFor();

      // 7. The hosted preview's Google Maps adapter can draw café lines inside a layer group.
      if(device==='desktop'){
        const drawn=await page.evaluate(async()=>{
          const made=[];
          class Fake{constructor(o){this.o=o;}addListener(){return {remove(){}};}setMap(m){this.map=m;}setOptions(o){Object.assign(this.o,o);}}
          window.google={maps:{Map:Fake,Polyline:class extends Fake{constructor(o){super(o);made.push(o);}},Marker:Fake,InfoWindow:Fake,Data:Fake,
            OverlayView:class{},SymbolPath:{CIRCLE:0},event:{trigger(){},clearInstanceListeners(){}}}};
          window.siteGoogleMapsKey='test-only';
          new Function(await (await fetch('google-map-adapter.js')).text())();
          const group=L.layerGroup();group.attach({native:{}});
          const line=L.polyline([[40.70,-73.99],[40.71,-73.99]],{color:'#225849',weight:3,opacity:.9}).addTo(group);
          let clicked=0;line.on('click',()=>clicked++);
          return {made:made.length,path:made[0]?.path,color:made[0]?.strokeColor,layers:group.getLayers().length,bounds:!!line.getBounds()};
        });
        assert.deepEqual(drawn,{made:1,path:[{lat:40.70,lng:-73.99},{lat:40.71,lng:-73.99}],color:'#225849',layers:1,bounds:true});
      }

      assert.deepEqual(errors,[]);
      console.log('PASS '+device+' café-model Blocks journey.');
      await context.close();
    }
  }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exit(1);});

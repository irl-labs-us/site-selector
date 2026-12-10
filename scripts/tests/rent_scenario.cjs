const {test}=require('node:test');
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');

// Run the real controller with a small form fixture; no browser, network or owner data.
function calculator(){
  const nodes=new Map(),storage=new Map([['site-selector-sales-response-offline','50']]);
  class Element{
    constructor(tag='div',id=''){this.tagName=tag.toUpperCase();this.id=id;this.children=[];this.dataset={};this.value='';this.defaultValue='';this.hidden=false;this.type='';if(id)nodes.set(id,this);}
    set innerHTML(html){
      this.html=html;
      for(const match of html.matchAll(/<(\w+)[^>]*\bid="([^"]+)"[^>]*>/g)){
        const node=new Element(match[1],match[2]);this.append(node);
        if(match[1]==='select')node.value=node.defaultValue=/<option value="([^"]+)"/.exec(html)?.[1]||'';
      }
    }
    get innerHTML(){return this.html||'';}
    append(...items){for(const item of items){if(item.parent)item.parent.children=item.parent.children.filter(x=>x!==item);this.children.push(item);item.parent=this;}}
    prepend(...items){for(const item of [...items].reverse()){this.append(item);this.children.pop();this.children.unshift(item);}}
    before(item){this.parent.append(item);}
    replaceChildren(...items){this.children=[];this.append(...items);if(this.tagName==='SELECT')this.value=items[0]?.value||'';}
    get elements(){return this.descendants().filter(x=>['INPUT','SELECT'].includes(x.tagName));}
    descendants(){return this.children.flatMap(x=>[x,...x.descendants()]);}
    querySelector(selector){
      if(selector==='fieldset')return this.children.find(x=>x.tagName==='FIELDSET');
      if(selector==='select')return this.descendants().find(x=>x.tagName==='SELECT');
      const key=this.id+selector;
      if(!nodes.has(key)){const node=new Element('div',key);this.append(node);}
      return nodes.get(key);
    }
    querySelectorAll(selector){return selector==='input'?this.descendants().filter(x=>x.tagName==='INPUT'):[];}
    get options(){return this.children;}
    get valueAsNumber(){return this.value===''?NaN:Number(this.value);}
    get validity(){const n=Number(this.value);return {valid:this.value==='' || Number.isFinite(n)&&(!this.min||n>=Number(this.min))&&(!this.max||n<=Number(this.max))&&(!(this.step==='1')||Number.isInteger(n))};}
    reset(){for(const el of this.elements)el.value=el.defaultValue;}
    setAttribute(){} insertAdjacentHTML(){} focus(){} addEventListener(){} dispatchEvent(){}
    showModal(){this.open=true;} close(){this.open=false;}
  }
  const get=id=>{if(!nodes.has(id))new Element('div',id);return nodes.get(id);};
  const form=new Element('form','scenario-form'),shop=new Element('fieldset'),site=new Element('fieldset');
  form.append(shop,site);
  for(const [parent,names] of [[shop,['origin','ticket','transactions','labor','costs','rent']],[site,['candidate','day','area','profit','newTicket','newLabor','newCosts']]]){
    for(const name of names){const select=['origin','candidate','day'].includes(name),el=new Element(select?'select':'input');el.name=name;el.type=select?'select-one':'number';if(name==='day')el.value=el.defaultValue='weekday';parent.append(el);}
  }
  get('scenario-heading').nextElementSibling=new Element();
  const document={body:new Element('body'),documentElement:{dataset:{}},createElement:tag=>new Element(tag),createDocumentFragment:()=>new Element('fragment')};
  const groups=[{properties:{geoid:'g1',weekdayTraffic:100,weekendTraffic:0}},{properties:{geoid:'g2',weekdayTraffic:200,weekendTraffic:null}}];
  const corridors=[['First St','A','B',-73.9,40.6,0,0,0,0,0,'g1'],['Second St','C','D',-73.8,40.7,0,0,0,0,0,'g2']];
  const context=vm.createContext({window:{},document,$:get,Option:function(text,value){const o=new Element('option');o.textContent=text;o.value=value;return o;},
    censusHeatmap:{features:groups},discoveryCorridors:corridors,eligibleCorridors:[true,true],brooklynLocationSearch:{normalize:s=>s.toLowerCase(),resolve:()=>[]},
    radiusSearch:{result:{recommendations:[]}},radiusRanking:()=>({recommendations:[]}),sessionStorage:{getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,v)},isScoutView:()=>true});
  vm.runInContext(fs.readFileSync('prototype/rent-scenario.js','utf8')+'\nwindow.testApi=rentScenario;',context);
  const api=context.window.testApi,mode=get('estimate-source');
  const projection=()=>form.elements.filter(x=>x.dataset.projection);
  const set=values=>{for(const el of projection())if(values[el.dataset.projection]!==undefined){el.value=String(values[el.dataset.projection]);el.oninput();}api.recalculate();};
  const select=value=>{mode.value=value;mode.onchange();};
  const json=x=>JSON.parse(JSON.stringify(x));
  return {api,get,form,groups,storage,mode,set,select,json,ids:corridors.map(row=>row.slice(0,5).join('|')),projection};
}
const assumptions={orders:2500,ticket:8,labor:9000,costs:5000,profit:3000};

test('explicit scenarios default without a shop/traffic prerequisite and keep blank distinct from zero',()=>{
  const c=calculator();assert.equal(c.mode.value,'projection');assert.equal(c.api.ceiling(),null);
  c.set(assumptions);assert.equal(c.api.ceiling(),3000);assert.match(c.get('scenario-results').textContent,/base-rent capacity/);
  c.set({orders:2000});assert.equal(c.api.ceiling(),-1000);assert.match(c.get('scenario-results').textContent,/shortfall/);
  c.set({orders:0,labor:0,costs:0,profit:0});assert.equal(c.api.ceiling(),0);
  c.set({orders:''});assert.equal(c.api.ceiling(),null);
  c.set({orders:-1});assert.equal(c.api.ceiling(),null);
  c.set({orders:1.5});assert.equal(c.api.ceiling(),null);
  c.set({orders:2500,ticket:0});assert.equal(c.api.ceiling(),null);
});

test('traffic/day/origin and obsolete response preferences cannot change an owner-entered result',()=>{
  const c=calculator();c.set(assumptions);
  c.api.chooseCandidate(c.ids[1]);c.set(assumptions);assert.equal(c.api.ceiling(),3000);
  for(const group of c.groups){group.properties.weekdayTraffic=null;group.properties.weekendTraffic=0;}
  c.api.restore({origin:c.ids[0],candidate:c.ids[1],day:'weekend',rent:99999}, {},'',c.json(c.api.projectionState()));
  assert.equal(c.api.ceiling(),3000);
  assert.equal(c.storage.get('site-selector-sales-response-offline'),'50');
  assert.equal(c.get('scenario-results').textContent.includes('Traffic ratio'),false);
});

test('legacy shop/site values stay reviewable without conversion or an automatic result',()=>{
  const c=calculator(),legacy={origin:c.ids[0],candidate:c.ids[1],day:'weekend',ticket:8,transactions:2000,labor:9000,costs:5000,rent:4000,area:800,profit:3000,newCosts:5500,newTicket:9,newLabor:9500};
  c.api.restore(legacy,{},'',{mode:'shop',drafts:{}});
  assert.deepEqual(c.json(c.api.values()),legacy);assert.equal(c.api.ceiling(),null);
  assert.match(c.get('scenario-results').textContent,/retired/);
  c.select('projection');assert(c.projection().every(el=>el.value===''));assert.equal(c.api.ceiling(),null);
  assert.deepEqual(c.json(c.api.values()),legacy);
});

test('separate location and example drafts survive restore without copying another location',()=>{
  const c=calculator();c.api.chooseCandidate(c.ids[0]);c.set(assumptions);
  c.select('example');assert.equal(c.api.ceiling(),2500);c.set({orders:2100});assert.equal(c.api.ceiling(),3300);
  c.api.chooseCandidate(c.ids[1]);c.select('projection');assert.equal(c.api.ceiling(),null);
  c.set({...assumptions,costs:6000});assert.equal(c.api.ceiling(),2000);
  const data=c.json(c.api.values()),sites=c.json(c.api.siteDrafts()),projection=c.json(c.api.projectionState()),active=c.api.activeSite();
  const reloaded=calculator();reloaded.api.restore(data,sites,active,projection);assert.equal(reloaded.api.ceiling(),2000);
  reloaded.api.chooseCandidate(c.ids[0]);assert.equal(reloaded.api.ceiling(),3000);
  reloaded.select('example');assert.equal(reloaded.api.ceiling(),3300);
});

test('retirement removes traffic conversion copy and explains cost boundaries',()=>{
  const html=fs.readFileSync('prototype/index.html','utf8'),js=fs.readFileSync('prototype/rent-scenario.js','utf8');
  assert(!js.includes('responseInput'));assert(!js.includes('trafficRatio'));
  assert(!html.includes('How foot traffic affects this estimate'));assert(html.includes('Count each cost once.'));
  assert(html.includes('Include your pay once in labor or other costs'));
});

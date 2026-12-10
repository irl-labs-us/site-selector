// Shared browser/API contract. Owner inputs only; this module does not rank locations.
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.cafeSetupModel = api;
})(typeof globalThis === 'object' ? globalThis : this, function () {
  'use strict';
  const days = ['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'];
  const goals = {
    profit:['More profit','Compare monthly business profit after your pay with your target, using entered sales and costs.'],
    sales:['Higher sales','Compare activity during your intended hours. These signals do not predict sales.'],
    risk:['Lower financial risk','Compare break-even sales, fixed costs and a downside sales scenario.'],
    customers:['Customers you want','Compare evidence about residents, workers, commuters or weekend visitors, with gaps shown.'],
    staffing:['Easier staffing and hours','Check traffic coverage during your hours and review staffing costs.'],
    space:['Space that fits','Check space and build-out requirements against confirmed storefront details.']
  };
  const moneyKeys = ['sales','variable','staffing','ownerPay','other','rent','extras','target'];
  const profileRemoval={
    label:'Delete saved café setup and calculator figures',
    confirmation:'Delete your saved café setup (including its address, hours, goals and financial inputs) and all saved calculator figures from your private profile? This tab will keep its current entries.',
    success:'Saved café setup and calculator figures deleted. This tab still has its current entries.'
  };
  const schedule = () => days.map(() => [null,null,null]);
  const blank = () => ({version:1,address:'',origin:'',hours:schedule(),futureMode:'same',futureHours:schedule(),
    money:Object.fromEntries(moneyKeys.map(k=>[k,null])),ownerInStaffing:null,goals:[],order:Object.keys(goals),
    customers:[],space:{area:null,kitchen:false,restroom:false,stepFree:false},format:'same',otherGoal:'',complete:false});
  const plain = x => x !== null && typeof x === 'object' && !Array.isArray(x) && Object.getPrototypeOf(x) === Object.prototype;
  const number = x => x === null || typeof x === 'number' && Number.isFinite(x) && x >= 0 && x <= 1e9 && x===Number(x.toFixed(2));
  const only = (x,keys) => plain(x) && Object.keys(x).length === keys.length && keys.every(k=>Object.hasOwn(x,k));
  const list = (x,allowed) => Array.isArray(x) && x.length <= allowed.length && new Set(x).size === x.length && x.every(v=>allowed.includes(v));
  function validHours(x) {
    return Array.isArray(x) && x.length===7 && x.every(row=>Array.isArray(row) && row.length===3 &&
      [null,true,false].includes(row[0]) && row.slice(1).every(v=>v===null || Number.isInteger(v) && v>=0 && v<1440));
  }
  function parseTime(value) {
    if(typeof value!=='string' || !/^([01]\d|2[0-3]):[0-5]\d$/.test(value))return null;
    const [hour,minute]=value.split(':').map(Number);return hour*60+minute;
  }
  function copyHours(hours,from,targets,opening,closing) {
    const start=parseTime(opening),end=parseTime(closing);
    if(!validHours(hours) || !Number.isInteger(from) || from<0 || from>6 || hours[from][0]!==true ||
      start===null || end===null || end<=start || !Array.isArray(targets) || !targets.length ||
      !targets.every(i=>Number.isInteger(i) && i>=0 && i<7 && i!==from))return null;
    const result=hours.map(row=>[...row]);
    result[from]=[true,start,end];
    targets.forEach(i=>{result[i]=[true,start,end];});
    return result;
  }
  function validDraft(x) {
    const keys=Object.keys(blank());
    if(plain(x)&&Object.hasOwn(x,'location'))keys.push('location');
    return only(x,keys) && x.version===1 && typeof x.address==='string' && x.address.length<=160 &&
      typeof x.origin==='string' && x.origin.length<=240 && validHours(x.hours) && validHours(x.futureHours) &&
      ['same','different','unknown'].includes(x.futureMode) && only(x.money,moneyKeys) && Object.values(x.money).every(number) &&
      [null,true,false].includes(x.ownerInStaffing) && list(x.goals,Object.keys(goals)) && list(x.order,Object.keys(goals)) && x.order.length===6 &&
      list(x.customers,['residents','workers','commuters','weekend']) && only(x.space,['area','kitchen','restroom','stepFree']) &&
      number(x.space.area) && ['kitchen','restroom','stepFree'].every(k=>typeof x.space[k]==='boolean') &&
      ['same','change'].includes(x.format) && typeof x.otherGoal==='string' && x.otherGoal.length<=240 && typeof x.complete==='boolean' && (!Object.hasOwn(x,'location') || x.location===null ||
        only(x.location,['pin','confirmed']) && typeof x.location.confirmed==='boolean' && Array.isArray(x.location.pin) && x.location.pin.length===2 &&
        x.location.pin.every(v=>typeof v==='number'&&Number.isFinite(v)) && Math.abs(x.location.pin[0])<=180 && Math.abs(x.location.pin[1])<=90);
  }
  function intervalErrors(x) {
    return [['Current café',x.hours],['New location',x.futureHours]].flatMap(([label,hours])=>
      hours.flatMap(([open,from,to],i)=>open && from!==null && to!==null && to<=from ? [label+' · '+days[i]]:[]));
  }
  function valid(x){return validDraft(x) && intervalErrors(x).length===0;}
  function baseline(x) {
    const needed=['sales','variable','staffing','other','rent','extras',...(x.ownerInStaffing?[]:['ownerPay'])];
    const missing=needed.filter(k=>x.money[k]===null);
    if(x.ownerInStaffing===null)missing.push('ownerPayIncluded');
    return missing.length ? {missing,profit:null} : {missing,profit:x.money.sales-needed.filter(k=>k!=='sales').reduce((n,k)=>n+x.money[k],0)};
  }
  // Repeating current figures is a starting assumption, never a location forecast.
  function scenarioDefaults(x) {
    return {sales:x.money.sales,variableRate:x.money.sales>0 && x.money.variable!==null?x.money.variable/x.money.sales:null,
      staffing:x.money.staffing,ownerPay:x.ownerInStaffing===null?null:x.ownerInStaffing?0:x.money.ownerPay,
      other:x.money.other,target:x.money.target,extras:null,askingRent:null,lowerSales:null,higherSales:null};
  }
  function financialScenario(x,draft) {
    const keys=['sales','variableRate','staffing','ownerPay','other','target','extras','askingRent','lowerSales','higherSales'];
    const values=Object.fromEntries(keys.map(k=>[k,typeof draft?.[k]==='number' && Number.isFinite(draft[k]) && draft[k]>=0?draft[k]:null]));
    const missing=keys.filter(k=>!['askingRent','lowerSales','higherSales'].includes(k) && values[k]===null);
    const round=n=>Number.isFinite(n)?Math.round((n+Number.EPSILON)*100)/100:null;
    const calculate=sales=>{
      if(missing.length || sales===null)return null;
      const variable=sales*values.variableRate,fixed=values.staffing+values.ownerPay+values.other+values.extras;
      const capacity=round(sales-variable-fixed-values.target);
      const profit=values.askingRent===null?null:round(sales-variable-fixed-values.askingRent);
      return {sales,variable:round(variable),fixed:round(fixed),capacity,profit,
        targetGap:profit===null?null:round(profit-values.target),
        changeFromCurrent:profit===null || baseline(x).profit===null?null:round(profit-baseline(x).profit)};
    };
    const central=calculate(values.sales),margin=values.variableRate===null?null:1-values.variableRate;
    const fixed=central===null || values.askingRent===null?null:central.fixed+values.askingRent;
    return {values,missing,central,lower:calculate(values.lowerSales),higher:calculate(values.higherSales),
      margin,breakEven:fixed===null?null:margin>0?round(fixed/margin):fixed===0?0:null,
      targetSales:fixed===null?null:margin>0?round((fixed+values.target)/margin):fixed===0 && values.target===0?0:null,
      noFiniteBreakEven:fixed!==null && margin<=0 && fixed>0,
      rentHeadroom:central===null || values.askingRent===null?null:round(central.capacity-values.askingRent)};
  }
  function coverage(x) {
    // Unknown future hours provisionally reuse current hours; keep the answer unchanged.
    const hours=x.futureMode==='different'?x.futureHours:x.hours;
    const result={status:'assessed',full:[],partial:[],outside:[],unentered:[]};
    hours.forEach(([open,from,to],i)=>{
      if(open===null || open && (from===null || to===null || to<=from))result.unentered.push(i);
      else if(open){
        if(from<=480 && to>=540)result.full.push(i);
        else if(from<540 && to>480)result.partial.push(i);
        else result.outside.push(i);
      }
    });
    return result;
  }
  function morningWeights(x) {
    const c=coverage(x);
    if(c.status==='unknown' || c.unentered.length)return null;
    const weekday=c.full.filter(i=>i<5).length,weekend=c.full.filter(i=>i>=5).length;
    return weekday+weekend?{weekday,weekend,partial:c.partial}:null;
  }
  function rankOpportunities(x,candidates,drafts={}) {
    const selected=x.order.filter(g=>x.goals.includes(g)),weights=Object.fromEntries(selected.map((g,i)=>[g,selected.length-i]));
    const mornings=morningWeights(x);
    const rows=candidates.map(c=>{
      const scenario=drafts[c.id],f=scenario?.reviewed?financialScenario(x,scenario):null;
      const morning=mornings && (!mornings.weekday || Number.isFinite(c.weekday)) && (!mornings.weekend || Number.isFinite(c.weekend))?
        ((mornings.weekday?c.weekday*mornings.weekday:0)+(mornings.weekend?c.weekend*mornings.weekend:0))/(mornings.weekday+mornings.weekend):null;
      const raw={sales:morning,residents:c.households,workers:c.jobs,weekend:c.weekend,
        profit:f?.central?.profit??null,risk:f?.margin>0 && f.breakEven!==null && f.values.sales>0?
          (f.values.sales-f.breakEven)/f.values.sales:null};
      return {candidate:c,raw,financial:f,components:{},states:{}};
    });
    const percentile={};
    for(const metric of ['sales','residents','workers','weekend','profit','risk']){
      const sorted=rows.map(r=>r.raw[metric]).filter(Number.isFinite).sort((a,b)=>a-b),values=new Map();
      for(let i=0;i<sorted.length;){let end=i+1;while(end<sorted.length && sorted[end]===sorted[i])end++;
        values.set(sorted[i],sorted.length===1?50:100*(i+end-1)/(2*(sorted.length-1)));i=end;}
      percentile[metric]=values;
    }
    for(const row of rows){
      for(const goal of selected){
        let value=null,state='not assessed';
        if(['sales','profit','risk'].includes(goal))value=percentile[goal].get(row.raw[goal])??null;
        if(goal==='customers'){
          const observed=x.customers.filter(k=>k!=='commuters' && Number.isFinite(row.raw[k]));
          if(observed.length){value=observed.reduce((n,k)=>n+percentile[k].get(row.raw[k]),0)/observed.length;
            state=observed.length===x.customers.length?'assessed':'partial';}
        }
        if(value!==null && state==='not assessed')state='assessed';
        row.components[goal]=value;row.states[goal]=state;
      }
      row.assessed=selected.filter(g=>row.components[g]!==null);
      // Coverage signatures prevent scores with different evidence from being directly compared.
      row.signature=selected.map(g=>g+':'+row.states[g]+(g==='customers'?':'+x.customers.filter(k=>k!=='commuters'&&Number.isFinite(row.raw[k])).join(','):'')).join('|');
      const total=row.assessed.reduce((n,g)=>n+weights[g],0);
      row.shares=Object.fromEntries(row.assessed.map(g=>[g,weights[g]/total]));
      row.score=total?row.assessed.reduce((n,g)=>n+row.shares[g]*row.components[g],0):null;
      row.partial=selected.some(g=>row.states[g]!=='assessed');
    }
    const groups=new Map();
    for(const row of rows){if(!groups.has(row.signature))groups.set(row.signature,[]);groups.get(row.signature).push(row);}
    return {weights,mornings,groups:[...groups.values()].map(group=>group.sort((a,b)=>
      (b.score??0)-(a.score??0) || a.candidate.modelRank-b.candidate.modelRank || a.candidate.id.localeCompare(b.candidate.id)))
      .sort((a,b)=>b[0].assessed.length-a[0].assessed.length || b.length-a.length),rows};
  }
  const steps = x => ['location','hours','sales','costs','target','goals',
    ...(x.goals.includes('customers')?['customers']:[]),...(x.goals.includes('space')?['space']:[]),'review'];
  // Legacy costs were combined. Never guess a variable-cost split or a person's pay.
  function fromLegacy(s) {
    const x=blank();
    if(!s || typeof s!=='object')return x;
    if(typeof s.origin==='string')x.origin=s.origin;
    const ok = v => typeof v==='number' && Number.isFinite(v) && v>=0;
    if(ok(s.transactions) && ok(s.ticket))x.money.sales=s.transactions*s.ticket;
    if(ok(s.labor))x.money.staffing=s.labor;
    if(ok(s.rent))x.money.rent=s.rent;
    return valid(x)?x:blank();
  }
  // Postgres jsonb::text includes separators with spaces. Bound the actual envelope, not JS character count.
  function jsonBytes(x) {
    const text = value => Array.isArray(value)?'['+value.map(text).join(', ')+']':plain(value)?
      '{'+Object.entries(value).map(([k,v])=>JSON.stringify(k)+': '+text(v)).join(', ')+'}':JSON.stringify(value);
    return new TextEncoder().encode(text(x)).length;
  }
  return {morningWeights,rankOpportunities,scenarioDefaults,financialScenario,parseTime,copyHours,days,goals,moneyKeys,profileRemoval,blank,valid,validDraft,validHours,intervalErrors,baseline,coverage,steps,fromLegacy,jsonBytes};
});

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
    return only(x,keys) && x.version===1 && typeof x.address==='string' && x.address.length<=160 &&
      typeof x.origin==='string' && x.origin.length<=240 && validHours(x.hours) && validHours(x.futureHours) &&
      ['same','different','unknown'].includes(x.futureMode) && only(x.money,moneyKeys) && Object.values(x.money).every(number) &&
      [null,true,false].includes(x.ownerInStaffing) && list(x.goals,Object.keys(goals)) && list(x.order,Object.keys(goals)) && x.order.length===6 &&
      list(x.customers,['residents','workers','commuters','weekend']) && only(x.space,['area','kitchen','restroom','stepFree']) &&
      number(x.space.area) && ['kitchen','restroom','stepFree'].every(k=>typeof x.space[k]==='boolean') &&
      ['same','change'].includes(x.format) && typeof x.otherGoal==='string' && x.otherGoal.length<=240 && typeof x.complete==='boolean';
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
  function coverage(x) {
    if(x.futureMode==='unknown') return {status:'unknown',full:[],partial:[],outside:[],unentered:[]};
    const hours=x.futureMode==='same'?x.hours:x.futureHours;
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
  return {parseTime,copyHours,days,goals,moneyKeys,profileRemoval,blank,valid,validDraft,validHours,intervalErrors,baseline,coverage,steps,fromLegacy,jsonBytes};
});

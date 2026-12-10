import model from '../prototype/cafe-confirmation-model.js';
export const confirmationEndpoint='https://litjpqnsbwnkwswdzfil.supabase.co';
export const confirmationApiKey='sb_publishable_pVU2G_MnrqF4ySokee-dwg_8-rA1h96';
export function confirmationCandidates(data){
 const f=Object.fromEntries(data.meta.row_fields.map((x,i)=>[x,i]));
 const out=new Map();
 for(const row of data.rows){
  const cafes=row[f.cafes].map(c=>Object.fromEntries(data.meta.cafe_fields.map((x,i)=>[x,c[i]])));
  for(const cafe of cafes)if(model.eligible(row[f.status],cafe)){
   const id=row[f.stretch_id],key=model.key(cafe);out.set(JSON.stringify([id,key]),{block_id:id,cafe_key:key});
  }
 }
 return out;
}
export async function confirmationRequest({req,res,body,reply,candidates,token,personal=false,endpoint=confirmationEndpoint,apiKey=confirmationApiKey}){
 const headers={apikey:apiKey,...(token?{Authorization:'Bearer '+token}:{})};
 const table=endpoint+'/rest/v1/cafe_confirmations';
 if(req.method==='GET'){
  const records=new Map();
  for(let page=0;page<100;page++){
   const q=new URLSearchParams({select:'block_id,cafe_key,confirmed_at',order:'block_id,cafe_key,confirmed_at',limit:'500',offset:String(page*500)});
   const response=await fetch(table+'?'+q,{headers,signal:AbortSignal.timeout(8000)});
   if(!response.ok)return reply(res,503,'Shared café confirmations unavailable.');
   const rows=await response.json();if(!Array.isArray(rows))return reply(res,503);
   for(const row of rows)if(candidates.has(JSON.stringify([row.block_id,row.cafe_key]))){const key=JSON.stringify([row.block_id,row.cafe_key]),prior=records.get(key);if(!prior||row.confirmed_at>prior.confirmed_at)records.set(key,{block_id:row.block_id,cafe_key:row.cafe_key,confirmed_at:row.confirmed_at});}
   if(rows.length<500)return reply(res,200,JSON.stringify([...records.values()]),'application/json');
  }
  return reply(res,503,'Shared confirmation list exceeded its query limit.');
 }
 if(!['PUT','DELETE'].includes(req.method))return reply(res,405);
 if(!personal||!token)return reply(res,403,'Sign in with your own profile to share a confirmation.');
 let input;try{input=JSON.parse(await body(req));}catch{return reply(res,400);}
 if(!input||Object.keys(input).some(k=>!['block_id','cafe_key'].includes(k))||!candidates.has(JSON.stringify([input.block_id,input.cafe_key])))return reply(res,400,'Unknown café and block pairing.');
 const q=req.method==='DELETE'?'?'+new URLSearchParams({block_id:'eq.'+input.block_id,cafe_key:'eq.'+input.cafe_key,select:'block_id,cafe_key'}):'';
 const response=await fetch(table+q,{method:req.method==='PUT'?'POST':'DELETE',headers:{...headers,'Content-Type':'application/json',Prefer:req.method==='DELETE'?'return=representation':'resolution=ignore-duplicates,return=minimal'},...(req.method==='PUT'?{body:JSON.stringify(input)}:{}),signal:AbortSignal.timeout(8000)});
 if(req.method==='DELETE'&&response.ok){const removed=await response.json();if(!removed.length)return reply(res,409,'No confirmation from your profile to undo.');}
 return reply(res,response.ok?204:response.status===401?401:503,response.ok?'':'Confirmation was not saved. Try again.');
}

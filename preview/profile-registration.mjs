// Admit only through the registrar's existing token and row policies. Never
// request the new invitation back or log an email, password or token.
export async function admitProfile({endpoint,apiKey,token,email}){
  const response=await fetch(endpoint+'/rest/v1/rpc/register_preview_profile',{
    method:'POST',headers:{apikey:apiKey,Authorization:'Bearer '+token,'Content-Type':'application/json'},
    body:JSON.stringify({profile_email:email}),signal:AbortSignal.timeout(8000)
  });
  if(!response.ok){
    let code='unknown';try{const error=await response.json();if(typeof error.code==='string'&&/^[A-Z0-9]{5,12}$/.test(error.code))code=error.code;}catch{}
    console.error('Preview registration invitation failed',{status:response.status,code});
  }
  return response.ok;
}

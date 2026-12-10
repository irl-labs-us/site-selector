// Storefront intake runs on the owner's device, including sign recognition.
let signOcrLoading;
function loadSignOcr(){
  if(!signOcrLoading){
    const load=path=>new Promise((resolve,reject)=>{
      const script=document.createElement('script');
      script.src=new URL(path,document.baseURI).href;
      script.onload=resolve;script.onerror=()=>reject(Error('Could not load the local sign reader.'));
      document.head.append(script);
    });
    signOcrLoading=Promise.all([load('ocr/tesseract.min.js'),load('ocr/offline-assets.js')]).catch(error=>{
      signOcrLoading=undefined;throw error;
    });
  }
  return signOcrLoading;
}
async function readSign(canvas){
  await loadSignOcr();
  const url=URL.createObjectURL(new Blob([window.signOcrAssets.worker],{type:'application/javascript'}));
  const data=Uint8Array.from(atob(window.signOcrAssets.language),v=>v.charCodeAt(0));
  let worker;
  try{
    worker=await Tesseract.createWorker([{code:'eng',data}],1,{
      workerPath:url,workerBlobURL:false,cacheMethod:'none'
    });
    const result=await worker.recognize(canvas);
    return result.data.text.trim();
  }finally{
    if(worker)await worker.terminate();
    URL.revokeObjectURL(url);
  }
}
async function signCanvas(file){
  const url=URL.createObjectURL(file);
  try{
    const img=new Image();img.src=url;await img.decode();
    const factor=Math.min(1,2200/Math.max(img.naturalWidth,img.naturalHeight));
    const canvas=document.createElement('canvas');
    canvas.width=Math.max(1,Math.round(img.naturalWidth*factor));
    canvas.height=Math.max(1,Math.round(img.naturalHeight*factor));
    const ctx=canvas.getContext('2d');
    ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);
    ctx.drawImage(img,0,0,canvas.width,canvas.height);return canvas;
  }finally{URL.revokeObjectURL(url)}
}
function signPreview(canvas){
  const small=document.createElement('canvas'),scale=Math.min(1,720/Math.max(canvas.width,canvas.height));
  small.width=Math.max(1,Math.round(canvas.width*scale));small.height=Math.max(1,Math.round(canvas.height*scale));
  small.getContext('2d').drawImage(canvas,0,0,small.width,small.height);
  return small.toDataURL('image/jpeg',.64);
}
function signSuggestions(raw){
  const text=raw.slice(0,3000);
  const phone=text.match(/(?:\+?1[ .-]*)?(?:\(\s*\d{3}\s*\)|\b\d{3})[ .-]*\d{3}[ .-]*\d{4}\b/)?.[0]||'';
  const address=text.match(/\b\d{1,6}(?:-\d{1,4})?\s+(?:[A-Za-z0-9.'-]+[ \t]+){1,5}(?:avenue|ave|street|st|road|rd|boulevard|blvd|place|pl|lane|ln|court|ct|parkway|pkwy|terrace|ter|drive|dr)\b/i)?.[0]||'';
  const area=text.match(/\b(\d[\d,]*(?:\.\d+)?)\s*(?:sq\.?\s*(?:ft\.?|feet)|s\.?f\.?\b|square feet)/i)?.[1];
  return {text,phone,address,sf:area?Number(area.replaceAll(',','')):null};
}
function validLeadCapture(l){
  if(l.askUnit !== undefined || l.askValue !== undefined){
    if(!Object.hasOwn(rentUnits,l.askUnit) ||
       !(l.askValue === null || Number.isFinite(l.askValue) && l.askValue >= 0) ||
       rentQuote(l.askValue,l.askUnit,l.sf).monthly !== l.monthly)return false;
  }
  const c=l.capture;
  if(c===undefined)return true;
  const short=(v,n)=>typeof v==='string'&&v.length<=n;
  return !!c&&typeof c==='object'&&short(c.description,1200)&&short(c.address,240)&&short(c.phone,80)&&
    short(c.signText,3000)&&short(c.corridor,200)&&typeof c.addressConfirmed==='boolean'&&
    (!c.addressConfirmed||!!c.address.trim())&&
    (c.pin===null||(Array.isArray(c.pin)&&c.pin.length===2&&c.pin.every(Number.isFinite)&&Math.abs(c.pin[0])<=180&&Math.abs(c.pin[1])<=90))&&
    (c.addressConfirmed||c.pin!==null||!!c.description.trim())&&short(c.photo,850000)&&(!c.photo||/^data:image\/jpeg;base64,[A-Za-z0-9+/]+=*$/.test(c.photo));
}
function leadCaptureDetails(lead){
  const c=lead.capture;if(!c)return '';
  const row=(label,value)=>value?'<p><strong>'+label+'</strong> '+esc(value)+'</p>':'';
  return '<details class="capture-evidence"><summary>Original lead and contact details</summary>'+
    row('Location',c.addressConfirmed?'Owner-confirmed address · '+c.address:c.address?'Unconfirmed address · '+c.address:c.pin?'':'Location pending')+
    row('Pin',c.pin?c.pin[1].toFixed(5)+', '+c.pin[0].toFixed(5):'')+row('Corridor',c.corridor)+
    row('Description',c.description)+row('Contact phone',c.phone)+row('Sign text',c.signText)+
    (c.photo?'<img style="display:block;max-width:100%;max-height:240px;object-fit:contain" alt="Saved storefront sign" src="'+esc(c.photo)+'">':'')+'</details>';
}
function storefrontDraftKey(prior,area,corridor){return JSON.stringify(['capture',prior?.id||null,prior?null:[area,corridor]]);}
function openStorefrontLead({area='',corridor='',leadId}={}){
  const prior=leadId?s.leads.find(item=>item.id===leadId&&item.kind==='Storefronts'):null;
  const original=prior?.capture;
  if(prior){area=prior.area;corridor=original?.corridor||''}
  const dlg=$('dlg'),form=$('form'),submit=form.querySelector('button.primary');
  const fields='<label>Description<textarea id="lead-description" maxlength="1200" rows="2" placeholder="What did you hear or see?"></textarea></label>'+
    '<fieldset><legend>Lease sign</legend><p>Type what you saw, or add a photo to read a lease sign. You can enter the address yourself and save without location access.</p>'+
    '<div class="actions"><button type="button" id="lead-camera">Take a photo here</button><button type="button" id="lead-browse">Choose a photo</button></div>'+
    '<input hidden type="file" accept="image/*" capture="environment" id="lead-take"><input hidden type="file" accept="image/*" id="lead-file">'+
    '<p role="status" id="lead-photo-status"></p><button hidden type="button" id="lead-skip">Enter sign details manually</button><img hidden id="lead-preview" alt="Lease sign to review" style="max-width:100%;max-height:200px;object-fit:contain"><button hidden type="button" id="lead-remove">Remove photo</button>'+
    '<label>Sign text<textarea id="lead-sign" maxlength="3000" rows="2"></textarea></label><label>Contact phone<input type="tel" id="lead-phone" maxlength="80" autocomplete="off"></label></fieldset>'+
    '<fieldset><legend>Confirm the location</legend><p>You can save a description now and confirm the location later.</p><label>Street address<input id="lead-address" maxlength="240" placeholder="Street number and street, Brooklyn"></label>'+
    '<label><input id="lead-confirm" type="checkbox" style="width:auto"> I confirm this address</label>'+
    '<button type="button" id="lead-gps">Use my current location</button><p role="status" id="lead-gps-status"></p>'+
    '<details id="lead-coordinate-fields"><summary>Enter or adjust a map pin</summary><div class="pair-grid"><label>Latitude<input id="lead-lat" type="number" min="-90" max="90" step="any"></label><label>Longitude<input id="lead-lng" type="number" min="-180" max="180" step="any"></label></div></details></fieldset>'+
    '<details><summary>Area, size and asking rent</summary><label>Neighborhood or cross streets<input id="lead-area" maxlength="180" value="'+esc(area)+'"></label><label>Indoor area (sq ft)<input id="lead-size" type="number" min="0" step="any"></label><label>Asking rent ($)<input id="lead-ask" type="number" min="0" step="any"></label><label>Rent unit<select id="lead-unit">'+rentOptions(prior?.askUnit)+'</select></label><p id="lead-quote" role="status"></p></details>'+
    '<p role="alert" id="lead-error"></p>';
  $('dt').textContent=prior?'Edit storefront lead':'Add a storefront lead';$('fields').innerHTML=fields;submit.textContent='Save lead';dlg.showModal();
  let photo='',photoTicket=0,gpsTicket=0,reading=false,locating=false,closed=false;
  if(prior){
    const values={'lead-description':original?.description??prior.name,'lead-address':original?.address,'lead-phone':original?.phone,
      'lead-sign':original?.signText,'lead-size':prior.sf,'lead-ask':prior.askValue??prior.monthly,'lead-lat':original?.pin?.[1],'lead-lng':original?.pin?.[0]};
    for(const [id,v] of Object.entries(values))if(v!=null)$(id).value=v;
    $('lead-confirm').checked=!!original?.addressConfirmed;
    $('lead-coordinate-fields').open=!!original?.pin;
    if(original?.photo){photo=original.photo;$('lead-preview').src=photo;$('lead-preview').hidden=false;$('lead-remove').hidden=false}
  }
  const value=id=>$(id).value.trim();
  function previewRent(){
    const quote=rentQuote(value('lead-ask'),value('lead-unit'),$('lead-size').valueAsNumber);
    $('lead-quote').textContent=quote.text;
    return quote;
  }
  for(const id of ['lead-ask','lead-size','lead-unit'])$(id).oninput=previewRent;
  const draft=workspaceDialogDrafts.begin(storefrontDraftKey(prior,area,corridor),{
    extra:()=>({photo}),
    restoreExtra:value=>{photo=value?.photo||'';if(photo){$('lead-preview').src=photo;$('lead-preview').hidden=false;$('lead-remove').hidden=false;}else{$('lead-preview').hidden=true;$('lead-preview').removeAttribute('src');$('lead-remove').hidden=true;}}
  });
  previewRent();
  const updateSubmit=()=>{submit.disabled=reading||locating};
  const suggested=new Map();
  const gpsStatus=$('lead-gps-status'),photoStatus=$('lead-photo-status');
  function location(){
    const ticket=++gpsTicket;
    if(!navigator.geolocation){gpsStatus.textContent='Enter a map pin or confirm the street address.';return}
    locating=true;updateSubmit();gpsStatus.textContent='Finding your location…';
    navigator.geolocation.getCurrentPosition(pos=>{
      if(closed||ticket!==gpsTicket)return;
      locating=false;updateSubmit();
      $('lead-lat').value=pos.coords.latitude.toFixed(6);$('lead-lng').value=pos.coords.longitude.toFixed(6);
      $('lead-coordinate-fields').open=true;
      gpsStatus.textContent='Current location filled in · estimated accuracy '+Math.round(pos.coords.accuracy)+' m. Check the pin before saving.';
    },()=>{
      if(closed||ticket!==gpsTicket)return;
      locating=false;updateSubmit();gpsStatus.textContent='Location unavailable. Confirm the address or enter a map pin.';
    },{enableHighAccuracy:true,timeout:10000,maximumAge:0});
  }
  for(const id of ['lead-lat','lead-lng'])$(id).oninput=()=>{gpsTicket++;locating=false;updateSubmit();gpsStatus.textContent='Using your edited map pin.'};
  $('lead-gps').onclick=location;
  $('lead-address').oninput=()=>{$('lead-confirm').checked=false};
  $('lead-camera').onclick=()=>$('lead-take').click();
  $('lead-browse').onclick=()=>$('lead-file').click();
  $('lead-skip').onclick=()=>{
    photoTicket++;reading=false;updateSubmit();$('lead-skip').hidden=true;photoStatus.textContent='Review the photo and enter any sign details you need.';
  };
  $('lead-remove').onclick=()=>{
    $('lead-skip').hidden=true;
    photoTicket++;reading=false;updateSubmit();photo='';$('lead-preview').hidden=true;$('lead-preview').removeAttribute('src');
    $('lead-file').value='';$('lead-take').value='';$('lead-remove').hidden=true;photoStatus.textContent='Photo removed. Review any sign details you want to keep.';
  };
  async function process(file,here){
    if(!file)return;
    const ticket=++photoTicket;
    const priorValues={};
    for(const [id,last] of suggested){if(value(id)===last)priorValues[id]=last}
    if(here)location();
    reading=true;updateSubmit();photoStatus.textContent='Preparing photo…';
    try{
      const canvas=await signCanvas(file);
      if(closed||ticket!==photoTicket)return;
      photo=signPreview(canvas);$('lead-preview').src=photo;$('lead-preview').hidden=false;$('lead-remove').hidden=false;
      photoStatus.textContent='Reading the sign on this device…';
      $('lead-skip').hidden=false;
      const raw=await readSign(canvas);
      if(closed||ticket!==photoTicket)return;
      const a=signSuggestions(raw);
      for(const [id,v] of [['lead-sign',a.text],['lead-phone',a.phone],['lead-address',a.address],['lead-size',a.sf]]){
        if((!value(id)||value(id)===priorValues[id])&&!(id==='lead-address'&&$('lead-confirm').checked)){
          $(id).value=v??'';suggested.set(id,value(id));
        }
      }
      previewRent();
      photoStatus.textContent=a.text?'Review the suggested sign text, phone, address and size.':'No readable text found. Enter the details you can see.';
    }catch{
      if(closed||ticket!==photoTicket)return;
      photoStatus.textContent=photo?'Could not read this sign. Enter the visible details or choose a clearer photo.':'Could not open that picture. Try a JPEG or PNG, or enter the lead details.';
    }finally{if(!closed&&ticket===photoTicket){reading=false;updateSubmit();$('lead-skip').hidden=true}}
  }
  $('lead-file').onchange=e=>process(e.target.files[0],false);
  $('lead-take').onchange=e=>process(e.target.files[0],true);
  form.onsubmit=e=>{
    e.preventDefault();
    if(reading||locating)return;
    const description=value('lead-description'),address=value('lead-address');
    const addressConfirmed=!!address&&$('lead-confirm').checked;
    const lat=$('lead-lat').valueAsNumber,lng=$('lead-lng').valueAsNumber;
    const pin=Number.isFinite(lat)&&Number.isFinite(lng)?[lng,lat]:null;
    const fail=text=>{$('lead-error').textContent=text};
    if(!address&&!description&&!photo)return fail('Add a description, street address, or sign photo.');
    if((value('lead-lat')||value('lead-lng'))&&!pin)return fail('Enter both coordinates to use the map pin.');
    if(!addressConfirmed&&!pin&&!description)return fail('Confirm the street address or add a location pin before saving.');
    const quote=previewRent();
    if(value('lead-ask') && quote.monthly===null)return fail(quote.text);
    const capture={description,address,addressConfirmed,pin,photo,phone:value('lead-phone'),signText:value('lead-sign'),corridor:String(corridor).slice(0,200)};
    const id=prior?.id||'user-'+crypto.randomUUID();
    const lead={...prior,id,kind:'Storefronts',name:address||description.slice(0,75)||'Lease sign at '+lat.toFixed(5)+', '+lng.toFixed(5),
      area:value('lead-area'),sf:value('lead-size')?$('lead-size').valueAsNumber:null,askValue:value('lead-ask')?$('lead-ask').valueAsNumber:null,askUnit:value('lead-unit'),monthly:quote.monthly,capture};
    const next={...s,leads:prior?s.leads.map(item=>item.id===id?lead:item):[...s.leads,lead]};
    if(pin)next.modelPins={...s.modelPins,[id]:pin};
    else if(prior&&original?.pin&&s.modelPins?.[id]?.every((v,i)=>v===original.pin[i])){
      next.modelPins={...s.modelPins};delete next.modelPins[id];
    }
    try{localStorage.setItem(key,JSON.stringify(deviceWorkspace(next)))}catch{return fail('Browser storage is full or unavailable. Your lead is still here. Remove the photo to reduce its size or save after freeing space.')}
    s=next;draft.saved();view='Storefronts';dlg.close();render();
    if(typeof afterStorefrontLeadSaved==='function')afterStorefrontLeadSaved(lead);
  };
  dlg.addEventListener('close',()=>{closed=true;submit.disabled=false;submit.textContent='Save'},{once:true});
}

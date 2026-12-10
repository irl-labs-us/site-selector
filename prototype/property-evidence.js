// Public parcel evidence. An explicit owner action starts every remote assessment.
// Results are ephemeral. Unit details, lead photos, private notes and financial data stay local.
(() => {
  const origin = 'https://data.cityofnewyork.us';
  const ids = {parcel:'64uk-42ks',legals:'8h5j-fqxa',deeds:'bnx9-e6tj',parties:'636b-3b5g',
    requests:'erm2-nwe9',jobs:'w9ak-ipjd',permits:'rbx6-tga4',restaurants:'43nn-pn8j'};
  const leads = new Map(), results = new Map();
  const html = value => String(value ?? '').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const literal = value => "'"+String(value).replace(/'/g,"''")+"'";
  const day = value => String(value || '').slice(0,10);
  const dataset = (name,id) => '<a href="'+origin+'/d/'+id+'" target="_blank" rel="noreferrer">'+html(name)+'</a>';
  const extLink = (name,url) => '<a target="_blank" rel="noreferrer" href="'+html(url)+'">'+html(name)+'</a>';
  const buildingSources = () => [dataset('PLUTO',ids.parcel),dataset('ACRIS deeds',ids.deeds),dataset('311',ids.requests),dataset('DOB filings',ids.jobs),dataset('Issued permits',ids.permits),dataset('Restaurant inspections',ids.restaurants)].join(' · ');
  const docURL = id => 'https://a836-acris.nyc.gov/DS/DocumentSearch/DocumentDetail?doc_id='+encodeURIComponent(id);
  const headings = {deeds:'Recorded deed history',requests:'311 service requests',jobs:'DOB job filings',permits:'Issued DOB permits',restaurants:'Food-service operators'};
  function ymdNY() {
    const parts=new Intl.DateTimeFormat('en-US',{timeZone:'America/New_York',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date());
    const val=type=>parts.find(p=>p.type===type).value;
    return val('year')+'-'+val('month')+'-'+val('day');
  }
  function earliest(date,years) {
    const d=new Date(date+'T00:00:00Z');
    d.setUTCFullYear(d.getUTCFullYear()-years);
    return day(d.toISOString());
  }
  function sqlPeriod(field, start, end) {
    const tomorrow=new Date(end+'T00:00:00Z');tomorrow.setUTCDate(tomorrow.getUTCDate()+1);
    return field+" >= '"+start+"T00:00:00' and "+field+" < '"+day(tomorrow.toISOString())+"T00:00:00'";
  }
  async function readJSON(url,provider) {
    const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),18000);
    try {
      for(let attempt=0;attempt<2;attempt++){
        const response=await fetch(url,{signal:controller.signal,credentials:'omit',referrerPolicy:'no-referrer'});
        const temporary=[502,503,504].includes(response.status);
        if(temporary && attempt===0){
          // Release the failed response before one retry, within the same 18-second deadline.
          await response.body?.cancel();
          await new Promise(resolve=>setTimeout(resolve,750));
          continue;
        }
        if(!response.ok)throw Error(temporary
          ? provider+' is temporarily unavailable (HTTP '+response.status+'). Try the lookup again shortly or open the public sources below.'
          : provider+' returned HTTP '+response.status);
        return await response.json();
      }
    } finally {clearTimeout(timer)}
  }
  async function get(id,params) {
    const url=new URL(origin+'/resource/'+id+'.json');
    Object.entries(params).forEach(([k,v])=>url.searchParams.set('$'+k,v));
    const rows=await readJSON(url,'NYC Open Data');
    if(!Array.isArray(rows))throw Error('Unexpected response from NYC Open Data');
    return rows;
  }
  const words={FIRST:'1',SECOND:'2',THIRD:'3',FOURTH:'4',FIFTH:'5',SIXTH:'6',SEVENTH:'7',EIGHTH:'8',NINTH:'9',TENTH:'10',AVE:'AVENUE',ST:'STREET',RD:'ROAD',BLVD:'BOULEVARD',PKWY:'PARKWAY',PL:'PLACE',DR:'DRIVE',CT:'COURT',LN:'LANE',TER:'TERRACE'};
  function normalizeAddress(raw){
    return raw.toUpperCase().replace(/[.,]/g,' ').replace(/\s+(BROOKLYN\b|NY\b|NEW YORK\b|112\d{2}\b).*$/,'').trim()
      .split(/\s+/).map((word,i)=>i===0?word:words[word]||word.replace(/^(\d+)(ST|ND|RD|TH)$/,'$1')).join(' ');
  }
  function startingAddress(l) {
    if(l.capture?.address)return String(l.capture.address);
    if(l.address)return String(l.address);
    return /^\d+\s/.test(l.name||'')?l.name.split(/[·,]/)[0].trim():'';
  }
  function signature(l){return [startingAddress(l),l.capture?.addressConfirmed===true,capturePin(l)?.join(',')].join('|')}
  function coordinates(l){
    const state=results.get(l.id),p=state?.parcel;
    if(!p || state.signature!==signature(l))return null;
    const x=Number(p.longitude),y=Number(p.latitude);
    return x>=-74.1 && x<=-73.8 && y>=40.5 && y<=40.8 ? [x,y] : null;
  }
  async function parcelRows(condition) {
    return get(ids.parcel,{select:'bbl,address,borough,block,lot,ownername,yearbuilt,retailarea,zonedist1,latitude,longitude,version',where:"borough='BK' and "+condition,limit:5});
  }
  async function addressAlternates(input) {
    const query=normalizeAddress(input);
    const search=new URL('https://geosearch.planninglabs.nyc/v2/search');
    search.searchParams.set('text',query+', Brooklyn, NY');
    search.searchParams.set('size','5');
    const result=await readJSON(search,'NYC Planning GeoSearch');
    if(!Array.isArray(result?.features))throw Error('Unexpected address response from NYC Planning GeoSearch.');
    const labels=new Map();
    for(const feature of result.features){
      const address=feature.properties;
      const bbl=String(address?.addendum?.pad?.bbl||'');
      if(address?.borough==='Brooklyn' && /^3\d{9}$/.test(bbl) && normalizeAddress(address.name||'')===query){
        labels.set(bbl,address.name);
      }
    }
    if(!labels.size)return [];
    const rows=await parcelRows('bbl in ('+[...labels.keys()].join(',')+')');
    return rows.filter(row=>labels.has(String(Number(row.bbl)))).map(parcel=>({parcel,door:labels.get(String(Number(parcel.bbl)))}));
  }
  async function matchParcel(input) {
    const address=normalizeAddress(input),bbl=input.trim();
    if(!/^3\d{9}$/.test(bbl) && !/^\d+[A-Z]?(?:-\d+[A-Z]?)?\s+.+$/.test(address))throw Error('Enter a Brooklyn street number and street name, or the ten-digit Brooklyn BBL.');
    const condition=/^3\d{9}$/.test(bbl)?'bbl='+Number(bbl):'address in ('+[...new Set([address,input.trim().toUpperCase()])].map(literal).join(',')+')';
    const rows=await parcelRows(condition);
    const unique=new Map(rows.filter(r=>/^3\d{9}$/.test(String(Number(r.bbl)))).map(r=>[String(Number(r.bbl)),r]));
    if(unique.size===0)return null;
    if(unique.size!==1)throw Error('This address covers several lots. Confirm the intended tax lot in NYC ZoLa, then enter its ten-digit BBL.');
    return unique.values().next().value;
  }
  function list(items,empty) {return items.length?'<ul>'+items.map(i=>'<li>'+i+'</li>').join('')+'</ul>':'<p>'+html(empty)+'</p>'}
  function report(header,scope,items,empty) {
    const unavailable=scope==='Lookup unavailable';
    const tally=unavailable?'Unavailable':items.length ? items.length+' shown' : 'No matches';
    return '<section class="city-report"><div class="city-report-title"><h4>'+html(header)+'</h4><span class="city-tally'+
      (unavailable?' city-unavailable':'')+'">'+tally+'</span></div>'+
      '<small>'+html(scope)+'</small>'+list(items,empty)+'</section>';
  }
  async function deedReport(p,today){
    const scope=earliest(today,30);
    const legal=await get(ids.legals,{select:'distinct document_id',where:'borough=3 and block='+Number(p.block)+' and lot='+Number(p.lot),order:'document_id desc',limit:121});
    const identifiers=legal.slice(0,120).map(r=>r.document_id).filter(id=>/^[a-z0-9]+$/i.test(id));
    if(legal.length&&!identifiers.length)throw Error('Could not resolve the document IDs returned by ACRIS');
    const deedTypes="doc_type in ('DEED','DEEDO','DEEDP','DEED, LE')";
    const master=identifiers.length?await get(ids.deeds,{select:'document_id,doc_type,recorded_datetime,crfn',where:'document_id in ('+identifiers.map(literal).join(',')+') and '+deedTypes+' and '+sqlPeriod('recorded_datetime',scope,today),order:'recorded_datetime desc',limit:6}):[];
    let parties=[],partyError=false;
    if(master.length){
      try{parties=await get(ids.parties,{select:'document_id,party_type,name',where:'document_id in ('+master.map(r=>literal(r.document_id)).join(',')+") and party_type in ('1','2')",limit:500})}
      catch{partyError=true}
    }
    const items=master.map(d=>{
      const names=type=>parties.filter(r=>r.document_id===d.document_id&&r.party_type===type).map(r=>r.name).filter(Boolean).join(', ');
      const partiesText=partyError?'Party lookup unavailable.':('Grantor: '+(names('1')||'unlisted')+'. Grantee: '+(names('2')||'unlisted')+'.');
      return extLink(day(d.recorded_datetime)+' · '+d.doc_type+' · '+(d.crfn||d.document_id),docURL(d.document_id))+'<br>'+html(partiesText);
    });
    const cap=legal.length>120?' Search limited to the 120 highest document IDs on this lot.':'';
    return report(headings.deeds,'Lot documents recorded '+scope+' through '+today+'. Up to six recent deed records.'+cap,items,'No matching deeds in the records searched. An older deed or another instrument may establish title.');
  }
  async function detailReport(key,p,today){
    if(key==='deeds')return deedReport(p,today);
    const bbl=String(Number(p.bbl));
    const start=earliest(today,key==='requests'?2:5);
    const cfg={
      requests:{date:'created_date',select:'created_date,complaint_type,descriptor,status',where:'bbl='+literal(bbl),line:r=>[day(r.created_date),r.complaint_type,r.descriptor,r.status],scope:'Requests tied to the exact BBL. These are reported conditions at the parcel.'},
      jobs:{date:'filing_date',select:'filing_date,job_filing_number,filing_status,job_description,work_on_floor',where:'bbl='+literal(bbl),line:r=>[day(r.filing_date),r.job_filing_number,r.filing_status,r.job_description,r.work_on_floor?'Floor '+r.work_on_floor:''],scope:'DOB NOW Build filings for the parcel. Inspect the scope, sign-off and unit before relying on a build-out.'},
      permits:{date:'issued_date',select:'issued_date,work_permit,work_type,permit_status,expired_date',where:'bbl='+Number(bbl),line:r=>[day(r.issued_date),r.work_permit,r.work_type,r.permit_status,r.expired_date?'Expiry '+day(r.expired_date):''],scope:'DOB NOW Build issued permits. Electrical, elevator, limited alterations and legacy BIS are separate collections.'}
    };
    if(key==='restaurants'){
      const rows=await get(ids.restaurants,{select:'camis,dba,building,street,cuisine_description,max(inspection_date) as last_seen',where:'bbl='+literal(bbl)+" and ("+sqlPeriod('inspection_date',start,today)+" or inspection_date = '1900-01-01T00:00:00')",group:'camis,dba,building,street,cuisine_description',order:'last_seen desc',limit:6});
      return report(headings.restaurants,start+' through '+today+'. Up to six operator/address groups in the current active-status inspection feed for this lot; pending inspections included. This is not a complete business or tenant history. Verify the unit and dates.',rows.map(r=>html([r.dba,[r.building,r.street].filter(Boolean).join(' '),r.cuisine_description,(day(r.last_seen)==='1900-01-01'?'Applied; not yet inspected':'last inspected '+day(r.last_seen))].filter(Boolean).join(' · '))),'No matching operators appeared in this feed. A former tenant may have left the published inspection inventory.');
    }
    const q=cfg[key];
    const rows=await get(ids[key],{select:q.select,where:q.where+' and '+sqlPeriod(q.date,start,today),order:q.date+' desc',limit:6});
    return report(headings[key],start+' through '+today+'. Up to six latest records. '+q.scope,rows.map(r=>html(q.line(r).filter(Boolean).join(' · '))),'No matching records in this source and period. Records without this BBL may be missing.');
  }
  function broker(l){
    const raw=l.source||'',url=/^https?:\/\//i.test(raw)?raw:'';
    const phone=l.capture?.phone||'';
    const published={
      fourth:{label:'Shlomi Bagdadi · Tri State Commercial Realty · 212-433-3355 ext. 101',url:'https://tristatecr.com/properties/651-4th-avenue-brooklyn-ny-11232-JLWYtVoqOghwvGs2ZzHY'},
      sun5205:{label:'Sara Baker · Portabella · 212-239-7380',url:'https://sunsetparkbid.org/property/5205-5th-avenue/'}
    }[l.id];
    const contact=phone?'Contact entered from the lead: '+html(phone)+'. Verify the role and whether the space is still offered.':published?html(published.label)+' · '+extLink('Published contact',published.url)+'. Reviewed November 28, 2026. Confirm the space and the contact’s authority.':url?'Open the listing to check its advertised leasing contact and last update.':'Ask the person who shared the lead or check a current lease sign for an authorized contact.';
    return '<h4>Leasing contact</h4><p>'+contact+(url?' '+extLink('View listing details at the source',url):'')+'</p><button type="button" data-draft-inquiry>Draft broker note</button>';
  }
  // Drafts live in this tab and survive property-panel redraws.
  const inquiries=new Map();
  function editInquiry(lead){
    const location=lead.name || startingAddress(lead) || 'this storefront';
    const draft=inquiries.get(lead.id) || {
      recipient:'', subject:'Availability inquiry: '+location,
      body:'Hello,\n\nIs '+location+' still available to lease separately for café use? If it is, could you confirm the asking rent and any additional charges? If it has been leased or withdrawn, please let me know.\n\nMay we show the address, the terms you confirm and a link to the listing on our shared pilot map?\n\nThank you!'
    };
    const dialog=document.createElement('dialog');
    dialog.setAttribute('aria-labelledby','inquiry-title');
    dialog.innerHTML='<form><h2 id="inquiry-title">Draft broker note</h2><label>Broker email<input type="email" name="recipient" required></label><label>Subject<input name="subject" required maxlength="240"></label><label>Message<textarea name="body" rows="9" required></textarea></label><p>Review the draft and send it from your email app.</p><div class="actions"><button class="primary">Open in email app</button><button type="button" data-close-inquiry>Close</button></div></form>';
    document.body.append(dialog);
    const form=dialog.querySelector('form');
    for(const key of Object.keys(draft))form.elements[key].value=draft[key];
    form.oninput=()=>{
      for(const key of Object.keys(draft))draft[key]=form.elements[key].value;
      inquiries.set(lead.id,draft);
    };
    form.onsubmit=event=>{
      event.preventDefault();
      const {recipient,subject,body}=form.elements;
      window.location.href='mailto:'+encodeURIComponent(recipient.value.trim()).replace('%40','@')+'?subject='+encodeURIComponent(subject.value)+'&body='+encodeURIComponent(body.value);
    };
    dialog.querySelector('[data-close-inquiry]').onclick=()=>dialog.close();
    dialog.onclose=()=>dialog.remove();
    dialog.showModal();
  }
  function capturePin(l){
    const coords=l.capture?.pin;
    return Array.isArray(coords)&&coords.length===2&&coords.every(Number.isFinite)?coords:null;
  }
  async function suggestParcels(button,l){
    const pin=capturePin(l),box=button.parentElement,output=box.querySelector('[data-nearby-options]');
    if(!pin)return;
    const [lon,lat]=pin,dx=75/84500,dy=75/111100;
    button.disabled=true;output.textContent='Checking parcel locations…';
    try{
      const rows=await get(ids.parcel,{select:'bbl,address,longitude,latitude',where:"borough='BK' AND latitude between "+(lat-dy)+" and "+(lat+dy)+" AND longitude between "+(lon-dx)+" and "+(lon+dx),limit:250});
      const choices=rows.filter(r=>r.address&&/^3\d{9}$/.test(String(Number(r.bbl)))).map(r=>({...r,meters:Math.hypot((Number(r.longitude)-lon)*84500,(Number(r.latitude)-lat)*111100)})).filter(r=>r.meters<=75).sort((a,b)=>a.meters-b.meters).slice(0,5);
      output.innerHTML=choices.length?'<label>Choose a possible parcel<select data-nearby-parcel><option value="">Select an address</option>'+choices.map(r=>'<option value="'+html(String(Number(r.bbl)))+'">'+html(r.address)+' · '+Math.round(r.meters)+' m</option>').join('')+'</select></label><small>Distances are to parcel reference points. Check the unit and street side before confirming.</small>':'No parcel reference points found within 75 m. Enter the street address or BBL.';
    }catch{output.textContent='Parcel suggestions unavailable. Enter the address or BBL below.'}
    finally{button.disabled=false}
  }
  document.addEventListener('change',e=>{
    if(e.target.matches('[data-nearby-parcel]')&&e.target.value)e.target.closest('[data-property-evidence]').querySelector('[data-property-address]').value=e.target.value;
  });
  function panel(l){
    leads.set(l.id,l);
    const state=results.get(l.id);
    const current=state?.signature===signature(l)?state:null;
    const p=current?.parcel;
    const query=current?.input??startingAddress(l);
    const original=startingAddress(l);
    const storefront=(/^3\d{9}$/.test(original)?'':original)||current?.door||'Address unconfirmed';
    const alternatives=(current?.choices||[]).map(({parcel},index)=>
      '<div class="city-choice"><strong>'+html(parcel.address)+'</strong><small>BBL '+html(String(Number(parcel.bbl)))+
      '</small><button type="button" data-confirm-alternate="'+index+'">Use this city parcel</button></div>').join('');
    const summary='<dl class="city-addresses"><div><dt>Storefront address</dt><dd>'+html(storefront)+
      '</dd></div><div><dt>City parcel</dt><dd>'+(p?html(p.address)+'<small>BBL '+html(String(Number(p.bbl)))+
      ' · PLUTO '+html(p.version||'edition unspecified')+'</small>':'Awaiting parcel match')+'</dd></div></dl>'+
      (p?'<p class="city-owner"><strong>Tax-lot owner</strong> '+html(p.ownername||'Unlisted')+
        '<small>Confirm ownership against the recorded deed.</small></p>':'');
    const check='Confirm the rentable unit, lease authority, usable indoor and outdoor area, allowed café use, and working plumbing and electrical capacity before a tour.';
    return '<section class="card" data-property-evidence="'+html(l.id)+'">'+broker(l)+'<details data-building-records'+(current?' open':'')+'><summary>Look up city building records</summary><div class="city-content">'+
      (capturePin(l)?'<div><button type="button" data-property-nearby>Find addresses near the selected pin</button><small> Shares this pin with NYC Open Data.</small><div data-nearby-options role="status"></div></div>':'')+
      '<label>Brooklyn street address or ten-digit BBL<input data-property-address maxlength="140" value="'+html(query)+'" placeholder="e.g. 5205 Fifth Avenue"></label>'+
      '<small>Check the address before lookup. NYC Open Data receives the address or BBL. If the address has no exact parcel match, NYC Planning GeoSearch also receives the street address to find alternatives.</small>'+
      '<p><button class="primary" type="button" data-property-search '+(current?.busy?'disabled':'')+'>Confirm and look up records</button></p>'+
      (current?.message?'<p class="city-status" role="status">'+html(current.message)+'</p>':'')+summary+alternatives+
      Object.keys(headings).map(k=>current?.reports?.[k]||'').join('')+'<p class="city-next">'+check+'</p>'+
      '<details><summary>Public record sources</summary><p>'+buildingSources()+' · '+extLink('NYC Planning GeoSearch','https://geosearch.planninglabs.nyc/')+' · '+extLink('Find a parcel in ZoLa','https://zola.planning.nyc.gov/')+'</p></details></div></details></section>';
  }
  function redraw(l){
    for(const el of document.querySelectorAll('[data-property-evidence]')){
      if(el.dataset.propertyEvidence===l.id)el.outerHTML=panel(l);
    }
  }
  document.addEventListener('click',async event=>{
    const inquiry=event.target.closest('[data-draft-inquiry]');
    if(inquiry){
      const lead=leads.get(inquiry.closest('[data-property-evidence]')?.dataset.propertyEvidence);
      if(lead)editInquiry(lead);
      return;
    }
    const nearby=event.target.closest('[data-property-nearby]');
    if(nearby){const lead=leads.get(nearby.closest('[data-property-evidence]').dataset.propertyEvidence);if(lead)await suggestParcels(nearby,lead);return}
    const confirm=event.target.closest('[data-confirm-alternate]');
    if(!confirm && !event.target.closest('[data-property-search]'))return;
    const node=event.target.closest('[data-property-evidence]');
    const l=leads.get(node?.dataset.propertyEvidence);
    if(!l)return;
    const input=node.querySelector('[data-property-address]').value.trim();
    const previous=results.get(l.id);
    const selected=confirm && previous?.signature===signature(l) && previous.input===input && previous.choices?.[Number(confirm.dataset.confirmAlternate)];
    if(confirm && !selected){
      node.querySelector('[data-property-search]').focus();
      return;
    }
    const today=ymdNY(),state={input,door:/^3\d{9}$/.test(input)?'':input,signature:signature(l),busy:true,reports:{},message:'Matching the Brooklyn parcel…'};
    results.set(l.id,state);redraw(l);
    const fresh=()=>results.get(l.id)===state && signature(leads.get(l.id))===state.signature;
    try{
      const p=selected?.parcel||await matchParcel(input);
      if(!fresh())return;
      if(!p){
        if(!/^3\d{9}$/.test(input))state.choices=await addressAlternates(input);
        state.message=state.choices?.length?'NYC Planning matched the storefront to a different parcel address. Review the proposed lot before loading building records.':'No Brooklyn parcel matched. Check the street address or enter a ten-digit BBL from ZoLa.';
        return;
      }
      const storefront=startingAddress(l);
      if(!selected && storefront && !/^3\d{9}$/.test(storefront) &&
          normalizeAddress(storefront)!==normalizeAddress(p.address||'') &&
          !(previous?.signature===state.signature && previous.parcel?.bbl===p.bbl)){
        state.choices=[{parcel:p,door:storefront}];
        state.message='The city parcel uses a different address. Review the lot before loading building records.';
        return;
      }
      state.parcel=p;state.message='Parcel matched. Checking five public record collections…';redraw(l);
      document.dispatchEvent(new CustomEvent('site-property-located',{detail:{id:l.id}}));
      let failures=0;
      await Promise.all(Object.keys(headings).map(async k=>{
        try{state.reports[k]=await detailReport(k,p,today)}
        catch{failures++;state.reports[k]=report(headings[k],'Lookup unavailable',[],'The public service did not return a usable result. Retry the lookup or inspect the linked source.')}
        if(fresh())redraw(l);
      }));
      state.message='Checked '+today+' (New York). '+(failures?failures+' of five record collections unavailable.':'Five record collections responded.');
    }catch(error){state.message='Lookup incomplete. '+(error.name==='AbortError'?'The public service took too long to respond. Try again or open the public sources below.':error.message==='Failed to fetch'?'Check your connection or open the public sources below.':error.message)}
    finally{state.busy=false;if(fresh())redraw(l)}
  });
  window.blockParcelEvidence={get,detailReport,matchParcel,normalizeAddress,ids,buildingSources,ymdNY};
  window.propertyEvidencePanel=panel;
  window.propertyEvidencePin=coordinates;
})();

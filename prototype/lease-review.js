// Lease facts stay on this device. Public-record responses are transient.
const leaseReviewPanel = (() => {
  const subjects = new Map();
  const fields = {
    unit: 'Unit or division', availability: 'Availability evidence', monthly: 'Monthly base rent ($)',
    terms: 'Lease terms and extras', sf: 'Indoor area (sq ft)', cafeUse: 'Café use',
    source: 'Evidence link', date: 'Evidence date', basis: 'Rent and area basis'
  };
  function safeLink(value) {
    if (typeof value !== 'string' || !/^https?:\/\//i.test(value)) return '';
    try {
      const url = new URL(value);
      return url.hostname && !url.username && !url.password ? url.href : '';
    } catch { return ''; }
  }
  function details(lead) {
    const data = lead.leaseDetails || {};
    return {
      unit: data.unit ?? lead.unit ?? '', terms: data.terms ?? '',
      source: safeLink(data.source ?? lead.source), date: data.date ?? lead.sourceDate ?? '',
      availability: data.availability ?? '', cafeUse: data.cafeUse ?? '',
      sf: lead.sf ?? '', monthly: base(lead) ?? '',
      basis: data.basis ?? (data.source && (lead.sf != null || lead.monthly != null) ? 'Source-reported' : 'Unspecified')
    };
  }
  function control(key, value) {
    const type = ['monthly','sf'].includes(key) ? 'number' : key === 'date' ? 'date' : 'text';
    if (key === 'basis') return '<label>'+fields[key]+'<select name="basis">'+
      ['Unspecified','Source-reported','Owner estimate'].map(option=>'<option'+(value===option?' selected':'')+'>'+option+'</option>').join('')+'</select></label>';
    return '<label>'+fields[key]+'<input name="'+key+'" type="'+type+'" '+
      (type==='number'?'min="0" step="any"':key==='source'?'maxlength="2048"':'maxlength="400"')+
      ' value="'+esc(value)+'"></label>';
  }
  function historicalEvidence(lead) {
    const record=lead.kind==='Storefronts' && lead.inventoryEvidence;
    if(!record)return '';
    const labels={monthly:'Rent',sf:'Area',terms:'Additional terms',cafeUse:'Café use'};
    const facts=Object.entries(record.factEvidence||{}).filter(([,proof])=>proof && typeof proof==='object').map(([name,proof])=>
      '<li>'+esc(labels[name]||name)+' · checked '+esc(proof.checkedOn)+
      (proof.confirmedOn?' · confirmed '+esc(proof.confirmedOn):' · direct confirmation not recorded')+
      ' · recheck '+esc(proof.recheckOn)+'</li>').join('');
    return '<details><summary>Original shared evidence snapshot</summary><p>Historical source evidence saved with this private copy. Private edits are not independently verified; recheck before relying on terms.</p>'+
      '<p>Availability evidence checked '+esc(record.checkedOn)+
      (record.confirmedOn?' · confirmed '+esc(record.confirmedOn):' · direct confirmation not recorded')+
      ' · recheck '+esc(record.recheckOn)+'</p><ul>'+facts+'</ul></details>';
  }
  function panel(lead) {
    subjects.set(lead.id, lead);
    const data=details(lead);
    const price=data.monthly===''?'Unknown':'$'+Number(data.monthly).toLocaleString('en-US')+' per month';
    const area=data.sf===''?'Unknown':esc(data.sf)+' sq ft';
    const row=([label,value])=>'<div><dt>'+label+'</dt><dd>'+value+'</dd></div>';
    return '<section class="card lease-review"><h3>Lease details</h3><dl class="lease-metrics">'+
      [['Unit or division',esc(data.unit)||'Unspecified'],['Base rent',price],['Indoor area',area]].map(row).join('')+'</dl><dl class="lease-facts">'+
      [
       ['Rent and area basis',esc(data.basis)],['Lease terms and extras',esc(data.terms)||'Unknown'],
       ['Availability evidence',esc(data.availability)||'Unknown'],['Café use',esc(data.cafeUse)||'Unknown'],
       ['Source',data.source?'<a href="'+esc(data.source)+'" target="_blank" rel="noreferrer">Open lease evidence</a>':'Unknown'],
       ['Evidence date',esc(data.date)||'Unknown']].map(row).join('')+
      '</dl>'+historicalEvidence(lead)+'<p>Before touring, check the unit, current asking terms and permitted café use.</p>'+
      '<details><summary>Edit and save privately</summary><form data-lease-edit="'+esc(lead.id)+'">'+
      '<div class="lease-fields">'+['unit','monthly','sf','basis','terms','availability','cafeUse','source','date'].map(key=>control(key,data[key])).join('')+'</div>'+
      '<p>Save these details to your private storefront comparison on this device.</p>'+
      '<button type="submit">Save private lease details</button><p role="status"></p></form></details></section>';
  }
  const normalize = value => String(value || '').trim().toLowerCase();
  document.addEventListener('submit', event => {
    const form=event.target;
    if (!form.matches('[data-lease-edit]')) return;
    event.preventDefault();
    const lead=subjects.get(form.dataset.leaseEdit);
    if (!lead || !form.reportValidity()) return;
    const value=key=>form.elements.namedItem(key).value.trim();
    const enteredSource=value('source'), source=safeLink(enteredSource);
    const fail=message=>{form.querySelector('[role=status]').textContent=message};
    if (enteredSource&&!source) return fail('Enter an http or https evidence link.');
    const leaseDetails={unit:value('unit'),terms:value('terms'),source,date:value('date'),
      availability:value('availability'),cafeUse:value('cafeUse'),basis:value('basis')};
    const owner=s.leads.find(item=>item.id===lead.id);
    const origin=lead.leaseOriginId || lead.curatedId || lead.id;
    const existing=owner || s.leads.find(item=>(item.leaseOriginId===origin || (lead.curatedId && item.curatedId===lead.curatedId)) &&
      normalize(item.leaseDetails?.unit ?? item.unit)===normalize(leaseDetails.unit));
    const address=lead.address || lead.capture?.address || '';
    const copy=existing ? {...existing} : {id:'user-'+crypto.randomUUID(),kind:'Storefronts',area:lead.area||'Brooklyn'};
    Object.assign(copy,{address,leaseDetails,leaseOriginId:origin});
    if (!copy.inventoryEvidence && lead.inventoryEvidence)
      copy.inventoryEvidence=JSON.parse(JSON.stringify(lead.inventoryEvidence));
    copy.name=address ? [address,leaseDetails.unit].filter(Boolean).join(' · ') : lead.name;
    if (lead.curatedId) copy.curatedId=lead.curatedId;
    if (lead.evidence) copy.evidence=lead.evidence;
    const originalSource=safeLink(lead.originalLeaseSource || lead.source);
    if (originalSource && !copy.originalLeaseSource) copy.originalLeaseSource=originalSource;
    copy.source=source;
    const sf=value('sf')===''?null:Number(value('sf'));
    const monthly=value('monthly')===''?null:Number(value('monthly'));
    if (monthly!==copy.monthly || (sf!==copy.sf && copy.askUnit && copy.askUnit!=='monthly')){
      copy.askUnit='monthly'; copy.askValue=monthly;
    }
    copy.monthly=monthly; copy.sf=sf;
    const next={...s,leads:existing?s.leads.map(item=>item.id===existing.id?copy:item):[...s.leads,copy]};
    const pin=lead.capture?.pin;
    if (Array.isArray(pin) && pin.length===2 && pin.every(Number.isFinite) && !existing) {
      copy.capture={address,addressConfirmed:false,description:lead.name||'Selected map pin',pin:pin.slice(),
        corridor:'',photo:'',phone:'',signText:''};
    }
    try { localStorage.setItem(key,JSON.stringify(deviceWorkspace(next))); }
    catch {return fail('Browser storage is unavailable. Your edits are still here.');}
    s=next;
    afterStorefrontLeadSaved(copy);
  });
  return panel;
})();

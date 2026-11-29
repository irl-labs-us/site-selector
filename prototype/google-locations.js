// Google search results and Street View metadata stay in memory; images are requested on demand.
(() => {
  if(!window.siteGoogleMapsKey)return;
  const inBrooklyn=point=>point&&point[0]>=-74.05&&point[0]<=-73.83&&point[1]>=40.56&&point[1]<=40.75;
  function addSnapshot(target,point){
    if(!target||!inBrooklyn(point)||!window.siteGoogleMapsEnabled)return;
    const panel=document.createElement('section');panel.className='google-streetview card';
    const heading=document.createElement('h3');heading.textContent='Street View';
    const button=document.createElement('button');button.type='button';button.textContent='Load Street View snapshot';
    const status=document.createElement('p');status.setAttribute('role','status');
    status.textContent='Look at the frontage before a visit. Imagery can be older than the listing.';
    panel.append(heading,status,button);target.append(panel);
    button.onclick=async()=>{
      button.disabled=true;status.textContent='Looking for nearby Street View imagery…';
      try{
        const {data}=await new google.maps.StreetViewService().getPanorama({
          location:{lat:point[1],lng:point[0]},radius:50,source:google.maps.StreetViewSource.OUTDOOR});
        if(!panel.isConnected)return;
        const camera=data.location.latLng;
        const lat=point[1]*Math.PI/180,cameraLat=camera.lat()*Math.PI/180,delta=(point[0]-camera.lng())*Math.PI/180;
        const heading=(Math.atan2(Math.sin(delta)*Math.cos(lat),Math.cos(cameraLat)*Math.sin(lat)-Math.sin(cameraLat)*Math.cos(lat)*Math.cos(delta))*180/Math.PI+360)%360;
        const params=new URLSearchParams({key:window.siteGoogleMapsKey,size:'640x400',pano:data.location.pano,
          heading:String(heading),pitch:'0',fov:'80',return_error_code:'true'});
        const img=document.createElement('img');img.alt='Google Street View near the selected location. Verify the storefront entrance.';
        img.referrerPolicy='strict-origin-when-cross-origin';
        img.onload=()=>{status.textContent=(data.imageDate?'Imagery date: '+data.imageDate+'. ':'')+'Nearby panorama; confirm the correct frontage. Availability and condition remain unverified.';button.hidden=true;};
        img.onerror=()=>{img.remove();status.textContent='Street View image unavailable. Check coverage or the key’s Street View Static API access, or inspect the location in person.';button.disabled=false;button.textContent='Try Street View again';};
        img.src='https://maps.googleapis.com/maps/api/streetview?'+params;panel.append(img);
      }catch{
        status.textContent='No usable Street View imagery was returned. You can continue reviewing this location or try again.';
        button.disabled=false;
      }
    };
  }
  function tools(){
    const map=document.getElementById('browse-map');
    if(!map||map.parentElement.querySelector('.google-location-tools'))return;
    const panel=document.createElement('section');panel.className='google-location-tools';
    const label=document.createElement('strong');label.textContent='Search Google Places';panel.append(label);
    const status=document.createElement('p');status.setAttribute('role','status');
    if(!window.siteGoogleMapsEnabled||!google.maps.places?.PlaceAutocompleteElement){
      status.textContent='Google Maps or Places is unavailable. Existing area search, lists and location review remain available.';panel.append(status);map.before(panel);return;
    }
    const search=new google.maps.places.PlaceAutocompleteElement({includedRegionCodes:['us'],
      locationRestriction:{west:-74.05,east:-73.83,south:40.56,north:40.75}});
    search.setAttribute('aria-label','Search Brooklyn addresses and businesses');
    search.addEventListener('gmp-select',async event=>{
      status.textContent='Finding this location…';
      try{
        const place=event.placePrediction.toPlace();await place.fetchFields({fields:['location']});
        if(!panel.isConnected)return;
        const point=[place.location.lng(),place.location.lat()];
        if(!inBrooklyn(point)){status.textContent='Choose a location within the Brooklyn pilot area.';return;}
        if(view==='Discovery'){
          setAreaCenter({label:'Selected Google place',pin:point,googlePlaceId:place.id});
          // This center is session-only; do not persist Google result content in saved search settings.
          document.querySelector('.google-location-tools [role="status"]').textContent='Google location selected. Rankings use the existing Brooklyn datasets.';
        }else{
          browseMap?.setView([point[1],point[0]],17);
          panel.querySelector('.google-streetview')?.remove();addSnapshot(panel,point);
          status.textContent='Google location selected. Confirm the address in the location review before saving a lead.';
        }
      }catch{status.textContent='Google Places could not load this location. Try another result or use the existing address search.';}
    });
    search.addEventListener('gmp-error',()=>{status.textContent='Google Places is unavailable. Use the existing address search and location review.';});
    panel.append(search,status);
    const terms=document.createElement('small');terms.innerHTML='Search uses Google Maps. <a href="https://maps.google.com/help/terms_maps/" target="_blank" rel="noreferrer">Google Maps terms</a> · <a href="https://policies.google.com/privacy" target="_blank" rel="noreferrer">Google privacy policy</a>';
    panel.append(terms);map.before(panel);
  }
  window.googleLocationTools={addSnapshot};
  window.gm_authFailure=()=>{
    window.siteGoogleMapsAuthFailed=true;
    const status=document.querySelector('.google-location-tools [role="status"]');
    if(status)status.textContent='Google Maps rejected this key or website. Your lists and location review are still available.';
  };
  let pending=false;
  const observer=new MutationObserver(()=>{if(!pending){pending=true;requestAnimationFrame(()=>{pending=false;tools();});}});
  document.addEventListener('DOMContentLoaded',()=>{tools();observer.observe(document.body,{childList:true,subtree:true});});
})();

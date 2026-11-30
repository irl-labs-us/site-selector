// Google search results and Street View metadata stay in memory; images are requested on demand.
(() => {
  if(!window.siteGoogleMapsKey)return;
  const inBrooklyn=point=>point&&point[0]>=-74.05&&point[0]<=-73.83&&point[1]>=40.56&&point[1]<=40.75;
  let snapshotPanel=null,snapshotAbort=null,selectionVersion=0,placeRequest=0,snapshotsEnabled=false;
  function clearSnapshot(){
    selectionVersion++;snapshotAbort?.abort();snapshotAbort=null;
    snapshotPanel?.remove();snapshotPanel=null;
  }
  function matchesAddress(expected,actual){
    const short=value=>String(value||'').split(',')[0].split(' · ')[0].trim();
    const normalize=value=>brooklynLocationSearch.normalize(short(value));
    const zip=String(expected||'').match(/\b112\d{2}\b/)?.[0];
    return !!short(expected)&&normalize(expected)===normalize(actual)&&(!zip||String(actual).includes(zip));
  }
  function bounded(promise){
    let timer;return Promise.race([promise,new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('Location lookup timed out')),10000);})]).finally(()=>clearTimeout(timer));
  }
  // Project onto the existing Census street centerlines, not the business/interior pin.
  function streetCamera(target){
    if(typeof radiusStreets==='undefined')return null;
    const sx=111195*Math.cos(target[1]*Math.PI/180),sy=111195;
    let closest=null,distance=Infinity;
    for(const street of radiusStreets){
      if(!street.slice(3,7).some(Boolean))continue;
      const points=street[7];
      for(let i=1;i<points.length;i++){
        const a=points[i-1],b=points[i],dx=(b[0]-a[0])*sx,dy=(b[1]-a[1])*sy;
        const length=dx*dx+dy*dy;if(!length)continue;
        const t=Math.max(0,Math.min(1,((target[0]-a[0])*sx*dx+(target[1]-a[1])*sy*dy)/length));
        const point=[a[0]+t*(b[0]-a[0]),a[1]+t*(b[1]-a[1])];
        const meters=Math.hypot((target[0]-point[0])*sx,(target[1]-point[1])*sy);
        if(meters<distance){distance=meters;closest=point;}
      }
    }
    if(distance<2||distance>60)return null;
    return closest;
  }
  function cameraHeading(camera,target){
    const lat=target[1]*Math.PI/180,cameraLat=camera[1]*Math.PI/180,delta=(target[0]-camera[0])*Math.PI/180;
    return (Math.atan2(Math.sin(delta)*Math.cos(lat),Math.cos(cameraLat)*Math.sin(lat)-Math.sin(cameraLat)*Math.cos(lat)*Math.cos(delta))*180/Math.PI+360)%360;
  }
  function addSnapshot(target,point,listing={}, {autoLoad=false}={}){
    clearSnapshot();
    if(!target||!window.siteGoogleMapsEnabled)return;
    const version=selectionVersion,owned=!!listing.id;
    const current=()=>snapshotPanel===panel&&panel.isConnected&&selectionVersion===version;
    const address=listing.snapshotAddress||listing.address||'';
    const label=listing.name||listing.address||'Selected location';
    const panel=document.createElement('section');panel.className='google-streetview card';
    snapshotPanel=panel;panel.dataset.listingId=listing.id||'';panel.dataset.listingLabel=label;
    const heading=document.createElement('h3');heading.textContent='Street View · '+label;
    const button=document.createElement('button');button.type='button';button.textContent='Load Street View snapshot';
    const status=document.createElement('p');status.setAttribute('role','status');
    status.textContent='Look at the frontage before a visit. Imagery can be older than the listing.';
    panel.append(heading,status,button);target.append(panel);
    button.onclick=async()=>{
      button.disabled=true;if(owned)snapshotsEnabled=true;
      const unavailable=()=>{if(!current())return;status.textContent='Outdoor Street View image unavailable near the selected street position, or the image service could not be reached. Continue reviewing the location, inspect it in person, or try again.';button.disabled=false;button.textContent='Try Street View again';};
      try{
        if(!inBrooklyn(point)){
          if(!address){status.textContent='Confirm this listing’s address or entrance pin before loading Street View.';button.disabled=false;return;}
          status.textContent='Finding this listing’s address…';
          const {places}=await bounded(google.maps.places.Place.searchByText({textQuery:/\bBrooklyn\b/i.test(address)?address:address+', Brooklyn, NY',fields:['location','formattedAddress'],maxResultCount:5,
            locationRestriction:{west:-74.05,east:-73.83,south:40.56,north:40.75}}));
          if(!current())return;
          const matches=places.filter(place=>matchesAddress(address,place.formattedAddress)&&place.location&&inBrooklyn([place.location.lng(),place.location.lat()]));
          // Several businesses can share one address. Co-located exact matches describe
          // the same frontage; separated matches still require owner confirmation.
          const first=matches[0]?.location;
          const coLocated=first&&matches.every(place=>Math.hypot((place.location.lng()-first.lng())*84500,(place.location.lat()-first.lat())*111100)<=25);
          if(!coLocated){status.textContent='This listing’s location is not uniquely confirmed. Select its matching address in Google Places or confirm an entrance pin.';button.disabled=false;return;}
          point=[matches[0].location.lng(),matches[0].location.lat()];
        }
      }catch{unavailable();return;}
      if(!current())return;
      status.textContent='Looking for outdoor Street View imagery…';
      const street=streetCamera(point);
      if(!street){status.textContent='No nearby street camera position could be established. Confirm the entrance pin or inspect the location in person.';button.disabled=false;return;}
      try{
        // Search the official Google collection at the street, not at the interior pin.
        const lookup=new URLSearchParams({key:window.siteGoogleMapsKey,location:street[1]+','+street[0],radius:'25',source:'google'});
        const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),10000);snapshotAbort=controller;
        let data;
        try{
          const response=await fetch('https://maps.googleapis.com/maps/api/streetview/metadata?'+lookup,{signal:controller.signal,referrerPolicy:'strict-origin-when-cross-origin'});
          if(!response.ok)throw Error('Metadata unavailable');
          data=await response.json();
        }finally{clearTimeout(timer);}
        if(!current())return;
        if(data.status!=='OK'||typeof data.pano_id!=='string'||!data.pano_id||!Number.isFinite(data.location?.lat)||!Number.isFinite(data.location?.lng))throw Error('No usable street panorama');
        const camera=[data.location.lng,data.location.lat];
        const meters=Math.hypot((camera[0]-street[0])*111195*Math.cos(point[1]*Math.PI/180),(camera[1]-street[1])*111195);
        if(meters>35)throw Error('Camera is outside the nearby street search');
        // Use this metadata result only for this request and aim from the actual camera.
        const params=new URLSearchParams({key:window.siteGoogleMapsKey,size:'640x400',pano:data.pano_id,
          heading:String(cameraHeading(camera,point)),pitch:'0',fov:'80',source:'google',return_error_code:'true'});
        const img=document.createElement('img');img.alt='Outdoor Google Street View facing the selected location. Verify the storefront entrance.';
        img.referrerPolicy='strict-origin-when-cross-origin';
        img.onload=()=>{if(!current())return;status.textContent=(/^\d{4}-\d{2}$/.test(data.date||'')?'Imagery date: '+data.date+'. ':'')+'Street view from the nearby road facing the selected location; confirm the correct frontage. Availability and condition remain unverified.';button.hidden=true;};
        img.onerror=()=>{img.remove();unavailable();};
        img.src='https://maps.googleapis.com/maps/api/streetview?'+params;panel.append(img);
      }catch{unavailable();}
    };
    if(owned&&(autoLoad||snapshotsEnabled))button.click();
  }

  let controlMap=null,controlObserver=null;
  function alignMapControls(map){
    if(controlMap!==map){
      controlObserver?.disconnect();controlMap=map;
      const update=()=>{
        if(!map.isConnected)return;
        map.parentElement.style.setProperty('--google-map-top',map.offsetTop+'px');
      };
      controlObserver=new ResizeObserver(update);controlObserver.observe(map.parentElement);update();
    }else map.parentElement.style.setProperty('--google-map-top',map.offsetTop+'px');
  }
  function tools(){
    const map=document.getElementById('browse-map');
    if(!map)return;
    alignMapControls(map);
    if(map.parentElement.querySelector('.google-location-tools'))return;
    const panel=document.createElement('section');panel.className='google-location-tools';
    const label=document.createElement('strong');label.textContent='Search Google Places';panel.append(label);
    const status=document.createElement('p');status.setAttribute('role','status');
    if(!window.siteGoogleMapsEnabled||!google.maps.places?.PlaceAutocompleteElement){
      status.textContent='Google Maps or Places is unavailable. Existing area search, lists and location review remain available.';panel.append(status);map.after(panel);return;
    }
    const search=new google.maps.places.PlaceAutocompleteElement({includedRegionCodes:['us'],
      locationRestriction:{west:-74.05,east:-73.83,south:40.56,north:40.75}});
    search.setAttribute('aria-label','Search Brooklyn addresses and businesses');
    search.addEventListener('gmp-select',async event=>{
      clearSnapshot();const version=selectionVersion,request=++placeRequest;
      status.textContent='Finding this location…';
      try{
        const place=event.placePrediction.toPlace();await place.fetchFields({fields:['location','formattedAddress']});
        if(!panel.isConnected||version!==selectionVersion||request!==placeRequest)return;
        if(typeof place.formattedAddress!=='string'||!place.formattedAddress.trim())throw Error('No address label returned');
        const point=[place.location.lng(),place.location.lat()];
        if(!inBrooklyn(point)){status.textContent='Choose a location within the Brooklyn pilot area.';return;}
        if(view==='Discovery'){
          setAreaCenter({label:'Selected Google place',pin:point,googlePlaceId:place.id});
          // This center is session-only; do not persist Google result content in saved search settings.
          tools();
          document.querySelector('.google-location-tools [role="status"]').textContent='Google location selected. Rankings use the existing Brooklyn datasets.';
        }else{
          if(view!=='Locations')navigate('Locations');
          selectGoogleLocation({address:place.formattedAddress,pin:point,placeId:place.id});
          browseMap?.setView([point[1],point[0]],17);
          tools();
          const message=document.querySelector('.google-location-tools [role="status"]');
          if(message)message.textContent='Location review and Street View now follow the selected address.';
        }
      }catch{if(!panel.isConnected||version!==selectionVersion||request!==placeRequest)return;status.textContent='Google Places could not load this location. Try another result or use the existing address search.';}
    });
    search.addEventListener('gmp-error',()=>{status.textContent='Google Places is unavailable. Use the existing address search and location review.';});
    panel.append(search,status);
    const terms=document.createElement('small');terms.innerHTML='Search uses Google Maps. <a href="https://maps.google.com/help/terms_maps/" target="_blank" rel="noreferrer">Google Maps terms</a> · <a href="https://policies.google.com/privacy" target="_blank" rel="noreferrer">Google privacy policy</a>';
    panel.append(terms);map.after(panel);
  }
  window.googleLocationTools={addSnapshot,clearSnapshot,matchesAddress};
  window.gm_authFailure=()=>{
    window.siteGoogleMapsAuthFailed=true;
    const status=document.querySelector('.google-location-tools [role="status"]');
    if(status)status.textContent='Google Maps rejected this key or website. Your lists and location review are still available.';
  };
  let pending=false;
  const observer=new MutationObserver(()=>{if(!pending){pending=true;requestAnimationFrame(()=>{pending=false;tools();});}});
  document.addEventListener('DOMContentLoaded',()=>{tools();observer.observe(document.body,{childList:true,subtree:true});});
})();

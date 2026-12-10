// A visual, owner-selected point; never an automatic entrance or traffic match.
(function(root,factory){const create=factory();if(typeof module==='object'&&module.exports)module.exports=create;else root.createCafeLocationMap=create;})(typeof globalThis==='object'?globalThis:this,()=>function({target,provider,token,point,onMove,onReady,onError}){
  let map,dead=false,ready=false,current=point||[-73.95,40.65];
  const valid=p=>Array.isArray(p)&&p.length===2&&p.every(Number.isFinite)&&Math.abs(p[0])<=180&&Math.abs(p[1])<=90;
  const commit=()=>{if(dead||!map)return;const p=map.getCenter(),next=[Number(p.lng.toFixed(6)),Number(p.lat.toFixed(6))];if(!valid(next)||current&&next.every((n,i)=>n===current[i]))return;current=next;onMove([...next]);};
  const api={available:false,show(pin){if(dead||!map||!valid(pin))return;current=null;map.jumpTo({center:pin,zoom:17});commit();},destroy(){dead=true;map?.remove();}};
  if(!provider||!/^pk\./.test(token||'')){onError();return api;}
  try{
    map=new provider.Map({container:target,accessToken:token,style:'mapbox://styles/mapbox/light-v11',center:current,zoom:point?17:11,maxZoom:19,attributionControl:true,dragRotate:false,pitchWithRotate:false});
    api.available=true;
    map.addControl(new provider.NavigationControl({showCompass:false}),'top-right');
    map.on('load',()=>{if(!dead){ready=true;api.available=true;onReady();}});
    map.on('moveend',commit);
    map.on('click',event=>api.show([event.lngLat.lng,event.lngLat.lat]));
    map.on('error',event=>{if(!dead&&(!ready||[401,403].includes(event.error?.status))){api.available=false;onError();}});
  }catch{map?.remove();map=null;api.available=false;onError();}
  return api;
});

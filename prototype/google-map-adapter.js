// The existing Scout Map layer contract, rendered with native Google Maps and Data layers.
// Leaflet supplies geometry helpers; the unconfigured/offline preview retains its existing map.
(() => {
  if (!window.siteGoogleMapsKey || !window.google?.maps?.Map) return;
  const geometry=window.L, gm=google.maps;
  const ll=value=>geometry.latLng(value);
  const nativePoint=value=>{const p=ll(value);return {lat:p.lat,lng:p.lng};};
  const fromNative=value=>geometry.latLng(value.lat(),value.lng());
  class Events {
    constructor(){this.handlers=new Map();}
    on(names,fn){for(const name of names.split(' ')){if(!this.handlers.has(name))this.handlers.set(name,[]);this.handlers.get(name).push(fn);}return this;}
    emit(name,event={}){for(const fn of this.handlers.get(name)||[])fn({...event,target:this});}
  }
  class MapView extends Events {
    constructor(target){
      super();this.container=typeof target==='string'?document.getElementById(target):target;
      this.layers=new Set();this.panes=new Map();this.dead=false;this.currentPopup=null;
      this.container.classList.add('google-map-provider');
      this.native=new gm.Map(this.container,{center:{lat:40.65,lng:-73.95},zoom:12,maxZoom:19,
        mapTypeControl:false,fullscreenControl:true,fullscreenControlOptions:{position:gm.ControlPosition.LEFT_TOP},streetViewControl:true,gestureHandling:'greedy',clickableIcons:false});
      this.listeners=[this.native.addListener('idle',()=>{if(!this.dead){this.emit('zoomend');this.emit('moveend');}}),
        this.native.addListener('dragend',()=>this.emit('dragend'))];
    }
    setView(point,zoom){this.native.setCenter(nativePoint(point));if(zoom!=null)this.native.setZoom(zoom);return this;}
    getCenter(){return fromNative(this.native.getCenter());}
    getZoom(){return this.native.getZoom()||12;}
    getContainer(){return this.container;}
    fitBounds(points,options={}){
      const bounds=geometry.latLngBounds(points),b=new gm.LatLngBounds(nativePoint(bounds.getSouthWest()),nativePoint(bounds.getNorthEast()));
      this.native.fitBounds(b,options.padding?.[0]??28);
      if(options.maxZoom)gm.event.addListenerOnce(this.native,'idle',()=>{if(!this.dead&&this.getZoom()>options.maxZoom)this.native.setZoom(options.maxZoom);});
      return this;
    }
    getBounds(){const b=this.native.getBounds();return b?geometry.latLngBounds(fromNative(b.getSouthWest()),fromNative(b.getNorthEast())):this.getCenter().toBounds(10000);}
    latLngToContainerPoint(point){
      const z=this.getZoom(),center=geometry.CRS.EPSG3857.latLngToPoint(this.getCenter(),z),p=geometry.CRS.EPSG3857.latLngToPoint(ll(point),z);
      return geometry.point(p.x-center.x+this.container.clientWidth/2,p.y-center.y+this.container.clientHeight/2);
    }
    mouseEventToLatLng(event){
      const rect=this.container.getBoundingClientRect(),z=this.getZoom(),center=geometry.CRS.EPSG3857.latLngToPoint(this.getCenter(),z);
      return geometry.CRS.EPSG3857.pointToLatLng(geometry.point(center.x+event.clientX-rect.left-rect.width/2,center.y+event.clientY-rect.top-rect.height/2),z);
    }
    invalidateSize(){if(!this.dead)gm.event.trigger(this.native,'resize');return this;}
    getPane(name){return this.panes.get(name);}
    createPane(name){const node=document.createElement('div');this.panes.set(name,node);return node;}
    addLayer(layer){this.layers.add(layer);layer.attach(this);return this;}
    removeLayer(layer){layer?.detach();this.layers.delete(layer);return this;}
    remove(){this.dead=true;this.currentPopup?.close();for(const layer of this.layers)layer.detach();this.layers.clear();for(const listener of this.listeners)listener.remove();gm.event.clearInstanceListeners(this.native);this.container.replaceChildren();this.container.classList.remove('google-map-provider');}
  }
  class Layer extends Events {
    addTo(parent){this.parent=parent;parent.addLayer(this);return this;}
    remove(){this.parent?.removeLayer(this);return this;}
    bindTooltip(text){this.title=String(text).replace(/<[^>]*>/g,'');if(this.node)this.node.title=this.title;return this;}
    bindPopup(content,options={}){this.popupContent=content;this.popupOptions=options;return this;}
    openPopup(point){if(this.popupContent!==undefined&&this.map){this.popup??=new Popup(this.popupOptions);this.popup.setLatLng(point||this.point||this.getBounds().getCenter()).setContent(typeof this.popupContent==='function'?this.popupContent():this.popupContent).openOn(this.map);}return this;}
    getPopup(){return this.popup;}
    isPopupOpen(){return !!this.popup?.isOpen();}
    attach(map){this.map=map;}
    detach(){this.popup?.close();this.map=null;}
  }
  class Group extends Layer {
    constructor(){super();this.layers=new Set();}
    addLayer(layer){this.layers.add(layer);if(this.map)layer.attach(this.map);return this;}
    removeLayer(layer){layer.detach();this.layers.delete(layer);return this;}
    getLayers(){return [...this.layers];}
    attach(map){super.attach(map);for(const layer of this.layers)layer.attach(map);}
    detach(){for(const layer of this.layers)layer.detach();super.detach();}
    setStyle(style){for(const layer of this.layers)layer.setStyle?.(style);return this;}
  }
  class Marker extends Layer {
    constructor(point,options={}){super();this.point=ll(point);this.options=options;this.title=options.title||options.alt||'';}
    attach(map){
      super.attach(map);const self=this;
      this.overlay=new class extends gm.OverlayView {
        onAdd(){
          const node=document.createElement('div');self.node=node;node.className=self.options.icon?.className||'google-scout-dot';
          node.style.cssText='position:absolute;pointer-events:auto;';node.title=self.title;
          const html=self.options.icon?.html;
          if(html instanceof Node)node.append(html);else if(html)node.innerHTML=html;
          if(!node.querySelector('button')){node.tabIndex=0;node.setAttribute('role','button');node.setAttribute('aria-label',self.title||'Map location');}
          node.addEventListener('click',event=>{event.stopPropagation();self.emit('click',{originalEvent:event});self.openPopup();});
          node.addEventListener('keydown',event=>{if(event.target===node&&['Enter',' '].includes(event.key)){event.preventDefault();node.click();}});
          gm.OverlayView.preventMapHitsAndGesturesFrom(node);this.getPanes().overlayMouseTarget.append(node);
        }
        draw(){const p=this.getProjection().fromLatLngToDivPixel(new gm.LatLng(nativePoint(self.point)));const anchor=self.options.icon?.iconAnchor||[4,4];self.node.style.left=p.x-anchor[0]+'px';self.node.style.top=p.y-anchor[1]+'px';self.node.style.zIndex=String(self.options.zIndexOffset||1);}
        onRemove(){self.node?.remove();self.node=null;}
      }();this.overlay.setMap(map.native);
    }
    setLatLng(point){this.point=ll(point);this.overlay?.draw();return this;}
    detach(){this.overlay?.setMap(null);this.overlay=null;super.detach();}
  }
  class Circle extends Layer {
    constructor(point,style={}){super();this.point=ll(point);this.style=style;}
    attach(map){
      super.attach(map);this.native=new gm.Marker({map:map.native,position:nativePoint(this.point),clickable:this.style.interactive!==false,
        icon:{path:gm.SymbolPath.CIRCLE,scale:this.style.radius||3,strokeColor:this.style.color,strokeWeight:this.style.weight||1,
          fillColor:this.style.fillColor||this.style.color,fillOpacity:this.style.fillOpacity??.8}});
      this.native.addListener('click',()=>{this.emit('click');this.openPopup();});
    }
    setLatLng(point){this.point=ll(point);this.native?.setPosition(nativePoint(this.point));return this;}
    detach(){this.native?.setMap(null);super.detach();}
  }
  // SS-BK-17: café-model block faces are drawn as lines.
  class Polyline extends Layer {
    constructor(points,style={}){super();this.points=points.map(ll);this.style=style;}
    attach(map){
      super.attach(map);
      this.native=new gm.Polyline({map:map.native,path:this.points.map(nativePoint),strokeColor:this.style.color,strokeWeight:this.style.weight||2,
        strokeOpacity:this.style.opacity??1,clickable:this.style.interactive!==false,zIndex:Math.round(this.style.weight||1)});
      this.native.addListener('click',event=>{this.emit('click',{originalEvent:event.domEvent});this.openPopup(event.latLng?fromNative(event.latLng):undefined);});
    }
    getBounds(){return geometry.latLngBounds(this.points);}
    setStyle(style){this.style={...this.style,...style};this.native?.setOptions({strokeColor:this.style.color,strokeWeight:this.style.weight,strokeOpacity:this.style.opacity});return this;}
    detach(){this.native?.setMap(null);this.native=null;super.detach();}
  }
  class Popup {
    constructor(options={}){this.options=options;this.open=false;this.native=new gm.InfoWindow();this.native.addListener('closeclick',()=>this.close());}
    setLatLng(point){this.point=ll(point);return this;}
    getLatLng(){return this.point;}
    setContent(content){this.content=content;return this;}
    isOpen(){return this.open;}
    openOn(map){map.currentPopup?.close();this.map=map;map.currentPopup=this;this.open=true;this.update();this.native.open({map:map.native,shouldFocus:false});map.emit('popupopen',{popup:this});return this;}
    update(){const node=document.createElement('div');node.style.cssText='max-width:360px;overflow:auto;';node.style.maxHeight=(this.options.maxHeight||360)+'px';if(this.content instanceof Node)node.append(this.content);else node.innerHTML=this.content||'';this.native.setOptions({content:node,position:nativePoint(this.point),maxWidth:this.options.maxWidth||360});return this;}
    close(){if(!this.open)return;this.open=false;this.native.close();if(this.map?.currentPopup===this)this.map.currentPopup=null;this.map?.emit('popupclose',{popup:this});}
  }
  const googleStyle=style=>({strokeColor:style.color,strokeWeight:style.weight,fillColor:style.fillColor,fillOpacity:style.fillOpacity,clickable:style.interactive!==false,zIndex:style.interactive===false?-1:style.weight>1?10:0});
  class FeatureLayer extends Layer {
    constructor(feature,data,native,style){super();this.feature=feature;this.data=data;this.native=native;this.style=style;}
    setStyle(style){this.style={...this.style,...style};this.data.overrideStyle(this.native,googleStyle(this.style));return this;}
    bringToFront(){this.data.overrideStyle(this.native,{zIndex:10});return this;}
    getBounds(){const points=[];this.native.getGeometry().forEachLatLng(p=>points.push(fromNative(p)));return geometry.latLngBounds(points);}
  }
  function geoJSON(collection,options={}){
    const group=new Group(),data=new gm.Data();group.data=data;
    const records=collection.features.filter(feature=>!options.filter||options.filter(feature));
    const native=data.addGeoJson({type:'FeatureCollection',features:records}),byFeature=new Map();
    records.forEach((feature,i)=>{const style=options.style(feature),layer=new FeatureLayer(feature,data,native[i],style);byFeature.set(native[i],layer);group.addLayer(layer);layer.setStyle(style);options.onEachFeature?.(feature,layer);});
    const attach=group.attach.bind(group),detach=group.detach.bind(group);
    group.attach=map=>{attach(map);data.setMap(map.native);};group.detach=()=>{data.setMap(null);detach();};
    data.addListener('click',event=>{const layer=byFeature.get(event.feature);layer.emit('click');layer.openPopup(fromNative(event.latLng));});
    return group;
  }
  window.L={...geometry,map:target=>new MapView(target),marker:(point,options)=>new Marker(point,options),
    circleMarker:(point,options)=>new Circle(point,options),polyline:(points,options)=>new Polyline(points,options),layerGroup:()=>new Group(),geoJSON,
    divIcon:options=>options,popup:options=>new Popup(options),canvas:()=>null,
    tileLayer:()=>({addTo(){return this;},on(){return this;}})};
  window.siteGoogleMapsEnabled=true;
  const style=document.createElement('style');style.textContent='.google-map-provider .explorer-map-key{bottom:45px;max-width:calc(100% - 84px)}.browse-map #explorer-map-settings{top:calc(var(--google-map-top,0px) + 10px)}.explorer-home .browse-map .map-search{top:calc(var(--google-map-top,0px) + 66px)}.google-scout-dot{width:8px;height:8px;border-radius:50%;background:#225849}.google-location-tools{padding:8px 10px;background:transparent;border:0;border-top:1px solid #d9ded4;border-radius:0;margin:8px 0 0;font-size:12px}.google-location-tools>strong{display:block;font-size:12px;font-weight:600;margin-bottom:4px;color:#52635b}.google-location-tools>[role=status]{font-size:12px;margin:4px 0}.google-location-tools>[role=status]:empty{display:none}.google-location-tools>small{display:block;font-size:11px;line-height:1.4;margin-top:4px}.google-location-tools gmp-place-autocomplete{display:block;max-width:100%;color-scheme:light}.google-streetview img{display:block;width:100%;max-width:640px;height:auto;border-radius:8px}.google-streetview small{display:block;margin-top:8px}.gm-style .gm-style-iw{color:#153d39}.gm-style .gm-style-iw button{max-width:100%}';document.head.append(style);
})();

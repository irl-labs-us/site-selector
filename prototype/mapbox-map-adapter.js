// Native Mapbox GL renderer behind the existing map-layer contract.
// Leaflet is retained only for local geometry helpers and a blank, offline ranked-map state.
(() => {
  if(window.siteMapboxAdapterLoaded)return;window.siteMapboxAdapterLoaded=true;
  const G=window.L, MB=window.mapboxgl;
  if(!G)return;
  const blank=(target,options)=>{const map=G.map(target,options);const note=document.createElement('p');note.className='map-provider-notice';note.setAttribute('role','status');note.textContent='Map unavailable · ranked blocks still work';map.getContainer().append(note);return map;};
  if(!MB||!/^pk\./.test(window.siteMapboxToken||'')){
    const create=G.map;
    G.map=(target,options)=>{const map=create(target,options);const note=document.createElement('p');note.className='map-provider-notice';note.setAttribute('role','status');note.textContent='Map unavailable · ranked blocks still work';map.getContainer().append(note);return map;};
    // No Google or OpenStreetMap fallback requests. A token is needed for the basemap.
    G.tileLayer=()=>({addTo(){return this},on(){return this}});return;
  }
  let uid=0;
  const ll=p=>G.latLng(p),xy=p=>{p=ll(p);return [p.lng,p.lat]},back=p=>G.latLng(p.lat,p.lng);
  class Events {
    constructor(){this.handlers=new Map()}
    on(names,fn){for(const n of names.split(' ')){if(!this.handlers.has(n))this.handlers.set(n,[]);this.handlers.get(n).push(fn)}return this}
    emit(n,event={}){for(const fn of this.handlers.get(n)||[])fn({...event,target:this})}
  }
  class MapView extends Events {
    constructor(target){
      super();this.container=typeof target==='string'?document.getElementById(target):target;this.layers=new Set();this.vectors=new Map();this.panes=new Map();this.dead=false;this.ready=false;this.frame=null;
      this.container.classList.add('mapbox-provider');
      try{this.native=new MB.Map({container:this.container,accessToken:window.siteMapboxToken,style:'mapbox://styles/mapbox/light-v11',center:[-73.95,40.65],zoom:11,maxZoom:18,attributionControl:true,dragRotate:false,pitchWithRotate:false});}
      catch(error){this.container.classList.remove('mapbox-provider');this.container.replaceChildren();return blank(target,{scrollWheelZoom:true})}
      this.native.addControl(new MB.NavigationControl({showCompass:false}),'top-left');
      this.native.on('load',()=>{if(this.dead)return;this.ready=true;this.notice?.remove();this.notice=null;this.initializeVectors();this.flush()});
      for(const event of ['moveend','zoomend','dragend'])this.native.on(event,e=>{if(!this.dead)this.emit(event,{originalEvent:e.originalEvent})});
      this.native.on('error',event=>{if(this.dead||(this.ready&&![401,403].includes(event.error?.status)))return;if(!this.notice){this.notice=document.createElement('p');this.notice.className='map-provider-notice';this.notice.setAttribute('role','status');this.notice.textContent='Map could not load · use the ranked list';this.container.append(this.notice)}});
      this.native.on('click',e=>{
        const names=['scout-circles','scout-lines','scout-polygon-lines','scout-fills'].filter(id=>this.native.getLayer(id));
        if(!names.length)return;const hits=this.native.queryRenderedFeatures([[e.point.x-5,e.point.y-5],[e.point.x+5,e.point.y+5]],{layers:names});
        const hit=hits.find(f=>this.vectors.get(String(f.properties.scoutId))?.style.interactive!==false),layer=hit&&this.vectors.get(String(hit.properties.scoutId));
        if(layer){layer.emit('click',{originalEvent:e.originalEvent});layer.openPopup(back(e.lngLat))}
      });
    }
    initializeVectors(){
      this.native.addSource('scout-data',{type:'geojson',data:{type:'FeatureCollection',features:[]}});
      const color=['get','color'],width=['get','weight'],opacity=['get','opacity'];
      this.native.addLayer({id:'scout-fills',type:'fill',source:'scout-data',filter:['==',['geometry-type'],'Polygon'],paint:{'fill-color':['get','fillColor'],'fill-opacity':['get','fillOpacity']}});
      this.native.addLayer({id:'scout-polygon-lines',type:'line',source:'scout-data',filter:['==',['geometry-type'],'Polygon'],paint:{'line-color':color,'line-width':width,'line-opacity':opacity}});
      this.native.addLayer({id:'scout-lines',type:'line',source:'scout-data',filter:['==',['geometry-type'],'LineString'],paint:{'line-color':color,'line-width':width,'line-opacity':opacity},layout:{'line-cap':'round','line-join':'round'}});
      this.native.addLayer({id:'scout-circles',type:'circle',source:'scout-data',filter:['==',['geometry-type'],'Point'],paint:{'circle-radius':['get','radius'],'circle-color':['get','fillColor'],'circle-opacity':['get','fillOpacity'],'circle-stroke-color':color,'circle-stroke-width':width}});
    }
    schedule(){if(this.dead||this.frame!==null)return;this.frame=requestAnimationFrame(()=>{this.frame=null;if(this.ready&&!this.dead)this.flush()})}
    flush(){if(!this.ready||this.dead)return;this.native.getSource('scout-data')?.setData({type:'FeatureCollection',features:[...this.vectors.values()].map(v=>({type:'Feature',id:v.id,geometry:v.geometry,properties:{scoutId:v.id,color:v.style.color||'#225849',fillColor:v.style.fillColor||v.style.color||'#225849',weight:v.style.weight??1,opacity:v.style.opacity??1,fillOpacity:v.style.fillOpacity??.1,radius:v.style.radius??3}}))})}
    setView(p,z){this.native.jumpTo({center:xy(p),...(z==null?{}:{zoom:z-1})});return this}
    getCenter(){return back(this.native.getCenter())}
    getZoom(){return this.native.getZoom()+1}
    getContainer(){return this.container}
    getBounds(){const b=this.native.getBounds();return b?G.latLngBounds(back(b.getSouthWest()),back(b.getNorthEast())):this.getCenter().toBounds(10000)}
    fitBounds(points,options={}){const b=G.latLngBounds(points),pad=options.padding||[28,28];this.native.fitBounds([xy(b.getSouthWest()),xy(b.getNorthEast())],{padding:{top:pad[1]??pad[0],bottom:pad[1]??pad[0],left:pad[0],right:pad[0]},duration:options.animate===false?0:250,maxZoom:(options.maxZoom??19)-1});return this}
    latLngToContainerPoint(p){const q=this.native.project(xy(p));return G.point(q.x,q.y)}
    mouseEventToLatLng(e){const r=this.container.getBoundingClientRect();return back(this.native.unproject([e.clientX-r.left,e.clientY-r.top]))}
    invalidateSize(){if(!this.dead)this.native.resize();return this}
    getPane(name){return this.panes.get(name)}
    createPane(name){const el=document.createElement('div');this.panes.set(name,el);return el}
    addLayer(layer){this.layers.add(layer);layer.attach(this);return this}
    removeLayer(layer){layer?.detach();this.layers.delete(layer);return this}
    remove(){if(this.dead)return;this.dead=true;if(this.frame!==null)cancelAnimationFrame(this.frame);this.currentPopup?.close();for(const l of this.layers)l.detach();this.layers.clear();this.vectors.clear();this.native.remove();this.container.classList.remove('mapbox-provider')}
  }
  class Layer extends Events {
    addTo(parent){this.parent=parent;parent.addLayer(this);return this}
    remove(){this.parent?.removeLayer(this);return this}
    attach(map){this.map=map}
    detach(){this.popup?.close();this.map=null}
    bindTooltip(text){this.title=String(text).replace(/<[^>]*>/g,'');if(this.node)this.node.title=this.title;return this}
    bindPopup(content,options={}){this.popupContent=content;this.popupOptions=options;return this}
    openPopup(point){if(this.popupContent!==undefined&&this.map){this.popup??=new Popup(this.popupOptions);this.popup.setLatLng(point||this.point||this.getBounds().getCenter()).setContent(typeof this.popupContent==='function'?this.popupContent():this.popupContent).openOn(this.map)}return this}
    getPopup(){return this.popup}
    isPopupOpen(){return !!this.popup?.isOpen()}
  }
  class Group extends Layer {
    constructor(){super();this.layers=new Set()}
    addLayer(layer){this.layers.add(layer);if(this.map)layer.attach(this.map);return this}
    removeLayer(layer){layer.detach();this.layers.delete(layer);return this}
    getLayers(){return [...this.layers]}
    attach(map){super.attach(map);for(const l of this.layers)l.attach(map)}
    detach(){for(const l of this.layers)l.detach();super.detach()}
    setStyle(style){for(const l of this.layers)l.setStyle?.(style);return this}
  }
  class Vector extends Layer {
    constructor(geometry,style={}){super();this.id=String(++uid);this.geometry=geometry;this.style=style}
    attach(map){super.attach(map);map.vectors.set(this.id,this);map.schedule()}
    detach(){if(this.map){this.map.vectors.delete(this.id);this.map.schedule()}super.detach()}
    setStyle(style){this.style={...this.style,...style};this.map?.schedule();return this}
    getBounds(){const points=[];function collect(a){if(typeof a[0]==='number')points.push([a[1],a[0]]);else a.forEach(collect)}collect(this.geometry.coordinates);return G.latLngBounds(points)}
    bringToFront(){if(this.map){this.map.vectors.delete(this.id);this.map.vectors.set(this.id,this);this.map.schedule()}return this}
    setLatLng(p){this.point=ll(p);this.geometry={type:'Point',coordinates:xy(p)};this.map?.schedule();return this}
  }
  class Marker extends Layer {
    constructor(p,options={}){super();this.point=ll(p);this.options=options}
    attach(map){super.attach(map);this.node=document.createElement('div');this.node.className=this.options.icon?.className||'mapbox-scout-dot';this.node.title=this.title||this.options.title||this.options.alt||'';
      const html=this.options.icon?.html;if(html instanceof Node)this.node.append(html);else if(html)this.node.innerHTML=html;
      if(!this.node.querySelector('button')){this.node.tabIndex=0;this.node.setAttribute('role','button');this.node.setAttribute('aria-label',this.node.title||'Map location')}
      this.node.addEventListener('click',e=>{e.stopPropagation();this.emit('click',{originalEvent:e});this.openPopup()});
      this.node.addEventListener('keydown',e=>{if(e.target===this.node&&['Enter',' '].includes(e.key)){e.preventDefault();this.node.click()}});
      const size=this.options.icon?.iconSize||[8,8],anchor=this.options.icon?.iconAnchor||[size[0]/2,size[1]/2];
      this.native=new MB.Marker({element:this.node,anchor:'center',offset:[size[0]/2-anchor[0],size[1]/2-anchor[1]]}).setLngLat(xy(this.point)).addTo(map.native);
      this.node.setAttribute('role',this.node.querySelector('button')?'group':'button');
      this.node.setAttribute('aria-label',this.node.title||'Ranked block marker');
    }
    setLatLng(p){this.point=ll(p);this.native?.setLngLat(xy(p));return this}
    detach(){this.native?.remove();this.native=null;this.node=null;super.detach()}
  }
  class Popup {
    constructor(options={}){this.options=options;this.open=false}
    setLatLng(p){this.point=ll(p);return this}
    getLatLng(){return this.point}
    setContent(content){this.content=content;return this}
    isOpen(){return this.open}
    openOn(map){map.currentPopup?.close();this.map=map;map.currentPopup=this;this.open=true;this.native=new MB.Popup({maxWidth:(this.options.maxWidth||360)+'px',focusAfterOpen:false}).setLngLat(xy(this.point));this.update();this.native.addTo(map.native).on('close',()=>this.close());map.emit('popupopen',{popup:this});return this}
    update(){if(!this.native)return;const node=document.createElement('div');node.style.maxHeight=(this.options.maxHeight||360)+'px';node.style.overflow='auto';if(this.content instanceof Node)node.append(this.content);else node.innerHTML=this.content||'';this.native.setDOMContent(node);return this}
    close(){if(!this.open)return;this.open=false;this.native?.remove();if(this.map?.currentPopup===this)this.map.currentPopup=null;this.map?.emit('popupclose',{popup:this})}
  }
  function geoJSON(collection,options={}){const group=new Group();for(const feature of collection.features.filter(f=>!options.filter||options.filter(f))){const layer=new Vector(feature.geometry,typeof options.style==='function'?options.style(feature):options.style||{});layer.feature=feature;group.addLayer(layer);options.onEachFeature?.(feature,layer)}return group}
  window.L={...G,map:target=>new MapView(target),marker:(p,o)=>new Marker(p,o),circleMarker:(p,s)=>{const l=new Vector({type:'Point',coordinates:xy(p)},s);l.point=ll(p);return l},polyline:(ps,s)=>new Vector({type:'LineString',coordinates:ps.map(xy)},s),layerGroup:()=>new Group(),geoJSON,divIcon:o=>o,popup:o=>new Popup(o),canvas:()=>null,tileLayer:()=>({addTo(){return this},on(){return this}})};
  window.siteMapboxEnabled=true;
})();

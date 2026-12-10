const {test}=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const source=fs.readFileSync('prototype/mapbox-map-adapter.js','utf8');
class NodeStub {
 constructor(){this.children=[];this.attributes={};this.style={};this.classList={add(){},remove(){}};this.clientWidth=390;this.clientHeight=700}
 append(n){this.children.push(n)}replaceChildren(){this.children=[]}remove(){}setAttribute(k,v){this.attributes[k]=v}
 querySelector(){return this.innerHTML?.includes('<button')?{}:null}addEventListener(){}
}
function harness({token='pk.synthetic',sdk=true,webgl=true}={}){
 const maps=[],frames=new Map();let seq=0;
 const ll=p=>Array.isArray(p)?{lat:p[0],lng:p[1]}:p;
 const g={latLng:ll,point:(x,y)=>({x,y}),latLngBounds:points=>({getSouthWest:()=>ll(points[0]),getNorthEast:()=>ll(points[1]),getCenter:()=>ll(points[0])}),map:target=>({getContainer:()=>target})};
 class NativeMap{
  constructor(o){if(!webgl)throw Error('WebGL unavailable');this.options=o;this.handlers={};this.sources=new Map();this.layers=[];maps.push(this)}
  on(n,f){(this.handlers[n]??=[]).push(f);return this}emit(n,e={}){for(const f of this.handlers[n]||[])f(e)}
  addControl(){}addSource(id,s){const source={...s,calls:0,setData(d){this.data=d;this.calls++}};this.sources.set(id,source)}getSource(id){return this.sources.get(id)}
  addLayer(l){this.layers.push(l)}getLayer(id){return this.layers.find(l=>l.id===id)}queryRenderedFeatures(){return this.hits||[]}
  jumpTo(o){this.lastJump=o}getCenter(){return {lng:-73.95,lat:40.65}}getZoom(){return 12}getBounds(){return null}
  fitBounds(b,o){this.fit={b,o}}project(){return {x:30,y:40}}unproject(){return {lng:-73.95,lat:40.65}}resize(){this.resized=true}remove(){this.removed=true}
 }
 class NativeMarker{constructor(o){this.options=o;o.element.setAttribute('role','img')}setLngLat(p){this.point=p;return this}addTo(){return this}remove(){this.removed=true}}
 const mb={Map:NativeMap,Marker:NativeMarker,NavigationControl:class {}};
 const context={window:{L:g,...(sdk?{mapboxgl:mb}:{}),siteMapboxToken:token},document:{getElementById:()=>new NodeStub(),createElement:()=>new NodeStub()},Node:NodeStub,requestAnimationFrame:f=>{frames.set(++seq,f);return seq},cancelAnimationFrame:id=>frames.delete(id)};
 vm.runInNewContext(source,context);
 return {L:context.window.L,window:context.window,maps,frames,flush(){for(const [id,f] of [...frames]){frames.delete(id);f()}},node:()=>new NodeStub()};
}
test('Mapbox uses native rendering and batches many block lines into one source and four layers',()=>{
 const h=harness(),map=h.L.map(h.node()),group=h.L.layerGroup().addTo(map);
 for(let i=0;i<1900;i++)h.L.polyline([[40.7,-73.99],[40.701,-73.98]],{color:'#225849',weight:3}).addTo(group);
 assert.equal(h.frames.size,1);assert.equal(h.maps[0].sources.size,0);
 h.maps[0].emit('load');h.flush();assert.equal(h.maps[0].sources.size,1);assert.equal(h.maps[0].layers.length,4);assert.equal(h.maps[0].sources.get('scout-data').data.features.length,1900);
 group.remove();h.flush();assert.equal(h.maps[0].sources.get('scout-data').data.features.length,0);
 assert.equal(h.maps[0].options.zoom,11);map.setView([40.7,-73.99],15);assert.equal(h.maps[0].lastJump.zoom,14);assert.equal(map.getZoom(),13);assert.equal(h.maps[0].options.style,'mapbox://styles/mapbox/light-v11');assert.equal(h.maps[0].options.accessToken,'pk.synthetic');
});
test('noninteractive boundaries cannot steal block clicks and styles/removal update source data',()=>{
 const h=harness(),map=h.L.map(h.node());h.maps[0].emit('load');let clicked=0;
 const boundary=h.L.geoJSON({features:[{type:'Feature',properties:{},geometry:{type:'Polygon',coordinates:[[[-74,40.6],[-73.9,40.6],[-74,40.7],[-74,40.6]]]}}]},{style:()=>({interactive:false,weight:2})}).addTo(map).getLayers()[0];
 const line=h.L.polyline([[40.7,-73.99],[40.701,-73.98]],{weight:3}).addTo(map).on('click',()=>clicked++);
 h.maps[0].hits=[{properties:{scoutId:boundary.id}},{properties:{scoutId:line.id}}];h.maps[0].emit('click',{point:{x:30,y:40},lngLat:{lat:40.7,lng:-73.99}});assert.equal(clicked,1);
 line.setStyle({weight:8});h.flush();assert.equal(h.maps[0].sources.get('scout-data').data.features.find(f=>f.id===line.id).properties.weight,8);
 map.remove();assert.equal(h.frames.size,0);assert(h.maps[0].removed);
});
test('marker child buttons remain accessible after Mapbox applies its default image role',()=>{
 const h=harness(),map=h.L.map(h.node()),marker=h.L.marker([40.7,-73.99],{icon:{html:'<button>Block</button>',iconSize:[40,32],iconAnchor:[20,16]}}).addTo(map);
 assert.equal(marker.node.attributes.role,'group');assert.equal(marker.node.attributes['aria-label'],'Ranked block marker');assert.deepEqual(Array.from(marker.native.point),[-73.99,40.7]);
 marker.remove();assert.equal(marker.node,null);
});
test('missing SDK/token and unsupported WebGL retain a blank local map without external fallback tiles',()=>{
 for(const opts of [{token:''},{sdk:false},{webgl:false}]){const h=harness(opts),map=h.L.map(h.node());assert.equal(h.maps.length,0);assert(map.getContainer().children.some(n=>n.textContent?.includes('ranked blocks still work')))}
});
test('disposing before Mapbox load prevents deferred sources being added',()=>{
 const h=harness(),map=h.L.map(h.node());h.L.polyline([[40.7,-73.99],[40.701,-73.98]],{}).addTo(map);map.remove();h.maps[0].emit('load');h.flush();assert.equal(h.maps[0].sources.size,0);
});

test('successful loading removes a transient startup failure notice',()=>{
 const h=harness(),map=h.L.map(h.node());h.maps[0].emit('error',{error:{status:503}});assert(map.notice);h.maps[0].emit('load');assert.equal(map.notice,null);
});

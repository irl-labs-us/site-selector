// Geometry and evidence rules shared by the map, filters and drawer. No network or owner figures.
const mapDiscoveryModel = (() => {
  const bounds = ring => ring.reduce((b,p)=>[Math.min(b[0],p[0]),Math.min(b[1],p[1]),Math.max(b[2],p[0]),Math.max(b[3],p[1])],[Infinity,Infinity,-Infinity,-Infinity]);
  function onSegment(p,a,b) {
    const cross=(p[0]-a[0])*(b[1]-a[1])-(p[1]-a[1])*(b[0]-a[0]);
    return Math.abs(cross)<1e-11 && p[0]>=Math.min(a[0],b[0])-1e-9 && p[0]<=Math.max(a[0],b[0])+1e-9 && p[1]>=Math.min(a[1],b[1])-1e-9 && p[1]<=Math.max(a[1],b[1])+1e-9;
  }
  function ringContains(ring,p) {
    let inside=false;
    for(let i=0,j=ring.length-1;i<ring.length;j=i++){
      const a=ring[j],b=ring[i];if(onSegment(p,a,b))return 2;
      if((a[1]>p[1])!==(b[1]>p[1]) && p[0]<(b[0]-a[0])*(p[1]-a[1])/(b[1]-a[1])+a[0])inside=!inside;
    }
    return inside?1:0;
  }
  function polygonContains(poly,p) {
    const outer=ringContains(poly[0],p);if(!outer)return false;if(outer===2)return true;
    for(const hole of poly.slice(1)){const hit=ringContains(hole,p);if(hit===2)return true;if(hit)return false;}
    return true;
  }
  function contains(geometry,p) {
    return (geometry.type==='Polygon'?[geometry.coordinates]:geometry.coordinates).some(poly=>polygonContains(poly,p));
  }
  function index(features){
    const prepared=features.map(f=>({...f,boxes:(f.geometry.type==='Polygon'?[f.geometry.coordinates]:f.geometry.coordinates).map(p=>bounds(p[0]))}));
    return p=>prepared.filter(f=>f.boxes.some(b=>p[0]>=b[0]&&p[0]<=b[2]&&p[1]>=b[1]&&p[1]<=b[3])&&contains(f.geometry,p)).map(f=>f.id);
  }
  const cleanPresence = values => [...new Set((Array.isArray(values)?values:[]).filter(x=>['none','unclear','listed'].includes(x)))];
  function matchesPresence(status,selected){
    return !selected.length || selected.some(x=>({none:['none','no_cafe'],unclear:['unclear'],listed:['listed','cafe','confirmed']}[x]||[]).includes(status));
  }
  function histogram(values,width=50){
    const valid=values.filter(Number.isFinite),max=Math.max(width,Math.ceil(Math.max(0,...valid)/width)*width);
    const bins=Array.from({length:max/width},()=>0);
    valid.forEach(x=>bins[Math.min(bins.length-1,Math.floor(Math.max(0,x)/width))]++);
    const sorted=[...valid].sort((a,b)=>a-b),m=sorted.length;
    return {bins,width,max,n:m,missing:values.length-m,mean:m?valid.reduce((a,b)=>a+b,0)/m:null,median:m?(sorted[Math.floor((m-1)/2)]+sorted[Math.floor(m/2)])/2:null};
  }
  function distanceToLine(pin,line){
    const scale=Math.cos(pin[1]*Math.PI/180)*111195,sy=111195;let best=Infinity;
    for(let i=1;i<line.length;i++){
      const a=[(line[i-1][0]-pin[0])*scale,(line[i-1][1]-pin[1])*sy],b=[(line[i][0]-pin[0])*scale,(line[i][1]-pin[1])*sy];
      const dx=b[0]-a[0],dy=b[1]-a[1],t=Math.max(0,Math.min(1,(-a[0]*dx-a[1]*dy)/(dx*dx+dy*dy||1)));
      best=Math.min(best,Math.hypot(a[0]+t*dx,a[1]+t*dy));
    }return best;
  }
  return {contains,index,cleanPresence,matchesPresence,histogram,distanceToLine};
})();
if(typeof module!=='undefined')module.exports=mapDiscoveryModel;

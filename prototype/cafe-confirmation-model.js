// A user observation is separate from the original catalogue and training labels.
const cafeConfirmationModel=(()=>{
 const key=c=>c.source+'|'+c.name;
 const eligible=(status,c)=>status!=='cafe'&&(status==='unclear'||['chain','review','unreviewed'].includes(c.class)||c.kind==='ambiguous'||!!c.stale);
 return {key,eligible};
})();
if(typeof module!=='undefined')module.exports=cafeConfirmationModel;

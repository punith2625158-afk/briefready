'use strict';
(function(root){
 const normalize=s=>{if(typeof s!=='string'||!s.trim())throw new Error('Expected nonempty semantic field');return s.normalize('NFC').trim().replace(/\s+/g,' ').toLowerCase()};
 const optional=s=>s==null||s===''?'':normalize(s);
 // Tuple encoding avoids delimiter and short-hash collisions. Identity is independent of source offsets.
 function compile(records,sources){
  if(!Array.isArray(records)||!sources||typeof sources!=='object')throw new TypeError('Invalid compiler input');
  const seen=new Set();
  return Object.freeze(records.map(r=>{
   if(!r||typeof r.id!=='string'||!r.id.trim()||seen.has(r.id))throw new Error('Invalid assertion identity');
   seen.add(r.id);
   const actor=normalize(r.actor),action=normalize(r.action),object=normalize(r.object),scope=optional(r.scope);
   if(!['SUPPORT','OPPOSE'].includes(r.polarity)||!['UNCONDITIONAL','CONDITIONAL','UNCERTAIN'].includes(r.modality))throw new Error('Invalid semantic modality or polarity');
   const condition=optional(r.condition);
   if(r.modality==='CONDITIONAL'&&!condition)throw new Error('Conditional assertion needs condition');
   if(r.modality==='UNCONDITIONAL'&&condition)throw new Error('Unconditional assertion cannot have condition');
   const source=typeof r.sourceId==='string'&&Object.hasOwn(sources,r.sourceId)?sources[r.sourceId]:undefined;
   if(typeof source!=='string'||!Number.isSafeInteger(r.start)||!Number.isSafeInteger(r.end)||r.start<0||r.end<=r.start||r.end>source.length||typeof r.quote!=='string'||!r.quote.trim()||source.slice(r.start,r.end)!==r.quote)throw new Error('Invalid provenance');
   const requirementId=JSON.stringify([actor,action,object,scope]);
   const revision=JSON.stringify([requirementId,r.polarity,r.modality,condition]);
   return Object.freeze({id:r.id,requirementId,revision,actor,action,object,scope,condition,polarity:r.polarity,modality:r.modality,sourceId:r.sourceId,start:r.start,end:r.end,quote:r.quote});
  }));
 }
 const api=Object.freeze({compile});
 if(typeof module!=='undefined'&&module.exports)module.exports=api;
 else root.EasaIR=api;
})(globalThis);

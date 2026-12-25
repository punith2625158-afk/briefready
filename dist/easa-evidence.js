'use strict';
(function(root){
  const VALUES=Object.freeze({SUPPORTED:'SUPPORTED',REJECTED:'REJECTED',CONTRADICTORY:'CONTRADICTORY',UNKNOWN:'UNKNOWN'});
  const validText=s=>typeof s==='string'&&s.trim().length>0;
  // Identity is supplied by the semantic compiler, not inferred from offsets.
  function evaluate(assertions, sources, withdrawn=[]){
    if(!Array.isArray(assertions)||!Array.isArray(withdrawn)||!sources||typeof sources!=='object') throw new TypeError('Invalid evidence input');
    const inactive=new Set(withdrawn), ids=new Set(), groups=new Map();
    for(const a of assertions){
      if(!a||!validText(a.id)||ids.has(a.id)||!validText(a.requirementId)||!validText(a.sourceId)||!['SUPPORT','OPPOSE'].includes(a.polarity)||!['UNCONDITIONAL','CONDITIONAL','UNCERTAIN'].includes(a.modality)) throw new Error('Invalid assertion');
      ids.add(a.id);
      const source=Object.hasOwn(sources,a.sourceId)?sources[a.sourceId]:undefined;
      if(typeof source!=='string'||!Number.isSafeInteger(a.start)||!Number.isSafeInteger(a.end)||a.start<0||a.end<=a.start||a.end>source.length||!validText(a.quote)||source.slice(a.start,a.end)!==a.quote) throw new Error('Invalid evidence span');
      if(!groups.has(a.requirementId)) groups.set(a.requirementId,{support:[],oppose:[],pending:[]});
      if(inactive.has(a.id)) continue;
      const g=groups.get(a.requirementId);
      if(a.modality!=='UNCONDITIONAL') g.pending.push(a.id);
      else g[a.polarity==='SUPPORT'?'support':'oppose'].push(a.id);
    }
    for(const id of inactive) if(!ids.has(id)) throw new Error('Unknown withdrawn assertion');
    return Object.freeze([...groups].sort(([a],[b])=>a<b?-1:a>b?1:0).map(([id,g])=>{
      const value=g.support.length?(g.oppose.length?VALUES.CONTRADICTORY:VALUES.SUPPORTED):(g.oppose.length?VALUES.REJECTED:VALUES.UNKNOWN);
      return Object.freeze({id,value,support:Object.freeze(g.support.sort()),oppose:Object.freeze(g.oppose.sort()),pending:Object.freeze(g.pending.sort())});
    }));
  }
  const api=Object.freeze({VALUES,evaluate});
  if(typeof module!=='undefined'&&module.exports) module.exports=api;
  else root.EasaEvidence=api;
})(globalThis);

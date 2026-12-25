'use strict';
(function(root){
 function analyze(beliefs,edges){
  if(!Array.isArray(beliefs)||!Array.isArray(edges)||beliefs.length>1000||edges.length>5000)throw new Error('Invalid or oversized graph');
  const nodes=new Map(),reverse=new Map(),causes=new Map();
  for(const b of beliefs){
   if(!b||typeof b.id!=='string'||!b.id||nodes.has(b.id)||!['SUPPORTED','REJECTED','CONTRADICTORY','UNKNOWN'].includes(b.value))throw new Error('Invalid belief');
   nodes.set(b.id,b.value);reverse.set(b.id,new Set());causes.set(b.id,new Set());
  }
  for(const e of edges){
   if(!e||!nodes.has(e.task)||!nodes.has(e.requires)||!['REQUIRES','PROPOSED'].includes(e.type))throw new Error('Invalid dependency');
   if(e.type==='REQUIRES')reverse.get(e.requires).add(e.task);
  }
  // For each unresolved prerequisite, propagate its identity through all reachable dependents.
  for(const [id,value] of nodes){
   if(value==='SUPPORTED')continue;
   const seen=new Set([id]),queue=[id];
   for(let i=0;i<queue.length;i++)for(const next of reverse.get(queue[i])){
    causes.get(next).add(id);
    if(!seen.has(next)){seen.add(next);queue.push(next);}
   }
  }
  return Object.freeze([...nodes].sort(([a],[b])=>a<b?-1:a>b?1:0).map(([id,value])=>Object.freeze({id,value,blockingCauses:Object.freeze([...causes.get(id)].sort()),prerequisitesSatisfied:causes.get(id).size===0})));
 }
 const api=Object.freeze({analyze});
 if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.EasaImpact=api;
})(globalThis);

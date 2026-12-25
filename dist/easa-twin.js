'use strict';
(function(root){
 const IR=typeof module!=='undefined'&&module.exports?require('./easa-ir.js'):root.EasaIR;
 const Evidence=typeof module!=='undefined'&&module.exports?require('./easa-evidence.js'):root.EasaEvidence;
 const Impact=typeof module!=='undefined'&&module.exports?require('./easa-impact.js'):root.EasaImpact;
 function replay(records,sources,edges,events=[]){
  if(!Array.isArray(events)||events.length>1000)throw new Error('Invalid decision history');
  const assertions=[...IR.compile(records,sources)], withdrawn=new Set(), eventIds=new Set(), history=[];
  for(const e of events){
   if(!e||typeof e.id!=='string'||!e.id.trim()||eventIds.has(e.id)||typeof e.reason!=='string'||!e.reason.trim()||e.confirmedByHuman!==true)throw new Error('Invalid human decision');
   eventIds.add(e.id);
   if(e.type==='ASSERT'){
    const a=IR.compile([e.assertion],sources)[0];
    if(assertions.some(x=>x.id===a.id))throw new Error('Duplicate assertion');
    assertions.push(a);
    history.push(Object.freeze({id:e.id,type:e.type,reason:e.reason,assertion:a,confirmedByHuman:true}));
   }else if(e.type==='WITHDRAW'||e.type==='RESTORE'){
    if(!assertions.some(a=>a.id===e.target)||withdrawn.has(e.target)!==(e.type==='RESTORE'))throw new Error('Invalid withdrawal or restoration');
    if(e.type==='WITHDRAW')withdrawn.add(e.target);else withdrawn.delete(e.target);
    history.push(Object.freeze({id:e.id,type:e.type,reason:e.reason,target:e.target,confirmedByHuman:true}));
   }else throw new Error('Unknown decision type');
  }
  const beliefs=Evidence.evaluate(assertions,sources,[...withdrawn]),impact=Impact.analyze(beliefs,edges);
  return Object.freeze({assertions:Object.freeze(assertions),withdrawn:Object.freeze([...withdrawn].sort()),beliefs,impact,history:Object.freeze(history)});
 }
 const api=Object.freeze({replay});
 if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.EasaTwin=api;
})(globalThis);

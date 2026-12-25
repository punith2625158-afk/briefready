'use strict';
(function(root){
 const ir=typeof module!=='undefined'&&module.exports?require('./easa-ir.js'):root.EasaIR;
 // Legacy facts are category-level observations, not fully parsed propositions.
 // Preserve every observation, but abstain from asserting polarity at actor/action level.
 function adapt(report,source){
  if(!report||!Array.isArray(report.facts)||typeof source!=='string')throw new TypeError('Invalid legacy report');
  const observations=[],records=[];
  for(const [i,f] of report.facts.entries()){
   if(!f||typeof f.id!=='string'||!f.id.trim()||typeof f.quote!=='string'||!f.quote.trim()||!Number.isSafeInteger(f.at)||f.at<0||source.slice(f.at,f.at+f.quote.length)!==f.quote)throw new Error('Invalid legacy evidence');
   if(!['Required','Excluded','Unclear'].includes(f.kind))continue;
   const id='legacy:'+i;
   observations.push(Object.freeze({id,category:f.id,field:f.field??null,legacyKind:f.kind,quote:f.quote,start:f.at,end:f.at+f.quote.length}));
   records.push({id,actor:'unspecified',action:'category observation',object:f.id,scope:f.field??undefined,polarity:f.kind==='Excluded'?'OPPOSE':'SUPPORT',modality:'UNCERTAIN',sourceId:'request',start:f.at,end:f.at+f.quote.length,quote:f.quote});
  }
  return Object.freeze({observations:Object.freeze(observations),assertions:ir.compile(records,{request:source})});
 }
 const api=Object.freeze({adapt});
 if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.EasaAdapter=api;
})(globalThis);

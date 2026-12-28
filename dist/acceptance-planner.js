'use strict';
(function(root){
 const ops={'within':'<=','at most':'<=','no more than':'<=','under':'<','less than':'<','at least':'>=','more than':'>','exactly':'='};
 const numeric=/\b(within|at most|no more than|under|less than|at least|more than|exactly)\s+(\d{1,12}(?:\.\d{1,9})?)\s*(milliseconds?|ms|seconds?|minutes?|hours?|days?|users?|records?|items?|pages?|rows?|columns?|characters?|attempts?|requests?|%)(?![\w])/gi;
 const normalize=s=>s.trim();
 const unitPattern=/^(?:milliseconds?|ms|seconds?|minutes?|hours?|days?|users?|records?|items?|pages?|rows?|columns?|characters?|attempts?|requests?|%)$/;
 const comparisonWords=/\b(?:within|at most|no more than|under|less than|at least|more than|exactly)\s+\d/i;
 const scale=1000000000n;
 // The source and criterion can each be up to 8,000 UTF-16 units. JSON
 // escaping can expand them substantially, including nested criterion IDs.
 // The enclosing editable review is separately limited to 2 MB.
 const maxRecordKey=120000;
 const countUnit=/^(users?|records?|items?|pages?|rows?|columns?|characters?|attempts?|requests?)$/;
 function decimal(s){if(typeof s!=='string'||!/^\d{1,12}(?:\.\d{1,9})?$/.test(s))return null;const [a,b='']=s.split('.');return BigInt(a)*1000000000n+BigInt(b.padEnd(9,'0'));}
 function validBound(bound){
  if(!bound||typeof bound.unit!=='string'||!unitPattern.test(bound.unit)||!['<=','<','>=','>','='].includes(bound.operator))return false;
  const value=decimal(bound.value);
  return value!==null&&(!countUnit.test(bound.unit)||value%scale===0n);
 }
 function evaluate(check,actual){
  if(!check||check.status!=='ready'||!validBound(check.bound)||typeof actual!=='string')return null;
  const a=decimal(actual.trim()),b=decimal(check.bound.value);
  if(a===null||(countUnit.test(check.bound.unit)&&a%scale!==0n))return null;
  return ({'<=':a<=b,'<':a<b,'>=':a>=b,'>':a>b,'=':a===b})[check.bound.operator];
 }
 function boundaryCases(check){
  if(check?.status!=='ready'||!validBound(check.bound))return [];
  const b=decimal(check.bound.value);if(b===null)return [];
  const step=countUnit.test(check.bound.unit)?1000000000n:1000000000n/(10n**BigInt(Math.max(2,(check.bound.value.split('.')[1]||'').length)));
  const format=n=>String(n/1000000000n)+'.'+String(n%1000000000n).padStart(9,'0').replace(/0+$/,'').padEnd(1,'0');
  return [b-step,b,b+step].filter(n=>n>=0n).map(n=>{const actual=format(n);return {actual,expected:evaluate({...check,status:'ready'},actual)};}).filter(x=>x.expected!==null);
 }
 function plan(source,assessment){
  if(typeof source!=='string'||!Array.isArray(assessment?.items))return [];
  return assessment.items.map(item=>{
   const blocked=item.checks?.some(c=>c.state==='blocked');
   const checks=[],seen=new Set();
   for(const c of item.criteria||[]){
    if(!Number.isInteger(c.at)||c.at<0||typeof c.quote!=='string'||!c.quote||source.slice(c.at,c.at+c.quote.length)!==c.quote)continue;
    const id=JSON.stringify([item.id,normalize(c.quote)]);if(seen.has(id))continue;seen.add(id);
    const matches=[...c.quote.matchAll(numeric)],m=matches.length===1?matches[0]:null;
    // A single numeric comparison must not silently stand in for extra conditions,
    // rates, compound requirements, or a measurement with unidentified scope.
    const compound=/\b(?:and|or|unless|except|if|not|never|between|when|whenever|without|only|excluding|including|during|approximately|roughly)\b/i.test(c.quote);
    const suffix=m?c.quote.slice(m.index+m[0].length).trim():'';
    const residual=!!m&&!/^[.!?]*$/.test(suffix);
    const percentage=!!m&&m[3]==='%';
    const unsupported=!m&&matches.length===0&&comparisonWords.test(c.quote);
    const bound=m&&!compound&&!residual&&!percentage&&c.state==='specified'&&c.testable?{operator:ops[m[1].toLowerCase()],value:m[2],unit:m[3].toLowerCase()}:null;
    const missing=[];
    if(compound||matches.length>1||residual)missing.push('Confirm each condition, scope and measurement separately');
    if(percentage)missing.push('Define the percentage metric, denominator and measurement period');
    if(unsupported)missing.push('Confirm a supported unit and numerical precision');
    if(bound&&/\b(?:load|respond|latency|response time)\w*\b/i.test(c.quote))missing.push('Measurement start and end','Device and network','Representative data volume','Cache conditions');
    if(bound&&countUnit.test(bound.unit)&&decimal(bound.value)%scale!==0n)missing.push('Confirm a whole-number threshold for this count');
    const status=blocked||compound||residual||percentage||unsupported||matches.length>1||c.state!=='specified'||!c.testable||missing.length?'clarify':bound?'ready':'manual';
    checks.push({id,source:{at:c.at,quote:c.quote},expected:c.quote,bound,missing,status,verification:'not-tested'});
   }
   return {deliverable:item.id,checks,coverage:checks.length?'criteria-present':'no-mapped-criteria'};
  });
 }
 function recordKey(source,test){return JSON.stringify([source,test.id,test.status,test.bound,test.missing]);}
 // Archive is deliberately non-executable: preserve the exact criterion and observation,
 // never the former numerical result or a claim that the current scope was verified.
 function archiveRecord(record){
  try{
   const key=JSON.parse(record.key);
   if(!Array.isArray(key)||key.length!==5||typeof key[0]!=='string'||key[0].length>8000||typeof key[1]!=='string')throw Error();
   const parts=JSON.parse(key[1]);
   if(!Array.isArray(parts)||parts.length!==2||typeof parts[1]!=='string'||!key[0].includes(parts[1]))throw Error();
   return restoreArchive([{deliverable:parts[0],quote:parts[1],actual:record.actual,evidence:record.evidence}])[0];
  }catch{throw Error('Invalid historical acceptance observations. The current workspace was not replaced.');}
 }
 function restoreArchive(records){
  const fail=()=>{throw new Error('Invalid historical acceptance observations. The current workspace was not replaced.');};
  if(!Array.isArray(records)||records.length>100)fail();
  const fields={deliverable:200,quote:8000,actual:120,evidence:1000};
  return records.map(r=>{
   if(!r||Object.entries(fields).some(([key,max])=>typeof r[key]!=='string'||!r[key].trim()||r[key].length>max))fail();
   return Object.fromEntries(Object.keys(fields).map(key=>[key,r[key]]));
  });
 }
 // Revalidate imported observations before replacing a user's workspace.
 function restoreRecords(source,assessment,records){
  const fail=()=>{throw new Error('Invalid acceptance observations. The current workspace was not replaced.');};
  if(!Array.isArray(records)||records.length>100)fail();
  const active=new Map(plan(source,assessment).flatMap(p=>p.checks.map(t=>[recordKey(source,t),t])));
  const seen=new Set(),restored=[];
  for(const r of records){
   if(!r||typeof r.key!=='string'||r.key.length>maxRecordKey||seen.has(r.key)||typeof r.actual!=='string'||r.actual.length>120||!r.actual.trim()||typeof r.evidence!=='string'||r.evidence.length>1000||!r.evidence.trim())fail();
   seen.add(r.key);
   const check=active.get(r.key);
   if(!check)continue; // Criteria may have changed since an older review was saved.
   if(check.status==='clarify'||(check.bound&&evaluate(check,r.actual)===null))fail();
   restored.push({key:r.key,actual:r.actual.trim(),evidence:r.evidence.trim()});
  }
  return restored;
 }
 const api=Object.freeze({plan,evaluate,boundaryCases,restoreRecords,recordKey,archiveRecord,restoreArchive});
 if(typeof module==='object'&&module.exports)module.exports=api;else root.AcceptanceTestPlanner=api;
})(globalThis);

'use strict';
(function(root){
 const ops={'within':'<=','at most':'<=','no more than':'<=','under':'<','less than':'<','at least':'>=','more than':'>','exactly':'='};
 const numeric=/\b(within|at most|no more than|under|less than|at least|more than|exactly)\s+(\d{1,12}(?:\.\d{1,9})?)\s*(milliseconds?|ms|seconds?|minutes?|hours?|days?|users?|records?|items?|pages?|rows?|requests?|%)(?![\w])/gi;
 const normalize=s=>s.trim();
 const countUnit=/^(users?|records?|items?|pages?|rows?|requests?)$/;
 function decimal(s){if(!/^\d{1,12}(?:\.\d{1,9})?$/.test(s))return null;const [a,b='']=s.split('.');return BigInt(a)*1000000000n+BigInt(b.padEnd(9,'0'));}
 function evaluate(check,actual){if(!check||check.status!=='ready'||!check.bound||typeof actual!=='string')return null;const a=decimal(actual.trim()),b=decimal(check.bound.value);if(a===null||b===null)return null;if(countUnit.test(check.bound.unit)&&a%1000000000n!==0n)return null;return ({'<=':a<=b,'<':a<b,'>=':a>=b,'>':a>b,'=':a===b})[check.bound.operator]??null;}
 function boundaryCases(check){
  if(!check?.bound||check.status==='clarify')return [];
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
    const compound=/\b(?:and|or|unless|except|if|not|never|between)\b/i.test(c.quote);
    const rate=m&&/^\s*(?:per\b|\/)/i.test(c.quote.slice(m.index+m[0].length));
    const bound=m&&!rate&&!compound&&c.state==='specified'&&c.testable?{operator:ops[m[1].toLowerCase()],value:m[2],unit:m[3].toLowerCase()}:null;
    const missing=bound&&/\b(?:load|respond|latency|response time)\w*\b/i.test(c.quote)?['Measurement start and end','Device and network','Representative data volume','Cache conditions']: [];
    if(bound&&countUnit.test(bound.unit)&&decimal(bound.value)%1000000000n!==0n)missing.push('Confirm a whole-number threshold for this count');
    const status=blocked||rate||compound||matches.length>1||c.state!=='specified'||!c.testable||missing.length?'clarify':bound?'ready':'manual';
    checks.push({id,source:{at:c.at,quote:c.quote},expected:c.quote,bound,missing,status,verification:'not-tested'});
   }
   return {deliverable:item.id,checks,coverage:checks.length?'criteria-present':'no-mapped-criteria'};
  });
 }
 // Revalidate imported observations before replacing a user's workspace.
 function restoreRecords(source,assessment,records){
  const fail=()=>{throw new Error('Invalid acceptance observations. The current workspace was not replaced.');};
  if(!Array.isArray(records)||records.length>100)fail();
  const active=new Map(plan(source,assessment).flatMap(p=>p.checks.map(t=>[JSON.stringify([source,t.id,t.status,t.bound,t.missing]),t])));
  const seen=new Set(),restored=[];
  for(const r of records){
   if(!r||typeof r.key!=='string'||r.key.length>20000||seen.has(r.key)||typeof r.actual!=='string'||r.actual.length>120||!r.actual.trim()||typeof r.evidence!=='string'||r.evidence.length>1000||!r.evidence.trim())fail();
   seen.add(r.key);
   const check=active.get(r.key);
   if(!check)continue; // Criteria may have changed since an older review was saved.
   if(check.status==='clarify'||(check.bound&&evaluate(check,r.actual)===null))fail();
   restored.push({key:r.key,actual:r.actual.trim(),evidence:r.evidence.trim()});
  }
  return restored;
 }
 const api=Object.freeze({plan,evaluate,boundaryCases,restoreRecords});
 if(typeof module==='object'&&module.exports)module.exports=api;else root.AcceptanceTestPlanner=api;
})(globalThis);

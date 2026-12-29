/* BriefReady Round 3 — deterministic readiness and acceptance assessment.
 * All evidence uses exact UTF-16 offsets into the effective request. No inferred
 * approval, outcome prediction, probability, or hidden weighting is used.
 */
(function(root,factory){
 'use strict';
 const assess=factory();
 if(typeof module!=='undefined'&&module.exports)module.exports=assess;
 else root.assessReadiness=assess;
})(typeof globalThis!=='undefined'?globalThis:this,function(){
 'use strict';
 const aliases={
  'Website':/\b(?:website|site|web pages?|pages?|home ?page|landing page)\b/i,
  'App':/\b(?:app|application|platform|system|API|plugin)\b/i,
  'Audit log':/\b(?:audit logs?|audit trails?|activity logs?)\b/i,
  'Inventory tracking':/\b(?:inventory|stock tracking|stock levels?)\b/i,
  'Barcode scanning':/\b(?:barcode|QR code)\b/i,
  'Data retention':/\b(?:data retention|retention policy|deletion policy)\b/i,
  'Data storage':/\b(?:data storage|store data|transaction history)\b/i,
  'Data migration':/\b(?:data migration|database migration|migration)\b/i,
  'Data pipeline':/\b(?:data pipeline|ETL|ingestion pipeline)\b/i,
  'Dashboard':/\bdashboards?\b/i,
  'Contact form':/\b(?:contact|feedback|enquiry|inquiry|registration|lead|signup|sign-up)\s+forms?\b|\bforms?\b/i,
  'Blog':/\bblogs?\b/i,
  'Payments':/\b(?:payments?|check[ -]?out|stripe|paypal|razorpay|upi)\b/i,
  'Login':/\b(?:login|log in|sign[- ]?in|authentication|accounts?)\b/i,
  'Booking':/\b(?:booking|appointment|reservation|scheduling)s?\b/i,
  'Store':/\b(?:e-commerce|ecommerce|online store|shop|cart|catalogue)\b/i,
  'Search':/\bsearch\b/i,
  'Filters':/\bfilters?\b/i,
  'Chat':/\b(?:chat|messaging)\b/i,
  'Export':/\b(?:exports?|downloads?)\b/i,
  'Map':/\bmaps?\b/i,
  'Gallery':/\bgaller(?:y|ies)\b/i,
  'Menu':/\bmenus?\b/i,
  'Notifications':/\bnotifications?\b/i,
  'Profile':/\bprofiles?\b/i,
  'File upload':/\b(?:file uploads?|upload files?|upload documents?|attachments?)\b/i,
  'Password reset':/\b(?:password reset|reset passwords?|password recovery)\b/i,
  'Cancellation':/\b(?:cancellation|cancel(?:led)?)s?\b/i,
  'Wishlist':/\bwish[ -]?lists?\b/i,
  'Reviews':/\b(?:reviews?|testimonials?)\b/i,
  'Documentation':/\b(?:documentation|user manual|README)\b/i,
  'Report':/\breports?\b/i,
  'Design':/\b(?:design|logo|poster|banner|mockup|prototype|brochure)\b/i,
  'Reminders':/\breminders?\b/i,
  'Outbound email':/\b(?:email delivery|send emails?|outbound email)\b/i
 };
 const nonTask=new Set(['Acceptance','Approval dependency','Timing','Launch date','Launch schedule','Pages','Page details','Budget','Technology','Layout','Revisions','Quality','Responsibility','Contact fields','Visitor goal','Review wording','Check input','Access rules','Retry policy','Retention','Capacity','Content delivery','Form destination','Task dependency','Data source','Availability','Booking approval']);
 const criterionMarker=/\bacceptance\s*:|\b(?:acceptance criteria|done when|approved when|complete when|approve (?:it |delivery )?(?:if|when)|sign off (?:if|when)|definition of done)\b/i;
 const directCriterion=/\b(?:each|every|all)\s+\w+(?:\s+\w+){0,3}\s+(?:must|shall)\s+(?:have|contain|include|pass|display|return|support|respond|be)\b/i;
 const uncertain=/\b(?:maybe|might|possibly|perhaps|optional|tentative|TBD|unknown|unspecified|not decided|pending approval|awaiting approval|proposed|consider|ideally|if feasible|if possible)\b|\?/i;
 const conditionalApproval=/\b(?:if|unless|once|when)\s+(?:(?:the\s+)?(?:client|customer|owner|manager|team)\s+)?(?:approved|approval|approves|confirmed|confirmation|confirms|accepted|accepts)|\b(?:subject to|pending|awaiting|requires?)\s+(?:\w+\s+){0,2}(?:approval|confirmation|sign[- ]?off)\b/i;
 const inspectionOnly=/\b(?:test|review|inspect|check|evaluate|assess|verify)\s+(?:exactly\s+|at least\s+|at most\s+)?\d/i;
 const vague=/\b(?:modern|simple|nice|beautiful|professional|good|great|best|fast|quick|soon|easy|user[- ]friendly|intuitive|premium|scalable|secure|high quality|look(?:s)? good|affordable|acceptable)\b/i;
 const measurable=/\b(?:exactly|at least|at most|no more than|no fewer than|within|under|less than|fewer than|more than|maximum|minimum)\s+\d|\b\d+(?:\.\d+)?\s*(?:ms|seconds?|minutes?|hours?|days?|MB|GB|KB|pages?|rows?|columns?|users?|characters?|records?|pixels?|px|items?|attempts?|requests?)\b|\b\d+(?:\.\d+)?%|\b(?:unique|distinct)\s+(?:titles?|names?|IDs?|identifiers?|addresses?|keys?|labels?)\b|\b(?:HTTP|status code|error code)\s+[1-5]\d{2}\b/i;
 const observable=/\b(?:returns?|displays?|shows?|includes?|contains?|exports?|downloads?|redirects?|rejects?|prevents?|requires?|sends?|stores?|lists?|deletes?|validates?)\s+(?:an? |the |all |no )?(?:\w+[ -]){0,4}(?:CSV|PDF|JSON|XML|XLSX|error message|confirmation message|receipt|success message|status code|unique title|title|date|timestamp|email address|file|record|row|column|user name|identifier|ID)\b/i;
 const vagueReview=/\b(?:pass(?:es)?|passes? the)\s+(?:the\s+)?(?:mobile|accessibility|visual|performance|security|manual|client)\s+(?:review|test|check|inspection)\b/i;
 const ownerMarker=/\b(?:owns?|owned by|responsible for|assigned to)\b|\bowner\s*:/i;
 const ownerUnresolved=/\b(?:TBD|TBC|to be confirmed|unassigned|unknown|someone|anyone|who|to be assigned|not|never|no one|nobody|maybe|might|optional|unclear|unconfirmed)\b|[?]|(?:isn|won|doesn|don|can)['’]t\b/i;
 // A supplier is not the person accountable for implementing the task.
 const inputMarker=/\b(?:inputs?|content|copy|images?|assets?|photos?|data)\s+owner\s*:|\b(?:owns?|responsible for)\s+(?:the\s+)?(?:(?:website|page|site|app)\s+)?(?:inputs?|copy|content|images?|assets?|photos?)\b/i;
 function deliveryOwner(id,quote){
  if(!ownerMarker.test(quote)||inputMarker.test(quote)||ownerUnresolved.test(quote)||/\b(?:if|unless|until|subject to|pending|either|or|instead|rather than|sign[- ]?off|approval|approver)\b/i.test(quote)||/owner\s*:\s*$/i.test(quote))return false;
  const label=/^(.{1,70}?)\s+owner\s*:/i.exec(quote);
  return matches(id,label?label[1]:quote);
 }
 const own=(obj,key)=>Object.prototype.hasOwnProperty.call(obj,key);
 const array=x=>Array.isArray(x)?x:[];
 const evidence=(source,e)=>e&&Number.isInteger(e.at)&&e.at>=0&&typeof e.quote==='string'&&e.quote.length>0&&source.slice(e.at,e.at+e.quote.length)===e.quote?{at:e.at,quote:e.quote}:null;
 const dedupe=items=>[...new Map(items.map(e=>[e.at+'\u0000'+e.quote,e])).values()];
 function labelPattern(id){
  if(own(aliases,id))return aliases[id];
  if(!id||id.length>100)return /$a/;
  return new RegExp('(?:^|[^\\w])'+id.replace(/[.*+?^$\{\}()|[\]\\]/g,'\\$&')+'(?:$|[^\\w])','i');
 }
 function matches(id,quote){return labelPattern(id).test(quote);}
 function candidatesFrom(report,facts){
  const ids=new Set(array(report.tasks).filter(x=>typeof x==='string'&&x.length<=100&&!nonTask.has(x)));
  for(const f of facts){
   if(typeof f.id!=='string'||f.id.length>100||nonTask.has(f.id))continue;
   if(f.kind==='Required'||f.kind==='Unclear'&&(own(aliases,f.id)||/page$/i.test(f.id)||f.held||f.conflict||f.dependency))ids.add(f.id);
  }
  return [...ids].filter(id=>facts.some(f=>f.id===id&&(f.kind==='Required'||f.kind==='Unclear'))).sort();
 }
 function clauses(source){
  const parts=[];
  // Avoid splitting decimals; only split sentence punctuation before a space or end.
  const pattern=/[^\n\r!?;]+(?:[!?;]|$)|[^\n\r!?;]+/g;
  for(const line of source.matchAll(pattern)){
   const base=line[0];
   for(const part of base.matchAll(/.+?(?:\.(?=\s|$)|$)/g)){
    const q=part[0].replace(/^\s*[-•*]?\s*/,'').trim().replace(/[.;!?]$/,'').trim();
    if(!q)continue;
    parts.push({at:line.index+part.index+part[0].indexOf(q),quote:q,question:/\?\s*$/.test(part[0])});
    if(parts.length>1000)return parts;
   }
  }
  return parts;
 }
 function criterionEvidence(source,facts,ids){
  const explicit=facts.filter(f=>f.id==='Acceptance');
  // A source clause already identified as acceptance gets precedence, including
  // uncertainty and negation. Do not reclassify it via a second scanner.
  const candidates=explicit.map(f=>({...evidence(source,f),state:f.kind==='Constraint'&&!f.conflict&&!f.held&&!uncertain.test(f.quote)?'specified':'unresolved'}));
  for(const c of clauses(source)){
   if(!(criterionMarker.test(c.quote)||directCriterion.test(c.quote)))continue;
   if(explicit.some(f=>f.at===c.at||f.at<=c.at&&f.at+f.quote.length>=c.at+c.quote.length))continue;
   candidates.push({...evidence(source,c),state:c.question||uncertain.test(c.quote)?'unresolved':'specified'});
  }
  const result=[];
  for(const x of candidates){
   if(!x.quote)continue;
   // A named acceptance label scopes the criterion to that deliverable,
   // rather than matching unrelated task names inside its pass condition.
   const label=/^(.{1,100}?)\s+acceptance(?: criteria)?\s*:/i.exec(x.quote);
   const named=label?ids.filter(id=>matches(id,label[1])):[];
   const subject=/^acceptance(?: criteria)?\s*:\s*(.{1,100}?)\s+(?:must|shall|should|is|are|has|have|contains?|includes?|displays?|shows?|returns?|loads?|responds?|sends?|exports?|stores?|rejects?)\b/i.exec(x.quote);
   const subjectIds=subject?ids.filter(id=>matches(id,subject[1])):[];
   // Prefer the named deliverable or subject over nouns in its result/data source.
   const scope=label?named:subjectIds.length?subjectIds:ids.filter(id=>matches(id,x.quote));
   // A named task in criterion is explicit. An unscoped criterion is allowed
   // only if the request has exactly one candidate AND explicit marker, not
   // if there is a visibly different known subject.
   const knownOther=Object.keys(aliases).some(id=>!ids.includes(id)&&matches(id,x.quote));
   if(!label&&!scope.length&&ids.length===1&&criterionMarker.test(x.quote)&&!knownOther)scope.push(ids[0]);
   const text=x.quote.replace(criterionMarker,'').trim();
   if(!text||/^[:.-]?\s*$/.test(text)||conditionalApproval.test(text))x.state='unresolved';
   // Each explicitly conjoined criterion component must be measurable or
   // observable. A test without a pass criterion is not itself testable.
   const fragments=text.split(/\s+and\s+(?=(?:pass|be|have|include|display|return|reject|send|respond|allow|show|store|look|feel|work|load|support)\b)/i);
   const testable=x.state==='specified'&&!uncertain.test(text)&&fragments.every(p=>
     !vagueReview.test(p)&&!inspectionOnly.test(p)&&!vague.test(p)&&(measurable.test(p)||observable.test(p)));
   result.push({at:x.at,quote:x.quote,scope,state:x.state,testable});
  }
  return [...new Map(result.map(x=>[x.at+'\u0000'+x.quote,x])).values()];
 }
 // Only scope gaps already produced by the frozen analyzer, never invented
 // generic tasks or questions, are linked to a named deliverable.
 const scopeGapMap={
  'Website':['Visitor actions','Page names'],
  'Contact form':['Form routing','Form fields'],
  'Payments':['Payment flow'],
  'Booking':['Booking flow'],
  'File upload':['Upload rules'],
  'Password reset':['Reset method'],
  'Cancellation':['Cancellation rules'],
  'Reminders':['Reminder channel'],
  'Dashboard':['Dashboard data'],
  'Login':['Access'],
  'Blog':['Publishing'],
  'Data migration':['Migration'],
  'Data pipeline':['Pipeline'],
  'Report':['Report recipient','Report data source']
 };
 // Both readiness and the observation planner use this grammar. Match longer
 // phrases first so "no less than" cannot be parsed as a strict upper bound.
 const operators=Object.freeze({'within':'<=','at most':'<=','no more than':'<=','no greater than':'<=','under':'<','less than':'<','fewer than':'<','at least':'>=','no less than':'>=','no fewer than':'>=','more than':'>','greater than':'>','over':'>','exactly':'='});
 const comparison='\\b('+Object.keys(operators).join('|').replaceAll(' ','\\s+')+')\\s+';
 const comparisonWords=new RegExp(comparison+'[+−-]?(?:\\d|\\.\\d)','i');
 const measurement=new RegExp(comparison+'(\\d{1,3}(?:,\\d{3}){1,3}|\\d{1,12}(?:\\.\\d{1,9})?)\\s*(milliseconds?|ms|seconds?|minutes?|hours?|days?|users?|records?|items?|pages?|rows?|columns?|characters?|attempts?|requests?|MiB|GiB|KiB|MB|GB|KB|pixels?|px|%)(?![\\w])','gi');
 const countUnit=/^(users?|records?|items?|pages?|rows?|columns?|characters?|attempts?|requests?)$/;
 const multiplier={ms:1n,millisecond:1n,second:1000n,minute:60000n,hour:3600000n,day:86400000n};
 const scale=1000000000n;
 function decimal(s){
  if(typeof s!=='string'||!/^\d{1,12}(?:\.\d{1,9})?$/.test(s))return null;
  const [a,b='']=s.split('.');
  return BigInt(a)*scale+BigInt(b.padEnd(9,'0'));
 }
 function measurements(text){
  return [...text.matchAll(measurement)].map(m=>({
   index:m.index,limit:m[0],operator:operators[m[1].toLowerCase().replace(/\s+/g,' ')],
   value:m[2].replaceAll(',',''),unit:m[3].toLowerCase(),originalUnit:m[3]
  }));
 }
 assessReadiness.measurementRules=Object.freeze({measurements,comparisonWords,countUnit,scale,decimal});
 function conflictingCriteria(rows){
  const bounds=new Map(),polarity=new Map(),collisions=new Map();
  for(const c of rows){
   // A narrowly scoped Boolean criterion can also contradict its own negation.
   // Match exact named subject, verb and object; never merge conditions or synonyms.
   const b=/^(.{1,100}?)\s+acceptance(?: criteria)?\s*:\s*(?:(must not|shall not|do not|never|must|shall)\s+)?(display|show|send|return|include|contain|export|download|redirect|reject|prevent|store|list|delete|validate)\s+(.{1,120})$/i.exec(c.quote);
   if(b&&c.testable&&!/\b(?:if|unless|when|while|until|after|before|except|only|either|or|and|but|depending|not|never|without)\b/i.test(b[4])){
    const norm=s=>s.toLowerCase().trim().replace(/\s+/g,' ');
    const key=[norm(b[1]),norm(b[3]),norm(b[4])].join('\0');
    const negative=/^(?:must not|shall not|do not|never)$/i.test(b[2]||'');
    const limit=[b[2],b[3],b[4]].filter(Boolean).join(' ');
    const previous=polarity.get(key)||[];
    for(const p of previous)if(p.negative!==negative){
     collisions.set(p.c,{at:p.c.at,quote:p.c.quote,limit:p.limit,type:'polarity'});
     collisions.set(c,{at:c.at,quote:c.quote,limit,type:'polarity'});
    }
    previous.push({negative,c,limit});polarity.set(key,previous);
   }
   // Only compare the same metric, subject and context. Fixed durations
   // share milliseconds. Never equate a rate or a calendar deadline to a duration.
   if(/\b(?:if|unless|either|or|except|depending|not|never|per|approximately|roughly)\b|\//i.test(c.quote))continue;
   const matches=measurements(c.quote);
   if(matches.length!==1)continue;
   const m=matches[0],unit=m.unit==='ms'?'ms':m.unit.replace(/s$/,'');
   const metric=unit==='px'?'pixel':unit;
   // Case matters. A lowercase b can mean bits. IEC and SI byte units
   // have different multipliers and compare only after conversion to bytes.
   const bytes={KB:1000n,MB:1000000n,GB:1000000000n,KiB:1024n,MiB:1048576n,GiB:1073741824n}[m.originalUnit];
   if(!bytes&&/^[kmg]i?b$/.test(unit))continue;
   const duration=multiplier[unit];
   const key=(c.quote.slice(0,m.index)+'# '+(duration?'duration':bytes?'bytes':metric)+c.quote.slice(m.index+m.limit.length)).toLowerCase().replace(/\s+/g,' ').trim();
   const n=decimal(m.value)*(duration||bytes||1n),op=m.operator;
   let strictLo=op==='>',strictHi=op==='<';
   let lo=op.startsWith('>')||op==='='?n:null,hi=op.startsWith('<')||op==='='?n:null;
   // A count has no admissible value strictly between consecutive integers.
   if(countUnit.test(unit)){
    if(lo!==null)lo=(lo+(strictLo?scale:scale-1n))/scale;
    if(hi!==null)hi=strictHi&&hi===0n?-1n:(hi-(strictHi?1n:0n))/scale;
    strictLo=strictHi=false;
   }
   const exceeds=(lower,upper,strict)=>lower!==null&&upper!==null&&(lower>upper||lower===upper&&strict);
   const previous=bounds.get(key)||[];
   for(const p of previous)if(exceeds(lo,p.hi,strictLo||p.strictHi)||exceeds(p.lo,hi,p.strictLo||strictHi)){
    // Preserve a real disagreeing pair first, even when earlier limits agree.
    collisions.set(p.c,{at:p.c.at,quote:p.c.quote,limit:p.limit});
    collisions.set(c,{at:c.at,quote:c.quote,limit:m.limit});
   }
   previous.push({lo,hi,strictLo,strictHi,c,limit:m.limit});bounds.set(key,previous);
  }
  return [...collisions.values()];
 }
 function assessReadiness(source,analysis,options={}){
  source=typeof source==='string'?source:'';
  analysis=analysis&&typeof analysis==='object'?analysis:{};
  let invalidEvidence=0;const facts=[];
  for(const f of array(analysis.facts).slice(0,6000)){
   const e=evidence(source,f);
   if(e)facts.push({...f,...e});
   else invalidEvidence++;
  }
  const candidates=analysis.limited?[]:candidatesFrom(analysis,facts);
  const reviewLimited=!!analysis.limited||candidates.length>120||array(analysis.facts).length>6000;
  const ids=reviewLimited?[]:candidates;
  const gaps=[...new Set(array(analysis.gaps).filter(x=>typeof x==='string'))];
  const allCriteria=criterionEvidence(source,facts,ids);
  const dependencies=options.dependencies||analysis.scopeIntelligence||{};
  const graph=analysis.graph||{};
  const explicitBlocked=new Set([...array(graph.blockedTasks),...array(dependencies.blockedTasks)]);
  const safeBlockers=array(dependencies.blockers).map(b=>({
   tasks:array(b.tasks),reason:typeof b.reason==='string'?b.reason:'Explicit prerequisite unresolved.',
   evidence:array(b.evidence).map(e=>evidence(source,e)).filter(Boolean)
  }));
  const owners=clauses(source).filter(c=>ownerMarker.test(c.quote)&&!c.question&&!ownerUnresolved.test(c.quote));
  const makeCheck=(id,state,reason,ev=[])=>({id,state,reason,evidence:dedupe(ev.filter(Boolean))});
  const items=[];
  for(const id of ids){
   const scoped=facts.filter(f=>f.id===id);
   const open=scoped.filter(f=>f.kind==='Unclear'||f.conflict||f.held);
   const accepted=scoped.filter(f=>f.kind==='Required'&&!f.conflict&&!f.held);
   const scopedCriteria=allCriteria.filter(c=>c.scope.includes(id));
   const specified=scopedCriteria.filter(c=>c.state==='specified');
   const unresolved=scopedCriteria.filter(c=>c.state==='unresolved');
   const criterionConflicts=conflictingCriteria(specified);
   const linkedGaps=gaps.filter(g=>own(scopeGapMap,id)&&scopeGapMap[id].includes(g));
   const ownerEvidence=dedupe([
    ...facts.filter(f=>f.kind==='Owner'&&!f.conflict&&!f.held&&f.role!=='input'&&deliveryOwner(id,f.quote)).map(f=>evidence(source,f)),
    ...owners.filter(c=>deliveryOwner(id,c.quote)).map(c=>evidence(source,c))
   ].filter(Boolean));
   // Conflicting explicit owner labels require a decision, not a guessed owner.
   // Restrict to matching deliverable labels and simple named assignments.
   const ownerGroups=new Map(),pendingGroups=new Map();
   // Use the same exact subject for a labelled owner and a direct delivery
   // assignment. Do not conflate different artifacts in a broad category.
   const subjectKey=s=>s.trim().toLowerCase().replace(/\s+/g,' ').replace(/^the /,'').replace(/^(?:web site|site)$/,'website');
   const nameKey=s=>s.trim().toLowerCase().replace(/\s+/g,' ');
   for(const e of ownerEvidence){
    const label=/^(.{1,70}?)\s+owner\s*:\s*([A-Za-z][A-Za-z0-9 ._-]{0,59})$/i.exec(e.quote.trim());
    const direct=/^([A-Za-z][A-Za-z0-9 ._-]{0,59}?)\s+(?:is\s+responsible\s+for|owns?)\s+(.{1,80}?)\s+delivery$/i.exec(e.quote.trim());
    const subject=subjectKey(label?.[1]||direct?.[2]||'');
    const name=nameKey(label?.[2]||direct?.[1]||'');
    if(!subject||!name||!matches(id,subject))continue;
    const group=ownerGroups.get(subject)||new Map();
    if(!group.has(name))group.set(name,[]);
    group.get(name).push(e);
    ownerGroups.set(subject,group);
   }
   // An explicitly uncertain owner for this deliverable must not disappear
   // just because another clause names an owner. Input providers are separate.
   for(const f of facts){
    if(f.id!=='Responsibility'||f.kind!=='Unclear'||f.role!=='delivery'||f.forTask!==id)continue;
    const label=/^(.{1,70}?)\s+owner\s*:/i.exec(f.quote.trim());
    if(!label||!matches(id,label[1]))continue;
    const subject=subjectKey(label[1]),group=pendingGroups.get(subject)||[];
    group.push(evidence(source,f));pendingGroups.set(subject,group);
   }
   const assignments=[],pendingAssignments=[];
   for(const [subject,group] of ownerGroups){
    const pending=pendingGroups.get(subject)||[];
    if(group.size>1||pending.length){
     const lists=[...group.values()];
     assignments.push(...lists.map(entries=>entries[0]),...pending,...lists.flatMap(entries=>entries.slice(1)));
     pendingAssignments.push(...pending);
    }
   }
   const ownerConflict=assignments.length>0,ownerPending=pendingGroups.size>0;
   const blockers=safeBlockers.filter(b=>b.tasks.includes(id));
   const inherited=array(analysis.inference).filter(t=>t.task===id).flatMap(t=>array(t.evidence)).map(e=>evidence(source,e)).filter(Boolean);
   const oldGates=array(analysis.dependencies).filter(d=>d.task===id).map(d=>evidence(source,{at:d.at,quote:d.prerequisite})).filter(Boolean);
   const blocked=explicitBlocked.has(id)||blockers.length>0||scoped.some(f=>f.dependency===true)||oldGates.length>0;
   const sealed=accepted.length>0&&open.length===0&&linkedGaps.length===0;
   const checks=[
    makeCheck('scope',sealed?'pass':open.length?'blocked':'open',sealed?'Explicit deliverable detected without a conflicting or held finding.':open.length?'Scope remains unresolved or held for clarification.':linkedGaps.length?'Unresolved scope decisions: '+linkedGaps.join(', ')+'.':'Confirm this deliverable before committing work.',scoped.map(f=>evidence(source,f))),
    makeCheck('criteria',criterionConflicts.length?'blocked':specified.length>0&&unresolved.length===0?'pass':'open',criterionConflicts.length?(criterionConflicts.some(e=>e.type==='polarity')?'Contradictory acceptance conditions must be reconciled.':'Contradictory numerical acceptance bounds must be reconciled.'):specified.length>0&&unresolved.length===0?'Explicit acceptance wording supplied for this deliverable.':unresolved.length?'Acceptance wording is incomplete or conditional.':'No explicit acceptance criterion mapped to this deliverable.',scopedCriteria.map(c=>evidence(source,c))),
    makeCheck('testability',!criterionConflicts.length&&specified.length>0&&unresolved.length===0&&specified.every(c=>c.testable)?'pass':'open',!criterionConflicts.length&&specified.length>0&&unresolved.length===0&&specified.every(c=>c.testable)?'Every detected criterion has an observable or measurable pass condition.':'Specify measurable pass conditions; this is not proof that tests passed.',scopedCriteria.map(c=>evidence(source,c))),
    makeCheck('owner',ownerConflict||ownerPending?'open':ownerEvidence.length?'pass':'open',ownerPending?'Explicit delivery-owner wording remains unresolved.':ownerConflict?'Different explicit owner assignments need clarification.':ownerEvidence.length?'Explicit accountability wording links an owner to this deliverable.':'Name who owns this deliverable; content ownership alone does not prove accountability.',[...ownerEvidence,...[...pendingGroups.values()].flat()]),
    makeCheck('dependencies',blocked?'blocked':'pass',blocked?(blockers.map(b=>b.reason).filter(Boolean).join(' · ')||'An explicit dependency or prerequisite is unresolved.'):'No unresolved prerequisite detected in the supplied request; unknown dependencies are not ruled out.',[...blockers.flatMap(b=>b.evidence),...inherited,...oldGates])
   ];
   if(criterionConflicts.length)checks.find(c=>c.id==='criteria').conflictEvidence=criterionConflicts;
   if(ownerConflict)Object.assign(checks.find(c=>c.id==='owner'),{conflictEvidence:dedupe(assignments),pendingOwnerEvidence:dedupe(pendingAssignments)});
   const n=checks.filter(c=>c.state==='pass').length;
   items.push({id,label:id,status:checks.some(c=>c.state==='blocked')?'blocked':n===checks.length?'ready-to-review':'needs-clarification',checks,criteria:scopedCriteria,evidence:dedupe(scoped.map(f=>evidence(source,f)).filter(Boolean))});
  }
  const checks=items.flatMap(i=>i.checks);
  const passed=checks.filter(c=>c.state==='pass').length,blocked=checks.filter(c=>c.state==='blocked').length;
  const total=checks.length;
  return {items,unmappedCriteria:allCriteria.filter(c=>!c.scope.length),summary:{passed,total,open:total-passed-blocked,blocked,percent:total?Math.floor(100*passed/total):null,invalidEvidence,outstandingGaps:gaps.length,outstandingQuestions:array(analysis.questions).length,reviewLimited,deliverables:items.length,readyToReview:items.filter(i=>i.status==='ready-to-review').length},rubric:{name:'Acceptance readiness coverage',denominator:'Five equal checks per detected non-excluded deliverable, including unresolved scope. No checks are created from generic questions. Known deliverable-specific missing decisions can keep scope open.',interpretation:'A deterministic coverage summary for the supplied request, not an estimate of correctness, client sign-off, completion, or probability of success.',checks:['Explicit scope','Mapped acceptance wording','Testable pass conditions','Named accountability','No detected unresolved prerequisite']}};
 }
 return assessReadiness;
});


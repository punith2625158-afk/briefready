'use strict'
;(function(root){
// Evidence-governed requirement lifecycle. Pure and deterministic: no timestamps,
// randomness or hidden mutation, so the same evidence always yields the same audit state.
const STATES=Object.freeze({PROPOSED:'PROPOSED',CONFIRMED:'CONFIRMED',BLOCKED:'BLOCKED',READY:'READY',EXCLUDED:'EXCLUDED'})
const TRANSITIONS=Object.freeze({
 PROPOSED:new Set(['CONFIRMED','EXCLUDED']),
 CONFIRMED:new Set(['BLOCKED','READY','EXCLUDED']),
 BLOCKED:new Set(['PROPOSED','EXCLUDED']),
 READY:new Set(['BLOCKED','EXCLUDED']),
 EXCLUDED:new Set(['PROPOSED'])
})
const clean=s=>String(s??'').trim().replace(/\s+/g,' ')
const hash=s=>{let h=2166136261;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)}return (h>>>0).toString(36)}
const evidenceKey=e=>JSON.stringify([e.sourceStart,e.quote])
function requirementId(label,evidence){
 const seed=clean(label).toLowerCase()+'|'+[...evidence].map(evidenceKey).sort().join('|')
 return 'req_'+hash(seed)
}
function evidenceFromFact(f,source){
 if(!f||!Number.isInteger(f.at)||f.at<0||!f.quote||source.slice(f.at,f.at+f.quote.length)!==f.quote)
  throw new Error('Evidence must be an exact source span')
 return Object.freeze({quote:f.quote,sourceStart:f.at,sourceEnd:f.at+f.quote.length})
}
function project(review,source){
 const byLabel=new Map()
 for(const f of review.facts||[]){
  if(!['Required','Unclear','Excluded'].includes(f.kind))continue
  const label=f.id+(f.field?' · '+f.field:'')
  if(!byLabel.has(label))byLabel.set(label,[])
  byLabel.get(label).push(f)
 }
 const deps=new Map()
 for(const d of review.dependencies||[]){if(!deps.has(d.task))deps.set(d.task,[]);deps.get(d.task).push(d)}
 return [...byLabel].map(([label,facts])=>{
  const evidence=facts.map(f=>evidenceFromFact(f,source))
  const excluded=facts.every(f=>f.kind==='Excluded')
  const contradiction=facts.some(f=>f.kind==='Required')&&facts.some(f=>f.kind==='Excluded')
  const approval=(review.questions||[]).some(q=>(q.id===label||q.id===facts[0].id)&&q.reason?.startsWith('This feature cannot be committed'))
  const confirmed=facts.some(f=>f.kind==='Required')
  const blocked=approval||contradiction||facts.some(f=>f.kind==='Unclear'&&(f.dependency||f.conflict||f.held||confirmed))||deps.has(facts[0].id)
  const state=excluded?STATES.EXCLUDED:blocked?STATES.BLOCKED:confirmed?STATES.CONFIRMED:STATES.PROPOSED
  const blockers=(deps.get(facts[0].id)||[]).map(dep=>Object.freeze({type:'DEPENDENCY',evidence:evidenceFromFact({at:dep.at,quote:dep.prerequisite},source)}))
  for(const f of facts.filter(f=>f.kind==='Unclear'&&(f.dependency||f.conflict||f.held||confirmed||approval)))blockers.push(Object.freeze({type:f.held?'HOLD':f.conflict?'CONTRADICTION':approval?'APPROVAL':'CLARIFICATION',evidence:evidenceFromFact(f,source)}))
  if(contradiction)blockers.push(Object.freeze({type:'CONTRADICTION',evidence:Object.freeze(evidence.slice())}))
  return Object.freeze({id:requirementId(label,evidence),label,state,evidence:Object.freeze(evidence),blockers:Object.freeze(blockers),history:Object.freeze([])})
 })
}
function transition(req,to,{evidence,reason,confirmedByHuman=false,resolvedBlockers=false,source}={}){
 if(!req||!TRANSITIONS[req.state]?.has(to))throw new Error('Illegal requirement transition: '+req?.state+' -> '+to)
 if(!Array.isArray(evidence)||!evidence.length)throw new Error('A transition requires evidence')
 if(!clean(reason))throw new Error('A transition requires a reason')
 if(to===STATES.READY&&(req.blockers||[]).length)throw new Error('READY requires resolution of all blockers')
 if(to===STATES.READY&&confirmedByHuman!==true)throw new Error('READY requires explicit human confirmation')
 const seen=new Set((req.evidence||[]).map(evidenceKey)),added=[]
 for(const e of evidence){if(!e||typeof e.quote!=='string'||!e.quote.trim()||!Number.isSafeInteger(e.sourceStart)||!Number.isSafeInteger(e.sourceEnd)||e.sourceStart<0||e.sourceEnd-e.sourceStart!==e.quote.length)throw new Error('Invalid transition evidence');if(source!==undefined&&(typeof source!=='string'||source.slice(e.sourceStart,e.sourceEnd)!==e.quote))throw new Error('Transition evidence does not match source');if(!seen.has(evidenceKey(e))){seen.add(evidenceKey(e));added.push(Object.freeze({...e}))}}
 if(typeof resolvedBlockers!=='boolean')throw new Error('Blocker resolution flag must be boolean')
 if(resolvedBlockers&&(req.state!==STATES.BLOCKED||to!==STATES.PROPOSED||confirmedByHuman!==true||!added.length))throw new Error('Blocker resolution requires human confirmation and new evidence')
 const event=Object.freeze({from:req.state,to,evidence:Object.freeze(added),reason:clean(reason),confirmedByHuman:confirmedByHuman===true,resolvedBlockers:resolvedBlockers===true,previousBlockers:Object.freeze(resolvedBlockers?[...(req.blockers||[])]:[])})
 return Object.freeze({...req,state:to,evidence:Object.freeze([...(req.evidence||[]),...added]),blockers:to===STATES.READY||resolvedBlockers?Object.freeze([]):req.blockers,history:Object.freeze([...(req.history||[]),event])})
}
// Pure comparison of two projected requirement snapshots and explicit graphs.
function compareSnapshots(before,after,oldReport,newReport){
 const a=new Map(before.map(r=>[r.label,r.state])),b=new Map(after.map(r=>[r.label,r.state]))
 // Facts can be scoped to a deliverable without sharing its lifecycle label
 // (for example Pages · Website or Acceptance · Dashboard). Retain the
 // explicit association instead of inferring tasks from words in a quote.
 const values=report=>{
  const map=new Map()
  for(const f of report.facts||[]){
   const parts=[...new Set([f.id,f.field,f.scope,f.forTask].filter(x=>typeof x==='string'&&x))]
   const label=parts.join(' · ')
   if(!map.has(label))map.set(label,{values:[],targets:new Set()})
   const row=map.get(label)
   row.values.push(f.kind+': '+clean(f.quote)+(f.quantity?' ['+f.quantity.operator+' '+f.quantity.value+']':''))
   for(const target of [f.id,f.scope,f.forTask])if(typeof target==='string'&&target)row.targets.add(target)
  }
  for(const row of map.values())row.values.sort()
  return map
 }
 const av=values(oldReport),bv=values(newReport),changes=[],affected=new Map()
 for(const label of new Set([...a.keys(),...b.keys(),...av.keys(),...bv.keys()])){
  const old=av.get(label),next=bv.get(label)
  const beforeValues=old?.values||[],afterValues=next?.values||[]
  const valueChanged=JSON.stringify(beforeValues)!==JSON.stringify(afterValues)
  if(a.get(label)===b.get(label)&&!valueChanged)continue
  // A constraint or responsibility with source evidence is present, even
  // though it is not a requirement-state machine node or approved work.
  changes.push({label,before:a.get(label)||(beforeValues.length?'EVIDENCE PRESENT':'NOT DETECTED'),after:b.get(label)||(afterValues.length?'EVIDENCE PRESENT':'NOT DETECTED'),valueChanged,beforeValues,afterValues})
  const prerequisites=new Set([label,...(old?.targets||[]),...(next?.targets||[])])
  for(const graph of [oldReport.graph,newReport.graph]){
   for(const entry of graph?.impact||[]){
    if(!prerequisites.has(entry.prerequisite))continue
    for(const item of entry.affected)if(!affected.has(item.task))affected.set(item.task,{task:item.task,path:[...item.path]})
   }
  }
 }
 const key=e=>e.task+' requires '+e.requires
 const oldEdges=new Set((oldReport.graph?.edges||[]).map(key)),newEdges=new Set((newReport.graph?.edges||[]).map(key))
 const oldQuestions=new Set(oldReport.questions.map(q=>q.q))
 return {changes,affected:[...affected.values()],added:[...newEdges].filter(e=>!oldEdges.has(e)),removed:[...oldEdges].filter(e=>!newEdges.has(e)),newQuestions:newReport.questions.filter(q=>!oldQuestions.has(q.q)).map(q=>q.q)}
}
const api=Object.freeze({STATES,project,transition,requirementId,compareSnapshots})
if(typeof module!=='undefined'&&module.exports)module.exports=api
else root.RequirementLifecycle=api
})(globalThis)

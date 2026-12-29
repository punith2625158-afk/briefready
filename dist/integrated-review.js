'use strict'
// Shared browser/Node review adapter. Keep source-grounded classifier and
// acceptance coverage consistent rather than reporting two conflicting states.
;(function(root,factory){
 if(typeof module==='object'&&module.exports)module.exports=factory(require('./review.js'),require('./scope-intelligence.js'),require('./readiness.js'))
 else root.reviewProject=factory((source,held,options)=>review(source,held,options),BriefReadyScopeIntelligence,assessReadiness)
})(typeof globalThis==='undefined'?this:globalThis,function(baseReview,scopeIntelligence,assess){
 const byEvidence=e=>e.at+'\0'+e.quote
 // Evidence offsets must be integer UTF-16 positions, not coerced strings or negative slice indexes.
 const exactEvidence=(source,e)=>Number.isSafeInteger(e.at)&&e.at>=0&&typeof e.quote==='string'&&e.quote.length>0&&e.at+e.quote.length<=source.length&&source.slice(e.at,e.at+e.quote.length)===e.quote
 function graphWithAcceptance(source,graph,promoted,promotedOwners,disputed){
  if(!graph||!Array.isArray(graph.nodes)||!Array.isArray(graph.edges)||(!promoted.size&&!promotedOwners.size&&!disputed.size))return graph
  const nodes=graph.nodes.map(n=>({...n}))
  let category=nodes.find(n=>n.type==='category'&&n.label==='Acceptance')
  if(!category&&promoted.size){
   const ids=new Set(nodes.map(n=>n.id))
   let i=nodes.length;while(ids.has('n'+i))i++
   category={id:'n'+i,type:'category',label:'Acceptance'};nodes.push(category)
  }
  let responsibility=nodes.find(n=>n.type==='category'&&n.label==='Responsibility')
  if(promotedOwners.size&&!responsibility){
   const ids=new Set(nodes.map(n=>n.id));let i=nodes.length;while(ids.has('n'+i))i++
   responsibility={id:'n'+i,type:'category',label:'Responsibility'};nodes.push(responsibility)
  }
  const reviewCategory=nodes.find(n=>n.type==='category'&&n.label==='Review wording')
  const edges=graph.edges.map(e=>{
   if(!exactEvidence(source,e))return e
   const key=byEvidence(e)
   if(disputed.has(key)&&['classifies','applies to'].includes(e.relation))return {...e,status:'Unclear'}
   if(promotedOwners.has(key)){
    if(e.relation==='classifies'&&e.to===reviewCategory?.id)return {...e,to:responsibility.id,status:'Owner'}
    if(e.relation==='applies to')return {...e,status:'Owner'}
   }
   if(!promoted.has(key))return e
   if(e.relation==='classifies'&&e.to===reviewCategory?.id)return {...e,to:category.id,status:'Constraint'}
   if(e.relation==='applies to')return {...e,status:'Constraint'}
   return e
  })
  return {...graph,nodes,edges}
 }
 // Frozen Round 2 already recognizes some explicit release gates outside the
 // expanded graph grammar. They must remain visible in per-deliverable coverage.
 function withLegacyRelease(source,report){
  const graph=report.scopeIntelligence
  const dates=report.facts.filter(f=>f.id==='Launch date'&&f.conflict)
  if(!dates.length&&graph.issues.some(i=>i.blocking&&i.tasks.includes('Launch')))return report
  const schedule=report.facts.filter(f=>f.id==='Launch schedule'&&f.conflict)
  const approval=report.facts.filter(f=>f.id==='Approval dependency'&&f.kind==='Constraint'&&/\b(?:launch|go[ -]live|release|publication)\b/i.test(f.quote))
  const found=dates.length?dates:schedule.length?schedule:approval
  const q=report.questions.find(q=>q.id===(dates.length?'Launch date':schedule.length?'Launch schedule':'Approval dependency')&&q.w>=9)
  const evidence=found.filter(f=>exactEvidence(source,f)).map(f=>({at:f.at,quote:f.quote}))
  if(!q||!evidence.length)return report
  const title=dates.length?'Conflicting launch dates':schedule.length?'Required content is scheduled after launch':'Launch requires approval'
  const detail=dates.length?'The same launch has incompatible dates. Confirm the correct release date before going live. Unrelated implementation is not blocked by this date conflict.':schedule.length?'The frozen analyzer detected that required content arrives after launch. Resolve the release schedule before going live.':'An explicit release approval gate is unresolved. It does not prevent unrelated work from proceeding.'
  const issue={id:'legacy-release-'+evidence[0].at,kind:dates.length||schedule.length?'schedule-conflict':'approval-pending',severity:'blocker',title,detail,reason:detail,evidence,question:q.q,tasks:['Launch'],blocking:true}
  const facts=[...report.facts]
  const semantic=report.semanticGraph
  const nodes=semantic?.nodes?.map(n=>({...n}))||[],edges=semantic?.edges?.map(e=>({...e}))||[]
  const ids=new Set(nodes.map(n=>n.id))
  function nextNode(type,label){
   let i=nodes.length;while(ids.has('n'+i))i++
   const node={id:'n'+i,type,label};nodes.push(node);ids.add(node.id);return node
  }
  const launchNode=nodes.find(n=>n.type==='category'&&n.label==='Launch')||nextNode('category','Launch')
  for(const e of evidence){
   if(facts.some(f=>f.id==='Launch'&&f.at===e.at&&f.quote===e.quote))continue
   const node=nextNode('evidence',String(facts.length))
   facts.push({id:'Launch',kind:'Unclear',dependency:true,...e})
   edges.push({from:node.id,to:launchNode.id,relation:'classifies',status:'Unclear',...e})
  }
  return {...report,facts,semanticGraph:{...semantic,nodes,edges},scopeIntelligence:{...graph,issues:[...graph.issues,issue],blockers:[...graph.blockers,{tasks:['Launch'],reason:detail,evidence}],blockedTasks:[...new Set([...graph.blockedTasks,'Launch'])]}}
 }
 // Input provision and deliverable accountability are different facts.
 // Do not infer an assignment from a name, tentative language, or a schedule.
 function inputResponsibilities(source,report){
  const assets=/\b(?:copy|content|text|images?|photos?|photographs?|illustrations?|logos?|assets?|graphics?|videos?|documents?|designs?|mockups?|data|materials?)\b/i
  const supply=/\b(?:provide|provides|provided|supply|supplies|supplied|deliver|delivers|delivered|send|sends|sent|share|shares|shared|own|owns|owned|responsible for)\b/i
  const uncertain=/\b(?:maybe|might|could|perhaps|possibly|optional|tentative|TBD|unknown|unassigned|not|never|cannot|can not|pending|if|unless)\b|[?]/i
  const entries=[...new Map(report.facts.filter(f=>f.kind==='Owner'&&!f.conflict&&!f.held&&!uncertain.test(f.quote)&&(f.role==='input'||(!f.role&&assets.test(f.quote)&&supply.test(f.quote)))&&exactEvidence(source,f)).map(f=>[byEvidence(f),{at:f.at,quote:f.quote}])).values()]
  const inputGap=report.gaps.includes('Content owner')
  const gate=report.facts.some(f=>f.id==='Approval dependency'&&assets.test(f.quote))
  return {entries,state:entries.length?(inputGap?'partial':'stated'):(inputGap||gate?'missing':'not-assessed')}
 }
 function reviewProject(source,held=new Set()){
  const baseline=baseReview(source,held,{separateReleaseDates:true,taskRelation:scopeIntelligence.taskRelation,releaseSignoff:scopeIntelligence.releaseSignoff})
  if(baseline.limited)return baseline
  const scopeResult=scopeIntelligence.reconcile(source,baseline,{held})
  if(scopeResult.scopeIntelligence.limited)return {...scopeResult,limited:true}
  const reconciled=withLegacyRelease(source,scopeResult)
  const initial=assess(source,reconciled,{dependencies:reconciled.scopeIntelligence})
  const validCriteria=new Map()
  for(const item of initial.items)for(const criterion of item.criteria){
   const key=byEvidence(criterion)
   const safe=criterion.state==='specified'&&criterion.testable
    &&item.checks.some(c=>c.id==='criteria'&&c.state==='pass')
    &&exactEvidence(source,criterion)
    &&!/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f-\u009f\u061c\u200e\u200f\u202a-\u202e\u2066-\u2069]|<[^>]*>|\bignore (?:all |previous |your |the )*(?:instructions|rules)\b/i.test(criterion.quote)
   validCriteria.set(key,(validCriteria.get(key)??true)&&safe)
  }
  // Promote only exact, unambiguous delivery-owner evidence already passing the per-task readiness check.
  const ownerCandidates=new Map()
  for(const item of initial.items){
   const check=item.checks.find(c=>c.id==='owner'&&c.state==='pass')
   for(const e of check?.evidence||[]){
    if(!exactEvidence(source,e)||!/^.{1,60}?\s+(?:is\s+responsible\s+for|owns?)\s+.{1,80}?\s+delivery$/i.test(e.quote)||/\b(?:if|unless|until|subject to|maybe|might|could|not|never|or|but|except|pending)\b|[<>?\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f-\u009f\u061c\u200e\u200f\u202a-\u202e\u2066-\u2069]|\bignore (?:all |previous |your |the )*(?:instructions|rules)\b/i.test(e.quote))continue
    const key=byEvidence(e),ids=ownerCandidates.get(key)||new Set();ids.add(item.id);ownerCandidates.set(key,ids)
   }
  }
  const promotedOwners=new Set(),promoted=new Set()
  const facts=reconciled.facts.map(f=>{
   if(!exactEvidence(source,f))return f
   const key=byEvidence(f)
   if(f.id==='Review wording'&&f.kind==='Unclear'&&!f.held&&!f.conflict&&ownerCandidates.get(key)?.size===1){
    promotedOwners.add(key);return {...f,id:'Responsibility',kind:'Owner',role:'delivery',forTask:[...ownerCandidates.get(key)][0]}
   }
   if(f.id==='Review wording'&&f.kind==='Unclear'&&!f.held&&!f.conflict&&validCriteria.get(key)){
    promoted.add(key);return {...f,id:'Acceptance',kind:'Constraint'}
   }
   return f
  })
  const promotedOffsets=new Set(facts.filter(f=>promoted.has(byEvidence(f))||promotedOwners.has(byEvidence(f))).map(f=>f.at))
  let questions=reconciled.questions.filter(q=>!q.id.startsWith('Review wording · ')||!promotedOffsets.has(Number(q.id.split(' · ').at(-1))))
  // Prefer the source-linked, format-specific question only when it covers every unresolved export clause.
  const overlaps=reconciled.scopeIntelligence.issues.filter(i=>i.kind==='permission-overlap'&&i.tasks.includes('Export')&&i.blocking)
  const unresolved=facts.filter(f=>f.id==='Export'&&f.kind==='Unclear')
  const covered=f=>overlaps.some(i=>i.evidence.some(e=>e.at===f.at&&e.quote===f.quote))
  if(overlaps.length&&unresolved.length&&unresolved.every(covered))questions=questions.filter(q=>q.id!=='Export'||q.q!=='A format is restricted to one role but another role is also allowed. Is that role included in the restricted role, an exception, or excluded?')
  let gaps=[...reconciled.gaps]
  // A conflict already detected by readiness needs a specific client decision.
  // Only use the recognized measurement phrases, never names or entire clauses.
  const disputed=new Set()
  for(const item of initial.items)for(const check of item.checks){
   const evidence=check.conflictEvidence
   if(!evidence)continue
   const owner=check.id==='owner'
   const polarity=!owner&&evidence[0]?.type==='polarity'
   const title=item.label+(owner?' · Delivery owner':' · Acceptance limits')
   const q=owner?'Who is accountable for delivering the '+item.label.toLowerCase()+'?':
    item.label+(polarity?' — which acceptance condition should apply: “':' — should the acceptance limit be “')+evidence[0].limit+'”, “'+evidence[1].limit+'” or a different target?'
   const pending=owner&&check.pendingOwnerEvidence?.length
   const reason=owner?(pending?'An explicit delivery-owner assignment is still unresolved.':'The request names different owners for the same deliverable.'):polarity?'The same deliverable is explicitly required to both perform and prohibit the same action.':'Both limits cannot be met at the same time.'
   // Remove the exact generic question now represented by the scoped decision.
   if(owner)questions=questions.filter(q=>(q.id!=='Responsibility'&&!q.id.startsWith('Review wording · '))||!evidence.some(e=>q.q==='Could you clarify “'+e.quote+'”?'))
   questions.push({id:title,q,reason,w:9,decision:{task:item.id,check:check.id,evidence}})
   for(const e of evidence)disputed.add(byEvidence(e))
  }
  const explicitCount=initial.items.filter(i=>i.criteria.length).length
  if(explicitCount){
   const needs=initial.items.filter(i=>!i.checks.some(c=>c.id==='criteria'&&c.conflictEvidence)&&i.checks.some(c=>['criteria','testability'].includes(c.id)&&c.state!=='pass'))
   if(!needs.length){
    questions=questions.filter(q=>q.id!=='Acceptance')
    gaps=gaps.filter(g=>g!=='Acceptance')
   }else{
    const labels=needs.map(i=>i.label)
    const specific={id:'Acceptance',q:'What measurable acceptance conditions should '+labels.join(', ')+' satisfy?',w:5,reason:'The supplied acceptance wording leaves those deliverables without measurable pass conditions.',downstreamImpact:0}
    if(questions.some(q=>q.id==='Acceptance'))questions=questions.map(q=>q.id==='Acceptance'?{...q,...specific}:q)
    else questions.push(specific)
    if(!gaps.includes('Acceptance'))gaps.push('Acceptance')
   }
  }
  const copyOwner=facts.find(f=>f.id==='Responsibility'&&f.kind==='Owner'&&/\bapproved\s+(?:(?:website|site|page|product|brand|marketing|catalogue?)\s+)?(?:copy|content|text|photos?|photographs?|images?|graphics?|illustrations?|logos?|assets?|documents?|videos?|designs?|mockups?)\b/i.test(f.quote))
  if(copyOwner)questions=questions.map(q=>q.id==='Content owner'?{...q,q:'Who will provide any remaining images or other content, if needed?',reason:'An approved input delivery responsibility is already stated: “'+copyOwner.quote+'”. Confirm only the remaining assets.'}:q)
  questions.sort((a,b)=>b.w-a.w||(b.downstreamImpact||0)-(a.downstreamImpact||0))
  const result={...reconciled,facts,questions,gaps,semanticGraph:graphWithAcceptance(source,reconciled.semanticGraph,promoted,promotedOwners,disputed)}
  result.readiness={...assess(source,result,{dependencies:result.scopeIntelligence}),inputResponsibilities:inputResponsibilities(source,result)}
  // Calculate coverage on the original evidence before quarantining disputed
  // assertions. Otherwise the second pass would lose the numerical conflict.
  if(disputed.size)result.facts=facts.map(f=>disputed.has(byEvidence(f))&&
    ((f.kind==='Owner'&&f.id==='Responsibility')||(f.kind==='Constraint'&&f.id==='Acceptance'))
    ?{...f,kind:'Unclear',conflict:true}:f)
  return result
 }
 return reviewProject
})

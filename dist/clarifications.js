'use strict'
const Clarifications=(()=>{
 const common=typeof module!=='undefined'&&module.exports
 const delivery=common?require('./delivery.js'):Delivery
 const twin=common?require('./easa-twin.js'):globalThis.EasaTwin
 const inspect=common?require('./review.js'):(...args)=>review(...args)
 const details=new Set(['Deadline','Acceptance','Guest verification','Payment flow','Dashboard data','Content owner','Access','Report data source','Page names','Visitor actions','Report recipient'])
 function mode(r,q){
  if(q.id.startsWith('Prerequisite · ')&&r.facts.some(f=>f.external&&!f.decided&&'Prerequisite · '+f.id===q.id))return 'prerequisite'
  const group=r.facts.filter(f=>f.id===q.id)
  if(group.length===2&&group.every(f=>f.alternative&&f.conflict)&&
     !r.dependencies.some(d=>d.task===q.id)&&!r.facts.some(f=>f.id==='Approval dependency'))return 'permission'
  if((q.w<9||q.id==='Guest verification')&&r.gaps.includes(q.id)&&details.has(q.id)&&!group.length)return 'detail'
  const f=group.find(x=>x.kind==='Unclear')
  if(f&&!f.conflict&&!f.held&&!f.dependency&&!f.field&&
   /^(?:maybe|possibly|optionally) (?:add |include )?(?:a |an )?(chat|blog|login|payments|export|search|gallery|map|reviews|filters)$/i.exec(f.quote)?.[1].toLowerCase()===q.id.toLowerCase()&&
   group.length===1)return 'scope'
  return 'note'
 }
 function actions(kind){
  if(kind==='permission')return ['Deny','Allow']
  if(kind==='scope')return ['Include','Defer']
  if(kind==='prerequisite')return ['Available','Include','Defer']
  return kind==='detail'?['Confirm']:['Note']
 }
 function decision(r,q,action,text){
  const kind=mode(r,q)
  if(!r.questions.includes(q)||!actions(kind).includes(action))throw Error('Choose a current question.')
  const answer=text.trim()
  if(!/[\p{L}\d]/u.test(answer)||answer.length>300||/[\p{Cc}\u2028\u2029]/u.test(answer))throw Error('Enter a single line of up to 300 characters.')
  if(action==='Confirm'&&/^(?:tbd|unknown|maybe|unsure|n\/?a|not sure|later|pending)\W*$/i.test(answer))throw Error('Leave this open until the client confirms an answer.')
  const f=kind==='permission'?r.facts.find(x=>x.id===q.id&&x.alternative&&x.permission.mode===action.toLowerCase()):
   kind==='prerequisite'?r.facts.find(x=>x.external&&'Prerequisite · '+x.id===q.id):kind==='scope'?r.facts.find(x=>x.id===q.id&&x.kind==='Unclear'):null
  return Object.freeze({id:f?.id||q.id,question:q.q,action,answer,at:f?.at,quote:f?.quote,
   basis:action==='Confirm'?delivery.basis(r,q.id):''})
 }
 function project(source,held,log){
  const sources={request:source},events=[],votes=new Map(),entries=new Map()
  for(const [i,d] of log.entries()){
   if(!['Include','Defer','Available','Allow','Deny'].includes(d.action))continue
   const id='decision-'+i
   entries.set(id,d)
   sources[id]=d.action+' '+d.id+' — '+d.answer
   if(source.slice(d.at,d.at+d.quote.length)!==d.quote)throw Error('Source changed')
   events.push({id,type:'ASSERT',reason:d.answer,confirmedByHuman:true,assertion:{
    id,actor:'team',action:['Allow','Deny'].includes(d.action)?'permit':d.action==='Available'?'available':'deliver',object:d.id,modality:'UNCONDITIONAL',
    polarity:['Deny','Defer'].includes(d.action)?'OPPOSE':'SUPPORT',sourceId:id,start:0,end:sources[id].length,quote:sources[id]}})
  }
  const state=twin.replay([],sources,[],events)
  for(const a of state.assertions){
   const d=entries.get(a.id)
   const belief=state.beliefs.find(b=>b.id===a.requirementId)
   if(belief.value==='CONTRADICTORY')throw Error('Conflicting decisions')
   votes.set(d.id,{...d,include:belief.value==='SUPPORTED'})
  }
  const r=inspect(source,held,votes)
  if(r.limited)return r
  // The lower-level parser retains requested scope for comparison.
  // A pending prerequisite must not appear as confirmed work in the UI.
  const waiting=new Set(r.graph.waiting)
  r.tasks=r.tasks.filter(id=>!waiting.has(id))
  for(const f of r.facts)if(waiting.has(f.id)&&f.kind==='Required'){
   f.kind='Unclear'
   f.dependency=true
  }
  // Prioritize a resolvable root cause over its blocked consequences.
  for(const q of r.questions){
   const kind=mode(r,q)
   if(q.downstreamImpact&&['scope','prerequisite','permission'].includes(kind)){
    q.w=Math.max(q.w,10)
    q.reason='This choice can change the scope of dependent tasks. '+q.reason
   }
  }
  r.questions.sort((a,b)=>b.w-a.w||b.downstreamImpact-a.downstreamImpact)
  const resolved=new Map()
  for(const d of log){
   const q=r.questions.find(x=>x.id===d.id&&x.q===d.question)
   if(q&&d.action==='Confirm'&&mode(r,q)==='detail'&&d.basis===delivery.basis(r,d.id))resolved.set(d.id,d)
  }
  r.questions=r.questions.filter(q=>!resolved.has(q.id))
  r.gaps=r.gaps.filter(id=>!resolved.has(id))
  r.answers=log.map(d=>({...d,inactive:d.action==='Confirm'&&resolved.get(d.id)!==d}))
  r.delivery=delivery.derive(r)
  const reasons=[]
  if(r.graph.waiting.length)reasons.push('Verify prerequisites before starting — '+r.graph.waiting.join(', '))
  if(!r.tasks.length)reasons.push('No confirmed deliverables')
  if(r.gaps.includes('Acceptance'))reasons.push('Acceptance criteria missing')
  if(r.graph?.cycleNodes.length)reasons.push('Dependency cycle involving '+r.graph.cycleNodes.join(', '))
  if(r.graph?.blockedTasks.length)reasons.push('Waiting on prerequisites — '+r.graph.blockedTasks.join(', '))
  const unclear=[...new Set(r.facts.filter(f=>f.kind==='Unclear').map(f=>f.id))]
  if(unclear.length)reasons.push('Unresolved scope or wording — '+unclear.join(', '))
  const critical=r.questions.filter(q=>q.w>=9)
  if(critical.length)reasons.push('Critical decisions — '+critical.map(q=>q.id).join(', '))
  r.readiness={status:reasons.length?'Review blocked':r.questions.length?'Clarification needed':'Ready for client review',reasons}
  return r
 }
 function simulate(r,text){
  if(!text.trim()||text.length>8000)throw Error('Enter a change of 1–8,000 characters.')
  const phrases=text.trim().replace(/[.]$/,'').split(/(?:[.;\n]+|\s+and\s+(?=(?:allow|add|enable|include|disable|remove|exclude|drop)\b))\s*/i)
  // Require the complete operand to match a known feature. A complex change
  // must use the full replacement workflow, never a partial interpretation.
  if(phrases.length>60)throw Error('Compare up to 60 individual changes at once.')
  const requested=new Map()
  for(const phrase of phrases){
   const m=/^(add|enable|include|allow|disable|exclude|drop|remove)\s+(?:the\s+)?(.+)$/i.exec(phrase.trim())
   if(!m)throw Error('Start each instruction with Add or Remove, or use full replacement.')
   const operand=inspect(m[2])
   if(operand.limited||operand.facts.length!==1||operand.facts[0].kind!=='Required'||operand.facts[0].quote!==m[2])
    throw Error('Use one recognized feature per instruction, such as “Remove login. Add guest checkout.”')
   const id=operand.facts[0].id
   const kind=/^(?:disable|exclude|drop|remove)$/i.test(m[1])?'Excluded':'Required'
   if(requested.has(id)&&requested.get(id)!==kind)throw Error('Choose one action per feature.')
   requested.set(id,kind)
  }
  const change=inspect(text)
  if(change.limited)throw Error('Change exceeds analysis limits.')
  for(const [id,kind] of requested)if(!change.facts.some(f=>f.id===id&&f.kind===kind))throw Error('The change is ambiguous. Compare a full replacement instead.')
  return delivery.preview(r,change)
 }
 return {project,decision,mode,actions,simulate}
})()
if(typeof module!=='undefined')module.exports=Clarifications

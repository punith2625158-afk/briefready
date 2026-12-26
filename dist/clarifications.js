'use strict'
const Clarifications=(()=>{
 const common=typeof module!=='undefined'&&module.exports
 const twin=common?require('./easa-twin.js'):globalThis.EasaTwin
 const inspect=common?require('./review.js'):(...args)=>review(...args)
 const details=new Set(['Deadline','Acceptance','Dashboard data','Content owner','Access','Report data source','Page names','Visitor actions','Report recipient'])
 function mode(r,q){
  const group=r.facts.filter(f=>f.id===q.id)
  if(q.w<9&&r.gaps.includes(q.id)&&details.has(q.id)&&!group.length)return 'detail'
  const f=group.find(x=>x.kind==='Unclear')
  if(q.w<9&&f&&!f.conflict&&!f.held&&!f.dependency&&!f.field&&
   /^(?:maybe|possibly|optionally) (?:add |include )?(?:a |an )?(chat|blog|login|payments|export|search|gallery|map|reviews|filters)$/i.exec(f.quote)?.[1].toLowerCase()===q.id.toLowerCase()&&
   group.every(x=>x===f||x.kind==='Required'&&r.graph.edges.some(e=>e.requires===f.id&&r.facts.some(c=>c.id==='Task dependency'&&c.at<=x.at&&x.at<c.at+c.quote.length))))return 'scope'
  return 'note'
 }
 function decision(r,q,action,text){
  const kind=mode(r,q)
  if(!r.questions.includes(q)||!(kind==='scope'?['Include','Defer']:kind==='detail'?['Confirm']:['Note']).includes(action))throw Error('Choose a current question.')
  const answer=text.trim()
  if(!/[\p{L}\d]/u.test(answer)||answer.length>300||/[\p{Cc}\u2028\u2029]/u.test(answer))throw Error('Enter a single line of up to 300 characters.')
  if(action==='Confirm'&&/^(?:tbd|unknown|maybe|unsure|n\/?a|not sure|later|pending)\W*$/i.test(answer))throw Error('Leave this open until the client confirms an answer.')
  const f=kind==='scope'?r.facts.find(x=>x.id===q.id&&x.kind==='Unclear'):null
  return Object.freeze({id:q.id,question:q.q,action,answer,at:f?.at,quote:f?.quote})
 }
 function project(source,held,log){
  const sources={request:source},events=[],votes=new Map(),entries=new Map()
  for(const [i,d] of log.entries()){
   if(!['Include','Defer'].includes(d.action))continue
   const id='decision-'+i
   entries.set(id,d)
   sources[id]=d.action+' '+d.id+' — '+d.answer
   if(source.slice(d.at,d.at+d.quote.length)!==d.quote)throw Error('Source changed')
   events.push({id,type:'ASSERT',reason:d.answer,confirmedByHuman:true,assertion:{
    id,actor:'team',action:'deliver',object:d.id,modality:'UNCONDITIONAL',
    polarity:d.action==='Include'?'SUPPORT':'OPPOSE',sourceId:id,start:0,end:sources[id].length,quote:sources[id]}})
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
  const resolved=new Set()
  for(const d of log){
   const q=r.questions.find(x=>x.id===d.id&&x.q===d.question)
   if(q&&d.action==='Confirm'&&mode(r,q)==='detail')resolved.add(d.id)
  }
  r.questions=r.questions.filter(q=>!resolved.has(q.id))
  r.gaps=r.gaps.filter(id=>!resolved.has(id))
  r.answers=log.map(d=>({...d,inactive:d.action==='Confirm'&&!resolved.has(d.id)}))
  const reasons=[]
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
 return {project,decision,mode}
})()
if(typeof module!=='undefined')module.exports=Clarifications

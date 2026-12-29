'use strict'
// Local client-request ledger. Only the original and reviewer-accepted replies
// contribute to the effective request. All offsets are UTF-16 offsets.
;(function(root){
 const review=typeof module!=='undefined'?require('./integrated-review.js'):(...args)=>root.reviewProject(...args)
 const draftOutput=typeof module!=='undefined'?require('./drafts.js'):Drafts
 const validPreviews=new WeakMap()
 const MAX_EVENTS=24, MAX_SOURCE=8000, MAX_REVIEW_BYTES=2000000
 const quantity=/\b(\d+|one|two|three|four|five|six|seven|eight|nine|ten|single)[ -]pages?\b/gi
 const canon=s=>s.trim().replace(/\s+/g,' ').toLowerCase()
 const projectIds=new Set(['Website','App','Dashboard','Design','Store','Report','Documentation'])
 const clone=o=>JSON.parse(JSON.stringify(o))
 const requireText=(text,limit=MAX_SOURCE)=>{
  if(typeof text!=='string'||text.length>limit||!/[\p{L}\d]/u.test(text))throw Error('Enter a non-empty request or reply within the character limit.')
  return text
 }
 function create(original){
  requireText(original)
  return {schema:1,original,version:0,events:[]}
 }
 function activeMessages(session){
  return [{id:'original',text:session.original},...session.events.filter(e=>e.status==='accepted').map(e=>({id:e.id,text:e.text}))]
 }
 function effective(session){
  const messages=activeMessages(session),spans=[],parts=[]
  let at=0
  for(const m of messages){
   const removed=session.events.filter(e=>e.status==='accepted').flatMap(e=>e.replace||[]).filter(r=>r.messageId===m.id)
   // Keep line and source positions. Masked text is never displayed as an exact quote.
   const chars=m.text.split('')
   for(const r of removed)for(let i=r.start;i<r.end;i++)if(!/[\r\n]/.test(chars[i]))chars[i]=' '
   const text=chars.join('')
   if(parts.length){parts.push('\n');at++}
   spans.push({id:m.id,text:m.text,working:text,start:at,end:at+text.length,removed})
   parts.push(text);at+=text.length
  }
  const text=parts.join('')
  if(text.length>MAX_SOURCE)throw Error('The combined original and accepted replies exceed 8,000 characters. Export and start a new review.')
  return {text,spans}
 }
 function locate(eff,at,quote){
  const end=at+quote.length
  const m=eff.spans.find(s=>at>=s.start&&end<=s.end)
  if(!m||eff.text.slice(at,end)!==quote)return null
  const start=at-m.start,stop=end-m.start
  const exact=m.text.slice(start,stop)
  return {messageId:m.id,start,end:stop,quote:exact,partlySuperseded:exact!==quote}
 }
 function clauses(eff){
  const result=[]
  for(const m of eff.spans){
   // A replacement selection uses a complete source clause. Keep other clauses
   // untouched and never manufacture source text.
   for(const match of m.working.matchAll(/[^\r\n]+?(?:[.!?;](?=\s|$)|(?=[\r\n]|$))/g)){
    const text=match[0].trim()
    if(!text)continue
    let start=match.index+match[0].indexOf(text)
    if(!/[\p{L}\d]/u.test(text))continue
    result.push({messageId:m.id,start,end:start+text.length,quote:m.text.slice(start,start+text.length)})
   }
  }
  return result
 }
 function pageTargets(eff,report,reply){
  const matches=[...reply.matchAll(quantity)]
  if(matches.length!==1||/\b(?:maybe|could|might|up to|at least|at most|minimum|maximum|more than|less than|fewer than|about|approx(?:imately)?|around|roughly|from|between|or|if|unless|not|never|no|exclude|don't|don’t)\b|[?]/i.test(reply)||Number(matches[0][1])===0)throw Error('Give one explicit replacement page count, or select the exact clause to replace.')
  const targets=[['Website',/\b(?:website|web site|site|landing page)\b/i],['Design',/\b(?:brochure|poster|leaflet|flyer)\b/i],['App',/\b(?:app|application)\b/i],['Store',/\b(?:store|catalogue|catalog)\b/i]]
  const mentioned=targets.filter(([,re])=>re.test(reply))
  if(mentioned.length>1)throw Error('Name just one deliverable or replace a source clause.')
  const replyType=mentioned[0]?.[0]
  const types=new Set(report.facts.filter(f=>projectIds.has(f.id)&&f.kind!=='Excluded').map(f=>f.id))
  if(types.size>1&&!replyType)throw Error('Several deliverables are present. Name the deliverable in the reply or select a source clause.')
  const currentClauses=clauses(eff)
  const ranges=[],seenProjectClauses=new Set()
  for(const f of report.facts.filter(f=>f.id==='Pages'&&f.kind!=='Excluded'&&(!f.quantity||f.quantity.operator==='exact'))){
   const m=eff.spans.find(s=>f.at>=s.start&&f.at+f.quote.length<=s.end)
   if(!m)continue
   const q=[...f.quote.matchAll(quantity)]
   if(q.length!==1)continue
   const hit=q[0];let start=f.at-m.start+hit.index,end=start+hit[0].length
   if(replyType&&f.scope!==replyType)continue
   const whole=currentClauses.find(c=>c.messageId===m.id&&c.start<=start&&c.end>=end)
   if(whole&&/^(?:make (?:it|the site|the website)|use|change (?:it|the count) to|(?:it|the (?:site|website|app|brochure)) (?:must|should) (?:be|have))\s+(?:exactly\s+)?(?:\d+|one|two|three|four|five|six|seven|eight|nine|ten|single)[ -]pages?[.!?]?$/i.test(whole.quote.trim())){start=whole.start;end=whole.end}
   if(whole&&/^(?:build|create|make|design) (?:a |an |the )?(?:\d+|one|two|three|four|five|six|seven|eight|nine|ten|single)[ -]pages?\s+(?:website|site|app|application|brochure)[.!?]?$/i.test(whole.quote.trim())){
    const normalized=canon(whole.quote.replace(quantity,''))
    if(seenProjectClauses.has(normalized)){start=whole.start;end=whole.end}
    seenProjectClauses.add(normalized)
   }
   if(!ranges.some(r=>r.messageId===m.id&&r.start===start&&r.end===end))ranges.push({messageId:m.id,start,end,quote:m.text.slice(start,end)})
  }
  if(!ranges.length)throw Error('No unambiguous page count was found. Choose a complete source clause instead.')
  return ranges
 }
 function audit(session,held=new Set()){
  const eff=effective(session),base=review(eff.text,held)
  if(base.limited)throw Error('The combined request is too dense. Shorten the next reply or export and start a new review.')
  const context=(q,r)=>JSON.stringify([q.id,q.q,r.facts.filter(f=>f.id===q.id||f.id===q.id.split(' · ')[0]).map(f=>[f.kind,canon(f.quote)]),r.graph?.edges?.filter(e=>e.task===q.id||e.requires===q.id)||[]])
  const activeAnswers=session.events.filter(e=>e.status==='accepted'&&e.question)
  const answered=[],stale=[],superseded=[]
  for(const e of activeAnswers){
   const id=e.question.id,span=eff.spans.find(m=>m.id===e.id)
   const q=base.questions.find(q=>q.id===id)
   const replacement=session.events.find(x=>x.status==='accepted'&&x.replace.some(r=>r.messageId===e.id&&(
    !/[\p{L}\d]/u.test(span.working)||id==='Pages'&&r.quote.match(quantity)
   )))
   // Review history is immutable. The current brief can only cite surviving
   // text, and a previously unresolved response never becomes proof by itself.
   const later=activeAnswers.find(x=>x.createdVersion>e.createdVersion&&x.question.id===id&&!x.question.unresolved)
   if(replacement||e.question.unresolved&&later){
    superseded.push({id,messageId:e.id,by:(replacement||later).id})
    continue
   }
   const text=span.removed.length?span.working.trim().replace(/[ \t]{2,}/g,' '):e.text
   if(!q&&!base.gaps.includes(id)){
    if(e.question.decision){
     const {task,check}=e.question.decision
     const item=base.readiness.items.find(i=>i.id===task)
     const result=item?.checks.find(c=>c.id===check)
     const backed=result?.state==='pass'&&result.evidence.some(ev=>locate(eff,ev.at,ev.quote)?.messageId===e.id)
     if(!backed||e.question.unresolved||check==='criteria'&&!item.checks.some(c=>c.id==='testability'&&c.state==='pass')){
      stale.push({id,text,messageId:e.id,reason:'The reply does not supply a clear replacement for this decision.'})
      continue
     }
    }
    if(!e.question.unresolved)answered.push({id,text,messageId:e.id,recognized:true})
    continue
   }
   const same=q&&e.question.signature===context(q,base)&&q.w<9&&!base.facts.some(f=>f.id===id&&(f.conflict||f.dependency))
   stale.push({id,text,messageId:e.id,reason:same?'The reply does not settle this decision. Record the specific agreed requirement.':'The decision is still unresolved or its evidence has changed.'})
  }
  const recordedIds=new Set(answered.filter(a=>a.recognized).map(a=>a.id))
  const open=base.questions.filter(q=>!recordedIds.has(q.id))
  const facts=base.facts.map(f=>({...f,evidence:locate(eff,f.at,f.quote)}))
  if(facts.some(f=>!f.evidence))throw Error('Unable to map a finding to a source message.')
  const mapEvidence=e=>({...e,evidence:locate(eff,e.at,e.quote)})
  const ranked=rankQuestions(open.map(q=>q.decision?
   {...q,decision:{...q.decision,evidence:q.decision.evidence.map(mapEvidence)}}:q),base)
  const acceptance=base.readiness
  const acceptanceReadiness=acceptance&&{
   ...acceptance,items:acceptance.items.map(item=>({...item,evidence:item.evidence.map(mapEvidence),criteria:item.criteria.map(mapEvidence),checks:item.checks.map(check=>({...check,evidence:check.evidence.map(mapEvidence)}))})),
   unmappedCriteria:acceptance.unmappedCriteria.map(mapEvidence),
   inputResponsibilities:acceptance.inputResponsibilities&&{...acceptance.inputResponsibilities,entries:acceptance.inputResponsibilities.entries.map(mapEvidence)}
  }
  const scopeIntelligence={...base.scopeIntelligence,issues:(base.scopeIntelligence?.issues||[]).map(issue=>({...issue,evidence:issue.evidence.map(mapEvidence)}))}
  return {eff,base,report:{...base,facts,scopeIntelligence,conflicts:(base.conflicts||[]).map(c=>({...c,evidence:c.evidence.map(mapEvidence)})),questions:ranked.eligible,blockedQuestions:ranked.blocked,answers:answered,staleAnswers:stale,supersededAnswers:superseded,gaps:base.gaps.filter(g=>!recordedIds.has(g)),readiness:readiness(base,eff,acceptanceReadiness),acceptanceReadiness},context}
 }
 function rankQuestions(questions,report){
  // Operational model: each open question represents a decision; ancestral
  // decisions may affect other open decisions down an explicit dependency graph.
  // Effort is a transparent heuristic, not a measured human response time.
  const ids=new Set(questions.map(q=>q.id)),blockedTasks=new Set(report.graph?.blockedTasks||[])
  const edges=report.graph?.edges||[]
  const unresolved=new Set(questions.filter(q=>q.w>=9||report.facts.some(f=>f.id===q.id&&f.kind==='Unclear')).map(q=>q.id))
  const blocked=[],pool=[]
  for(const q of questions){
   // A held task is an effect of a conflict. Its generic clarification is
   // not a separate decision while the specific cause remains open.
   const causes={'Page counts':'Pages','Launch dates':'Launch date','Launch schedule':'Launch schedule'}
   const waiting=(report.conflicts||[]).filter(c=>c.affected.includes(q.id)).map(c=>causes[c.type]).filter(id=>ids.has(id)&&id!==q.id)
   if(waiting.length&&q.w<9&&report.facts.some(f=>f.id===q.id&&f.conflictReason)){
    blocked.push({...q,blockedBy:[...new Set(waiting)]});continue
   }
   const prerequisites=edges.filter(e=>e.task===q.id&&blockedTasks.has(q.id)&&unresolved.has(e.requires)).map(e=>e.requires)
   if(prerequisites.length&&!/\b(?:before|prerequisite|approval|circular|depend)\b/i.test(q.q+' '+q.reason)){blocked.push({...q,blockedBy:[...new Set(prerequisites)]});continue}
   const paths=report.graph?.impact?.find(x=>x.prerequisite===q.id)?.affected||[]
   const covers=[...new Set([q.id,...paths.map(x=>x.task).filter(x=>ids.has(x))])]
   const effort=/\b(which version|yes or no|is .* intentional|which channel|what valid future|what target|what date)\b/i.test(q.q)?1:/\b(and|how|criteria|conditions|data sources|roles|each)\b/i.test(q.q)?2:1
   pool.push({...q,covers,effort})
  }
  const uncovered=new Set(pool.flatMap(q=>q.covers))
  const eligible=[]
  while(pool.length){
   const value=q=>q.covers.filter(x=>uncovered.has(x)).length/q.effort
   const safety=q=>{
    if(q.w>=10)return 5
    if(q.id==='Approval dependency')return 4
    if(q.decision)return q.decision.check==='criteria'?2:1
    return q.w>=9?3:0
   }
   // Resolve critical safety decisions first; optimize coverage/effort among
   // questions with the same safety class. Always explain the estimated score.
   pool.sort((a,b)=>safety(b)-safety(a)||value(b)-value(a)||(b.w||0)-(a.w||0)||(b.downstreamImpact||0)-(a.downstreamImpact||0)||a.id.localeCompare(b.id))
   const q=pool.shift()
   const marginal=q.covers.filter(x=>uncovered.has(x))
   eligible.push({...q,marginal,priorityScore:marginal.length/q.effort})
   marginal.forEach(x=>uncovered.delete(x))
  }
  return {eligible,blocked}
 }
 function readiness(report,eff,acceptanceReadiness){
  const rows=[],taskIds=new Set([...report.tasks,...(report.graph?.blockedTasks||[]),...report.facts.filter(f=>f.kind==='Unclear'&&(f.dependency||f.held)).map(f=>f.id),...(report.conflicts||[]).flatMap(c=>c.affected)])
  for(const id of taskIds){
   const scope=report.facts.filter(f=>f.id===id&&['Required','Unclear'].includes(f.kind))
   if(!scope.length||(!report.tasks.includes(id)&&!scope.some(f=>f.dependency||f.held||f.conflict)))continue
   const owners=report.facts.filter(f=>{
    if(f.kind!=='Owner'||f.held||f.conflict||f.role==='delivery')return false
    if(f.forTask)return f.role==='input'&&f.forTask===id
    if(!acceptanceReadiness?.inputResponsibilities?.entries.some(x=>x.at===f.at&&x.quote===f.quote))return false
    const named=[...taskIds].filter(t=>new RegExp('\\b'+t.toLowerCase().replace(/[.*+?^${()|[\]\\]/g,'\\$&')+'\\b','i').test(f.quote))
    return named.length?named.length===1&&named[0]===id:id==='Website'&&/\b(?:copy|content|images?|photos?|logo|text)\b/i.test(f.quote)
   })
   const criteria=(acceptanceReadiness?.items.find(item=>item.id===id)?.criteria||[]).map(c=>c.evidence).filter(Boolean)
   const evidence=f=>locate(eff,f.at,f.quote)
   const unique=items=>[...new Map(items.map(e=>[e.messageId+':'+e.start,e])).values()]
   rows.push({id,state:report.tasks.includes(id)?'in scope':'on hold',owners:unique(owners.map(evidence).filter(Boolean)),criteria:unique(criteria)})
  }
  return rows
 }
 function signature(report){
  const groups=new Map()
  for(const f of report.facts){const key=f.id+(f.field?' · '+f.field:'')+(f.scope?' · '+f.scope:'');if(!groups.has(key))groups.set(key,[]);groups.get(key).push(f.kind+': '+(f.evidence?.quote||f.quote)+(f.quantity?' ['+f.quantity.operator+' '+f.quantity.value+']':''))}
  return groups
 }
 function diff(before,after){
  const a=signature(before),b=signature(after),changes=[]
  for(const id of new Set([...a.keys(),...b.keys()])){
   const x=(a.get(id)||[]).sort(),y=(b.get(id)||[]).sort()
   if(JSON.stringify(x)!==JSON.stringify(y))changes.push({id,before:x,after:y})
  }
  const prior=new Map(before.readiness.map(t=>[t.id,t])),next=new Map(after.readiness.map(t=>[t.id,t]))
  const readiness=[]
  for(const id of new Set([...prior.keys(),...next.keys()])){
   const a=prior.get(id)||null,b=next.get(id)||null
   if(JSON.stringify(a)!==JSON.stringify(b))readiness.push({id,before:a,after:b})
  }
  return {changes,readiness,added:after.tasks.filter(t=>!before.tasks.includes(t)),removed:before.tasks.filter(t=>!after.tasks.includes(t)),stale:after.staleAnswers.filter(a=>!before.staleAnswers.some(b=>b.messageId===a.messageId)),
   superseded:after.supersededAnswers.filter(a=>!before.supersededAnswers.some(b=>b.messageId===a.messageId))}
 }
 function preview(session,text,{mode='append',clause=null,selections=null,questionId=null}={},held=new Set()){
  requireText(text,3000)
  if(session.events.length>=MAX_EVENTS)throw Error('Reply history is full. Export the review before starting a fresh session.')
  if(activeMessages(session).some(m=>canon(m.text)===canon(text)))throw Error('This message has already been accepted.')
  const before=audit(session,held),id='reply-'+(session.events.length+1)
  let replace=[]
  if(mode==='pages')replace=pageTargets(before.eff,before.base,text)
  else if(mode==='clause'){
   const exact=clauses(before.eff).find(x=>clause&&x.messageId===clause.messageId&&x.start===clause.start&&x.end===clause.end)
   if(!exact)throw Error('Select a current source clause to replace.')
   replace=[exact]
  }else if(mode==='multiple'){
   // Resolve every target against the same current revision before changing any.
   if(!Array.isArray(selections)||selections.length<2||selections.length>12)throw Error('Select 2 to 12 sentences to replace together.')
   const available=clauses(before.eff)
   for(const choice of selections){
    const exact=available.find(x=>x.messageId===choice?.messageId&&x.start===choice.start&&x.end===choice.end&&x.quote===choice.quote)
    if(!exact||replace.includes(exact))throw Error('Choose distinct sentences from the current review.')
    replace.push(exact)
   }
  }else if(mode!=='append')throw Error('Unknown reply mode.')
  const q=questionId?before.report.questions.find(q=>q.id===questionId):null
  if(questionId&&!q)throw Error('This question changed. Select a current question.')
  const event={id,text,mode,replace,status:'accepted',createdVersion:session.version+1,holds:[...held],question:q?{id:q.id,signature:before.context(q,before.base)}:null}
  if(q?.decision)event.question.decision={task:q.decision.task,check:q.decision.check}
  const next={...session,version:session.version+1,events:[...session.events,event]}
  const after=audit(next,held)
  if(q&&after.report.staleAnswers.some(a=>a.messageId===id))event.question.unresolved=true
  draftOutput.make(after.report) // Never offer acceptance of an uneditable generated review.
  const result={version:session.version,event,diff:diff(before.report,after.report),before:before.report,after:after.report,working:after.eff.text}
  validPreviews.set(result,{session,sessionState:JSON.stringify(session),eventState:JSON.stringify(event)})
  return result
 }
 function commit(session,p,accept=true){
  if(!p||session.version!==p.version||p.event?.id!=='reply-'+(session.events.length+1))throw Error('This preview is out of date. Preview the reply again.')
  const valid=validPreviews.get(p)
  if(!valid||valid.session!==session||valid.sessionState!==JSON.stringify(session)||valid.eventState!==JSON.stringify(p.event))throw Error('Invalid or altered preview. Preview the reply again.')
  if(typeof accept!=='boolean')throw Error('Invalid reply decision.')
  validPreviews.delete(p)
  return {...session,version:session.version+1,events:[...session.events,{...clone(p.event),status:accept?'accepted':'rejected'}]}
 }
 function undo(session){
  const last=session.events.findLastIndex(e=>e.status==='accepted')
  if(last<0)throw Error('No accepted reply to undo.')
  return {...session,version:session.version+1,events:session.events.map((e,i)=>i===last?{...e,status:'undone',undoneVersion:session.version+1}:e)}
 }
 function serialize(session){return JSON.stringify(session,null,2)}
 // Replay only validated operations. Never trust imported offsets, signatures,
 // executable content, prototypes or saved generated output.
 function deserialize(input){
  if(typeof input!=='string'||input.length>MAX_REVIEW_BYTES)throw Error('Invalid or oversized review file.')
  const data=JSON.parse(input)
  if(!data||data.schema!==1||!Array.isArray(data.events)||data.events.length>MAX_EVENTS)throw Error('Invalid review format.')
  let s=create(data.original)
  const timeline=[]
  for(const e of data.events){
   if(!e||!['accepted','rejected','undone'].includes(e.status)||!Number.isSafeInteger(e.createdVersion)||e.createdVersion<1||!Array.isArray(e.holds)||e.holds.length>140||!e.holds.every(x=>typeof x==='string'&&x.length<=200))throw Error('Invalid reply history.')
   const validDecision=id=>typeof id==='string'&&id.length>0&&id.length<=200&&!/[\u0000-\u001f\u007f]/u.test(id)
   if(e.question&&(!validDecision(e.question.id)||typeof e.question.signature!=='string')||e.historicalDecision!==undefined&&(!validDecision(e.historicalDecision)||e.question))throw Error('Invalid saved decision link.')
   timeline.push({version:e.createdVersion,action:'create',e})
   if(e.status==='undone'){
    if(!Number.isSafeInteger(e.undoneVersion)||e.undoneVersion<=e.createdVersion)throw Error('Invalid undo record.')
    timeline.push({version:e.undoneVersion,action:'undo',e})
   }
  }
  timeline.sort((a,b)=>a.version-b.version)
  for(const t of timeline){
   if(t.version!==s.version+1)throw Error('Invalid revision sequence.')
   const e=t.e
   if(t.action==='undo'){
    if(s.events.findLast(x=>x.status==='accepted')?.id!==e.id)throw Error('Undo order does not match the saved history.')
    s=undo(s);continue
   }
   if(e.id!=='reply-'+(s.events.length+1))throw Error('Invalid reply identity.')
   const held=new Set(e.holds), oldId=e.question?.id
   // A rule update may retire a question. Replay exactly the same evidence,
   // but retain the old decision as inert history, never as an answered fact.
   const historical=e.historicalDecision||oldId&&!audit(s,held).report.questions.some(q=>q.id===oldId)&&oldId
   const p=preview(s,e.text,{mode:e.mode,selections:e.mode==='multiple'?e.replace:null,clause:e.mode==='clause'?e.replace?.[0]:null,questionId:historical?null:oldId||null},held)
   if(JSON.stringify(p.event.replace)!==JSON.stringify(e.replace))throw Error('Replacement evidence does not match the saved messages.')
   s=commit(s,p,e.status!=='rejected')
   if(historical)s.events.at(-1).historicalDecision=historical
  }
  if(s.version!==data.version)throw Error('Saved version does not match the revision history.')
  audit(s)
  return s
 }
 function history(session){
  return session.events.map(e=>e.id+' — '+e.status.toUpperCase()+'\n'+e.text+(e.question?'\nLinked decision: '+e.question.id:e.historicalDecision?'\nHistorical decision link (no longer eligible; not treated as answered): '+e.historicalDecision:'')+(e.replace.length?(e.status==='accepted'?'\nSuperseded evidence: ':'\nProposed replacement (inactive): ')+e.replace.map(r=>r.messageId+' ['+r.start+', '+r.end+']: “'+r.quote+'”').join('; '):'')).join('\n\n')
 }
 const api={MAX_REVIEW_BYTES,create,effective,locate,clauses,audit,rankQuestions,preview,commit,undo,serialize,deserialize,history}
 if(typeof module!=='undefined')module.exports=api;else root.BriefWorkflow=api
})(globalThis)

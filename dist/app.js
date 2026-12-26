'use strict'
const $ = id => document.getElementById(id)
const raw=$('raw'), out=$('out')
const requestDescription=raw.getAttribute('aria-describedby')
let evidenceTrigger=null
const examples=[
 '',
 'Build a modern website with three pages and a contact form. We will provide the logo. No payments. Maybe add a blog if budget allows. Need it ASAP.',
 'Create a booking app for Android with login. No checkout. Budget ₹50,000. Deliver in 3 weeks.',
 'Build a clean sales dashboard using CSV with date filters and PDF export. Maybe add chat. Due 15 May 2027.',
 'Build a simple appointment page. Collect name and email. Send reminders, but never send email.',
 'Design a brochure and a poster. We will send all copy and images. Keep it minimal. Deliver in ten days.',
 'Build a 3-page website with a contact form. Collect name and email. Never collect email. Make the site 5 pages. No login.',
 'Build a five-page recruitment site. Launch three first. Applicants must be able to upload resumes. No login except admins. We will provide the copy.',
 'Build a three-page website. Launch date must be January 4, 2027. Launch requires approved page copy from Priya. Priya will deliver approved page copy January 8, 2027.'
]
let report,source='',originals=[],drafts=[],selected=0,timer,held=new Set(),filter='All'
let clarification=null,clarificationPanel=null,clarificationUndo=[]
const edited=()=>drafts.some((s,i)=>s!==originals[i])
// Register the navigation guard only while user-created work is at risk.
function warnBeforeLeave(event){event.preventDefault();event.returnValue=''}
let exportedSnapshot=null
const snapshot=(includePending=true)=>JSON.stringify([raw.value,drafts,[...held],clarification?.decisions||[],includePending?(clarificationPanel?.pending()||''):''])
function syncLeaveGuard(){
 window.removeEventListener('beforeunload',warnBeforeLeave)
 if((raw.value.trim()||edited()||held.size)&&snapshot()!==exportedSnapshot)window.addEventListener('beforeunload',warnBeforeLeave)
}
const full=()=>{
 const initial=clarification?.original||source
 const history=clarification?ClientClarification.exportHistory(clarification):''
 const brief=Drafts.full(initial,drafts,originals)
 return history?brief+'\n\n'+history+'\n\nCurrent reviewed source (original clauses and reviewed replies)\n'+source:brief
}
function el(tag,value,parent,cls){
 const item=document.createElement(tag)
 if(cls)item.className=cls
 item.textContent=value
 parent.append(item)
 return item
}
function icon(id){
 const v=document.createElementNS('http://www.w3.org/2000/svg','svg')
 const u=document.createElementNS(v.namespaceURI,'use')
 u.setAttribute('href','#'+id)
 v.setAttribute('aria-hidden','true')
 v.setAttribute('focusable','false')
 v.append(u)
 return v
}
function note(text){
 clearTimeout(timer)
 $('status').textContent=text
 timer=setTimeout(()=>$('status').textContent='',2700)
}
function count(){
 const n=raw.value.length
 $('count').textContent=n.toLocaleString('en-US')+' / 8,000'
 $('count').classList.toggle('near-limit',n>=7200&&n<=8000)
 $('count').classList.toggle('over-limit',n>8000)
 $('clear').disabled=n===0
 $('placeholder').hidden=n>0
 $('msg').textContent=n>8000?'The request exceeds 8,000 characters. Shorten it before reviewing.':''
 raw.setAttribute('aria-invalid',n>8000)
 syncLeaveGuard()
}
function resetView(value){
 const hasDecisions=clarification?.decisions.length||clarificationPanel?.pending()
 if(value===''&&raw.value.trim()&&!edited()&&!held.size&&!hasDecisions&&!confirm('Clear the current request?'))return false
 if((edited()||held.size||hasDecisions)&&!confirm('Replace this review? Draft edits, items on hold, and recorded decisions will be cleared.'))return false
 exportedSnapshot=null
 source='';report=null;held.clear();filter='All'
 clarification=null;clarificationPanel=null;clarificationUndo=[]
 $('clarification').replaceChildren()
 evidenceTrigger=null;raw.setAttribute('aria-describedby',requestDescription)
 $('manual-text').value=''
 if($('manual-copy').open)$('manual-copy').close()
 selected=0;drafts=[];originals=[];raw.readOnly=false;raw.value=value;out.value=''
 for(const id of ['facts','tabs','printout','evidence','evidence-label','evidence-location','evidence-quote'])$(id).replaceChildren()
 $('reasons').querySelector('ol').replaceChildren()
 $('source-info').hidden=$('result').hidden=$('exports').hidden=$('all').hidden=true
 $('empty').hidden=$('reminder').hidden=false
 $('run').replaceChildren(icon('scan'))
 el('span','Review request',$('run'))
 el('kbd',shortcut,$('run')).setAttribute('aria-hidden','true')
 $('panel').classList.remove('active')
 note('');count();raw.focus()
 return true
}
function example(i,run){
 if(!i)return
 if(raw.value.trim()&&raw.value!==examples[i]&&!edited()&&!held.size&&!clarification?.decisions.length&&!clarificationPanel?.pending()&&!confirm('Replace the current request with this example?'))return
 if(resetView(examples[i])&&run)generate()
}
function focusPanel(){
 $('panel').focus({preventScroll:true})
 if(innerWidth<=810||$('panel').getBoundingClientRect().top<0)$('panel').scrollIntoView({block:'start'})
}
function selectFact(f,b){
 $('facts').querySelectorAll('.chosen').forEach(x=>x.classList.remove('chosen'))
 b.classList.add('chosen')
 evidenceTrigger=b
 $('source-info').hidden=false
 const origins=clarification?ClientClarification.locate(clarification,f.at,f.quote):[]
 const originalEvidence=origins.length===1&&origins[0].source==='original'&&origins[0].quote===f.quote
 if(originalEvidence){
  const line=raw.value.slice(0,origins[0].at).split(/\r\n|\r|\n/).length
  const endLine=line+f.quote.split(/\r\n|\r|\n/).length-1
  $('evidence-location').textContent=line===endLine?'Line '+line:'Lines '+line+'–'+endLine
 }else{
  $('evidence-location').textContent=origins.map(o=>o.source==='original'?'Original request, character '+(o.at+1):'Reviewed reply '+o.decision+', character '+(o.at+1)).join(' · ')||'Current reviewed source'
 }
 $('evidence-quote').textContent=f.quote
 raw.setAttribute('aria-describedby',requestDescription+' evidence-label evidence-location evidence-quote evidence evidence-keyboard')
 $('evidence-label').textContent=Drafts.label(f)+' · '+(f.held?'On hold':f.kind)
 const text=f.held?'Held for confirmation. This item is outside the task list.':
  f.conflict?'The wording conflicts. This item needs a client decision.':
  ({Required:'This request appears in the generated checklist.',Excluded:'The client ruled this out. It stays outside the task list.',
   Owner:'This is a responsibility described in the original request.',Constraint:'This detail guides delivery and is recorded separately from tasks.',
   Unclear:'Confirm the meaning with the client before committing.'})[f.kind]
 $('evidence').textContent=(text||'Review this source evidence.')+(originalEvidence?'':' This is evidence from the current reviewed source; it does not replace the original request.')
 raw.focus({preventScroll:true})
 if(originalEvidence)raw.setSelectionRange(origins[0].at,origins[0].at+f.quote.length)
 else raw.setSelectionRange(0,0)
 if(innerWidth<=810||raw.getBoundingClientRect().top<0)raw.scrollIntoView({block:'center'})
}
function toggleHold(key){
 if(edited()&&!confirm('Rebuild all three drafts from the original request? This clears your manual edits.'))return
 const paused=!held.has(key)
 if(paused)held.add(key);else held.delete(key)
 const previousFilter=filter
 const expanded=[...$('facts').querySelectorAll('details[open]')].map(d=>d.querySelector('summary')?.textContent).filter(Boolean)
 const simulation=$('facts').querySelector('textarea[aria-label="Hypothetical client request"]')?.value
 filter='All'
 if(!generate({focus:false})){
  if(paused)held.delete(key);else held.add(key)
  filter=previousFilter
  note('Could not update the review. Your previous review is unchanged.')
  return
 }
 for(const d of $('facts').querySelectorAll('details'))if(expanded.includes(d.querySelector('summary')?.textContent))d.open=true
 const restored=$('facts').querySelector('textarea[aria-label="Hypothetical client request"]')
 if(restored&&simulation!==undefined)restored.value=simulation
 const nextControl=[...$('facts').querySelectorAll('button[aria-label]')].find(b=>b.getAttribute('aria-label')===(paused?'Resume ':'Hold ')+key)
 if(nextControl)nextControl.focus({preventScroll:true});else focusPanel()
 note(paused?'Moved to Unclear. Checklist and questions updated.':'Restored to the checklist.')
}
function finding(f,root){
 const row=el('div','',root,'row')
 const b=el('button','',row,'fact')
 const inner=el('span','',b)
 el('b',f.id+' · '+(f.held?'On hold':f.kind)+(f.field?' · '+f.field:''),inner)
 el('span','“'+f.quote+'”',inner,'quote')
 b.append(icon('pin'))
 b.title='Find this quote in the original request or a reviewed reply'
 b.onclick=()=>selectFact(f,b)
 if(f.kind==='Required'||f.held){
  const key=Drafts.label(f)
  const hold=el('button',f.held?'Resume':'Hold',row,'minor')
  hold.setAttribute('aria-label',(f.held?'Resume ':'Hold ')+key)
  hold.title=f.held?'Return this item to the checklist':'Move this item to Unclear and update drafts'
  hold.onclick=()=>toggleHold(key)
 }
}
function renderFirstAction(root){
 const {facts,tasks,questions}=report
 const channel=questions.find(q=>q.id==='Reminder channel')
 const reminder=facts.filter(f=>f.id==='Reminders'&&!f.held)
 const followup=channel&&reminder.length
 const limited=facts.find(f=>f.id==='Launch date'&&f.conflict)||facts.find(f=>f.held||f.conflict)
 const related=limited&&facts.filter(f=>Drafts.label(f)===Drafts.label(limited)&&(f.held||f.conflict))
 const dependency=facts.find(f=>f.id==='Approval dependency'&&f.kind==='Constraint')
 const approvalQuestion=questions.find(q=>q.w>=9&&q.reason.startsWith('This feature cannot be committed'))
 const approvalFact=approvalQuestion&&facts.find(f=>f.kind==='Unclear'&&Drafts.label(f)===approvalQuestion.id)
 const scopeIssue=report.scopeIntelligence?.issues.find(i=>i.blocking)||null
 const blocker=scopeIssue?scopeIssue.title:followup?'Reminder delivery':limited?Drafts.label(limited):dependency?'Approval dependency':approvalFact?Drafts.label(approvalFact):''
 const ask=scopeIssue?{q:scopeIssue.question||questions[0]?.q,reason:scopeIssue.detail}:followup?channel:blocker?questions.find(q=>q.id===blocker)||questions[0]:questions[0]
 const confirmed=tasks.filter(id=>!followup||id!=='Reminders').map(id=>facts.find(f=>f.id===id&&f.kind==='Required')).filter(Boolean)
 const strip=el('section','',root,'first-action')
 strip.setAttribute('aria-labelledby','first-action-title')
 el('h3','Start here',strip).id='first-action-title'
 const grid=el('div','',strip,'first-action-grid')
 function link(label,f,target,context=''){
  const b=el('button',label,target,'first-action-link')
  b.type='button';b.title=f.quote
  // The primary Start here link keeps its longstanding accessible name.
  // Supplemental evidence must identify its section and source position so
  // keyboard/screen-reader users can distinguish repeated exact quotations.
  b.setAttribute('aria-label',context?'Show source for '+context+': '+f.quote+' (character '+(f.at+1)+')':'Show source: '+label)
  b.onclick=()=>selectFact(f,b)
 }
 const scope=el('div','',grid)
 el('b','Confirmed scope',scope)
 if(confirmed.length){
  for(const f of confirmed.slice(0,3))link(f.id,f,scope)
  if(confirmed.length>3)el('p','+'+(confirmed.length-3)+' more below',scope)
 }else el('p','No confirmed tasks to start.',scope)
 const pause=el('div','',grid)
 el('b','Needs a decision',pause)
 if(blocker){
  el('p',blocker+(!scopeIssue&&followup?' needs an allowed channel.':''),pause)
  const evidence=scopeIssue?scopeIssue.evidence.map(e=>({...e,id:scopeIssue.title,kind:'Unclear',conflict:true})):
   followup?[...reminder,...facts.filter(f=>f.id==='Outbound email'&&(f.kind==='Excluded'||f.conflict))]:related||[dependency||approvalFact]
  const quotes=[...new Map(evidence.filter(Boolean).map(f=>[f.at+':'+f.quote,f])).values()]
  for(const f of quotes.slice(0,scopeIssue?3:2))link(f.quote,f,pause)
 }else el('p','No specific blocker detected.',pause)
 const next=el('div','',grid)
 el('b','Ask next',next)
 el('p',ask?.q||'No clarification question generated.',next)
 if(ask?.reason)el('p',ask.reason,next,'tip')
 if(ask?.downstreamImpact)el('p','Potential downstream review: '+ask.downstreamImpact+' '+(ask.downstreamImpact===1?'task':'tasks')+'. Severity remains the primary priority.',next,'tip')
 el('button','Record a client reply',next,'first-action-link').onclick=()=>clarificationPanel?.open(ask?.q)
 if(ask)el('button','Open client questions',next,'first-action-link').onclick=()=>{
  render(3)
  out.focus()
  const start=out.value.indexOf(ask.q)
  if(start>=0)out.setSelectionRange(start,start+ask.q.length)
 }
 if(report.scopeIntelligence?.issues.length){
  const section=el('details','',strip,'dependency-graph')
  el('summary','Scope conflicts and risks · '+report.scopeIntelligence.issues.length,section)
  section.open=!!scopeIssue
  for(const item of report.scopeIntelligence.issues){
   const row=el('div','',section,'scope-issue')
   el('strong',item.title,row)
   el('span',item.blocking?'Blocked':'Review required',row,item.blocking?'dependency-state':'scope-review-state')
   el('p',item.detail,row)
   for(const e of item.evidence)link(e.quote,{...e,id:item.title,kind:'Unclear',conflict:item.blocking},row,'scope issue / '+item.title)
   if(item.question)el('p','Ask: '+item.question,row,'tip')
  }
 }
 if(report.dependencies?.length){
  const graph=el('section','',strip,'dependency-graph')
  graph.setAttribute('aria-label','Blocked dependency graph')
  el('b','Blocked dependency graph',graph)
  el('p','Confirmed work is separated from work that depends on unresolved approval.',graph,'tip')
  for(const d of report.dependencies){
   const row=el('div','',graph,'dependency-row')
   el('strong',d.task,row)
   el('span','BLOCKED',row,'dependency-state')
   el('span','→',row,'dependency-arrow')
   el('span',d.prerequisite,row,'dependency-evidence')
  }
 }
 const lifecycle=el('details','',strip,'dependency-graph')
 el('summary','Requirement states',lifecycle)
 el('p','Confirmed means detected in the request. Client approval is still needed before implementation.',lifecycle,'tip')
 try{
  const states=RequirementLifecycle.project(report,source)
  for(const r of states){
   const row=el('div','',lifecycle,'dependency-row')
   el('strong',r.label,row)
   el('span',r.state,row,'dependency-state')
   const f=facts.find(f=>Drafts.label(f)===r.label&&r.evidence.some(e=>e.sourceStart===f.at&&e.quote===f.quote))
   if(f)link('Show evidence',f,row,r.label+' / requirement state')
   if(r.state==='BLOCKED'){
    const explanation=el('div','',row,'dependency-evidence')
    el('b','Resolution required',explanation)
    const types=[...new Set(r.blockers.map(b=>({DEPENDENCY:'Unresolved prerequisite',HOLD:'Held for review',CONTRADICTION:'Conflicting instructions',APPROVAL:'Approval required',CLARIFICATION:'Client clarification required'}[b.type]||'Unresolved decision')))]
    el('p',types.join(' · ')||'Review the original request and obtain confirmation.',explanation,'tip')
    el('p','Record the actual client reply and preview its effect before applying a decision.',explanation,'tip')
    const resolve=el('button','Review source request',explanation,'first-action-link')
    resolve.setAttribute('aria-label','Review source request for '+r.label)
    resolve.onclick=()=>{
     const evidence=r.evidence[0]
     const origin=evidence&&ClientClarification.locate(clarification,evidence.sourceStart,evidence.quote)
     raw.focus()
     if(origin?.length===1&&origin[0].source==='original')raw.setSelectionRange(origin[0].at,origin[0].at+origin[0].quote.length)
     else{
      raw.setSelectionRange(0,0)
      note('Locate reviewed reply evidence in the quoted findings or decision history.')
     }
    }
   }
  }
  if(!states.length)el('p','No requirement states detected.',lifecycle)
 }catch{
  el('p','Requirement states could not be verified. Review the original findings before proceeding.',lifecycle)
 }

 if(report.inference?.length){
  const reasoning=el('details','',strip,'dependency-graph')
  el('summary','Why work is blocked',reasoning)
  for(const trace of report.inference){
   el('p',trace.path.join(' → ')+' (unresolved prerequisite)',reasoning)
   for(const evidence of trace.evidence)el('p',evidence.quote,reasoning,'tip')
  }
 }
 if(report.graph?.impact?.length){
  const impact=el('details','',strip,'dependency-graph')
  el('summary','Requirement change impact',impact)
  el('p','Explore which tasks may need review if a prerequisite changes. Paths use explicit client wording only; they do not imply automatic scope changes.',impact,'tip')
  for(const entry of report.graph.impact){
   const group=el('details','',impact)
   el('summary',entry.prerequisite+' — '+entry.affected.length+' affected '+(entry.affected.length===1?'task':'tasks'),group)
   const list=el('ul','',group)
   for(const item of entry.affected){
    const row=el('li','',list)
    el('strong',item.path.join(' → '),row)
    for(const evidence of item.evidence)el('p',evidence.quote,row,'tip')
   }
  }
 }
 const readiness=el('section','',strip,'judge-proof')
 readiness.setAttribute('aria-label','Implementation readiness')
 el('b','Implementation readiness',readiness)
 const statesForReadiness=RequirementLifecycle.project(report,source)
 const assess=report.readiness
 const totals=assess.summary
 el('p',totals.total?totals.passed+' / '+totals.total+' readiness checks met · '+totals.percent+'% coverage':'No detected non-excluded deliverable to assess',readiness)
 el('p',totals.blocked+' blocked checks · '+totals.open+' open checks · '+report.gaps.length+' missing decisions',readiness,'tip')
 const critical=report.questions.filter(q=>q.w>=9)
 if(critical.length)el('p',critical.length+' critical clarification '+(critical.length===1?'decision remains':'decisions remain')+'. Confirm before committing affected work.',readiness,'notice')
 el('p',assess.rubric.interpretation,readiness,'tip')
 if(totals.invalidEvidence)el('p','Some evidence could not be verified. Review the original wording before relying on this assessment.',readiness,'notice')
 const inputs=assess.inputResponsibilities
 if(inputs&&inputs.state!=='not-assessed'){
  const group=el('section','',readiness,'readiness-inputs')
  group.setAttribute('aria-label','Required input responsibility')
  el('strong','Input responsibility (separate from delivery accountability)',group)
  for(const evidence of inputs.entries)link(evidence.quote,{...evidence,id:'Input responsibility',kind:'Owner'},group,'required input responsibility')
  if(inputs.state==='missing')el('p','Input owner is missing; confirm who supplies required materials.',group,'notice')
  else if(inputs.state==='partial')el('p','Some inputs are stated. Confirm remaining assets or suppliers; no delivery owner is inferred.',group,'tip')
  else el('p','Stated input responsibility does not establish who owns implementation or approves delivery.',group,'tip')
 }
 for(const item of assess.items){
  const group=el('details','',readiness,'readiness-deliverable')
  const stateText={'blocked':'Blocked','needs-clarification':'Needs clarification','ready-to-review':'Ready to review'}[item.status]||'Review'
  const passed=item.checks.filter(c=>c.state==='pass').length
  const summary=el('summary',item.label+' · '+stateText+' · '+passed+'/'+item.checks.length,group)
  if(item.status==='blocked')group.open=true
  const labels={scope:'Explicit scope',criteria:'Acceptance wording',testability:'Testable pass conditions',owner:'Accountability',dependencies:'Prerequisites'}
  for(const check of item.checks){
   const row=el('div','',group,'readiness-check')
   el('strong',(labels[check.id]||check.id)+' · '+({pass:'Met',open:'Open',blocked:'Blocked'}[check.state]),row)
   el('p',check.reason,row)
   for(const evidence of check.evidence)link(evidence.quote,{...evidence,id:item.label+' · '+(labels[check.id]||check.id),kind:check.state==='pass'?'Constraint':'Unclear'},row,item.label+' / '+(labels[check.id]||check.id))
  }
  if(item.criteria.length){
   el('b','Acceptance criteria — not executed tests',group)
   for(const criterion of item.criteria){
    const row=el('div','',group,'readiness-check')
    el('p',(criterion.testable?'Testable wording':'Clarify measurable pass condition')+' · '+criterion.state,row,'tip')
    link(criterion.quote,{...criterion,id:'Acceptance criterion',kind:criterion.testable?'Constraint':'Unclear'},row,item.label+' / acceptance criterion')
   }
  }
 }
 if(assess.unmappedCriteria.length){
  el('b','Acceptance criteria needing a deliverable',readiness)
  for(const criterion of assess.unmappedCriteria)link(criterion.quote,{...criterion,id:'Unmapped acceptance criterion',kind:'Unclear'},readiness,'unmapped acceptance criterion')
 }
 const explanation=el('details','',readiness)
 el('summary','How coverage is calculated',explanation)
 el('p',assess.rubric.denominator,explanation)
 for(const name of assess.rubric.checks)el('p','• '+name,explanation)
 const simulation=el('details','',strip,'dependency-graph')
 el('summary','Simulate a scope change',simulation)
 el('p','Compare a hypothetical replacement request without changing the current review or its evidence.',simulation,'tip')
 const candidate=el('textarea','',simulation)
 candidate.value=source;candidate.maxLength=8000;candidate.setAttribute('aria-label','Hypothetical client request')
 const compare=el('button','Compare scope',simulation,'plain')
 const delta=el('div','',simulation);delta.setAttribute('role','status')
 compare.onclick=()=>{
  delta.replaceChildren()
  try{
   const text=candidate.value.trim()
   if(!text||text.length>8000){el('p','Enter a request of 1–8,000 characters.',delta);return}
   const next=analyzeSource(text,new Set(held))
   if(next.limited){el('p','Request exceeds analysis limits.',delta);return}
   const comparison=RequirementLifecycle.compareSnapshots(statesForReadiness,RequirementLifecycle.project(next,text),report,next)
   const changes=comparison.changes.length
   for(const change of comparison.changes)el('p',change.label+': '+change.before+' → '+change.after,delta)
   if(comparison.affected.length){
    el('b','Downstream review recommended',delta)
    el('p','Changed prerequisites may affect these tasks even if their own status has not changed.',delta,'tip')
    const list=el('ul','',delta)
    for(const item of comparison.affected)el('li',item.task+': '+item.path.join(' → '),list)
   }
   const graph=next.graph
   if(graph){
    if(graph.cycleNodes.length)el('p','Circular dependencies: '+graph.cycleNodes.join(', '),delta)
    if(graph.blockedTasks.length)el('p','Blocked downstream tasks: '+graph.blockedTasks.join(', '),delta)
    if(graph.edges.length){
     el('b','Explicit prerequisite relationships',delta)
     const links=el('ul','',delta)
     for(const edge of graph.edges)el('li',edge.task+' requires '+edge.requires,links)
    }
   }
   if(comparison.added.length||comparison.removed.length){
    el('b','Dependency changes',delta)
    const list=el('ul','',delta)
    for(const edge of comparison.added)el('li','Added: '+edge,list)
    for(const edge of comparison.removed)el('li','No longer detected: '+edge,list)
   }
   if(comparison.newQuestions.length){
    el('b','New client decisions to review',delta)
    const list=el('ol','',delta)
    for(const q of comparison.newQuestions)el('li',q,list)
   }
   const oldDeps=new Set((report.dependencies||[]).map(d=>d.task+' → '+d.prerequisite))
   const newDeps=new Set((next.dependencies||[]).map(d=>d.task+' → '+d.prerequisite))
   for(const d of newDeps)if(!oldDeps.has(d))el('p','New blocked dependency: '+d,delta)
   for(const d of oldDeps)if(!newDeps.has(d))el('p','Previously detected blocker no longer found: '+d,delta)
   const activeIssues=new Map((report.scopeIntelligence?.issues||[]).map(i=>[i.kind+'|'+i.title,i]))
   const proposedIssues=new Map((next.scopeIntelligence?.issues||[]).map(i=>[i.kind+'|'+i.title,i]))
   for(const [key,issue] of proposedIssues)if(!activeIssues.has(key))el('p','New detected scope issue: '+issue.title,delta)
   for(const [key,issue] of activeIssues)if(!proposedIssues.has(key))el('p','Prior scope issue no longer detected: '+issue.title,delta)
   const byLabel=facts=>{
    const map=new Map()
    for(const f of facts)if(!['Review wording','Check input'].includes(f.id)){
     const key=Drafts.label(f)
     if(!map.has(key))map.set(key,[])
     const item=f.kind+' — '+f.quote
     if(!map.get(key).includes(item))map.get(key).push(item)
    }
    return map
   }
   const oldValues=byLabel(report.facts),newValues=byLabel(next.facts)
   let valueChanges=0
   for(const label of new Set([...oldValues.keys(),...newValues.keys()])){
    const before=oldValues.get(label)||[],after=newValues.get(label)||[]
    if(before.join('\n')===after.join('\n'))continue
    if(valueChanges++<20){
     el('p',label+': '+(before.join('; ')||'not detected')+' → '+(after.join('; ')||'not detected'),delta)
    }
   }
   if(valueChanges>20)el('p','+'+(valueChanges-20)+' additional evidence changes.',delta)
   const currentCoverage=report.readiness.summary,proposedCoverage=next.readiness.summary
   el('p','Readiness checks met: '+currentCoverage.passed+'/'+currentCoverage.total+' → '+proposedCoverage.passed+'/'+proposedCoverage.total+'.',delta)
   el('p',changes+' detected state changes; '+report.gaps.length+' → '+next.gaps.length+' missing decisions.',delta)
   el('p','Hypothetical only. Existing hold keys are carried into the comparison where they match; no changes have been applied.',delta,'tip')
  }catch{el('p','Unable to compare this request safely.',delta)}
 }
 const proof=el('section','',strip,'judge-proof')
 proof.setAttribute('aria-label','Scope safety summary')
 const excluded=facts.filter(f=>f.kind==='Excluded').length
 const unresolved=facts.filter(f=>f.kind==='Unclear'||f.held||f.conflict).length
 const sourced=facts.filter(f=>Number.isInteger(f.at)&&source.slice(f.at,f.at+f.quote.length)===f.quote).length
 el('b','Scope safety summary',proof)
 el('p','What BriefReady refused to silently turn into work.',proof,'tip')
 const metrics=el('div','',proof,'proof-metrics')
 for(const [value,label] of [[excluded,'excluded'],[unresolved,'needs decision'],[sourced,'source-linked findings']]){
  const metric=el('div','',metrics,'proof-metric')
  el('strong',String(value),metric)
  el('span',label,metric)
 }
 const claim=el('p','',proof,'proof-claim')
 claim.textContent=(excluded+unresolved)
  ?'Guardrail active: excluded or unresolved items stay outside confirmed scope until reviewed.'
  :'No excluded or unresolved scope was detected in this request. Review the source-linked findings before sharing.'
}

function renderFindings(){
 // Rebuilding findings removes their buttons; discard stale evidence navigation.
 evidenceTrigger=null
 $('source-info').hidden=true
 raw.setAttribute('aria-describedby',requestDescription)
 raw.setSelectionRange(0,0)
 const root=$('facts')
 root.replaceChildren()
 const {facts,gaps,questions}=report
 const confirmed=facts.filter(f=>f.kind!=='Unclear')
 const unclear=facts.filter(f=>f.kind==='Unclear')
 if(filter==='All')renderFirstAction(root)
 const filters=el('div','',root,'filters')
 for(const [name,count] of [['All',facts.length+gaps.length],['Confirmed',confirmed.length],['Unclear',unclear.length],['Missing',gaps.length]]){
  const b=el('button',name+' ',filters,name.toLowerCase())
  el('span',String(count),b)
  b.setAttribute('aria-pressed',filter===name)
  b.onclick=()=>{filter=name;renderFindings();$('facts').querySelector('[aria-pressed=true]').focus({preventScroll:true})}
 }
 el('p',filter==='Missing'?'These decisions need a client answer.':'Select a quote to locate it. Hold a task to ask the client first.',root,'tip')
 const groups=[
  ['Confirmed',confirmed.filter(f=>f.kind==='Required'),'Confirmed','ok'],
  ['Excluded',confirmed.filter(f=>f.kind==='Excluded'),'Confirmed','ok'],
  ['Constraints',confirmed.filter(f=>f.kind==='Constraint'),'Confirmed','ok'],
  ['Responsibilities',confirmed.filter(f=>f.kind==='Owner'),'Confirmed','ok'],
  ['Unclear',unclear,'Unclear','help'],['Missing',gaps,'Missing','dots']
 ]
 let any=false
 for(const [name,list,category,glyph] of groups){
  if(!list.length||filter!=='All'&&filter!==category)continue
  any=true
  const h=el('h3',name==='Confirmed'?'Confirmed tasks':name,root,'finding-'+name.toLowerCase())
  h.prepend(icon(glyph))
  el('span',String(list.length),h)
  for(const f of list){
   if(typeof f!=='string'){finding(f,root);continue}
   const line=el('div','',root,'row gap')
   el('b',f+' · To be confirmed',line)
   const q=questions.find(item=>item.id===f)
   el('span',q?.q||'See the question about form fields and routing.',line)
  }
 }
 if(!any)el('p','No items in this group.',root,'notice')
 const nav=el('div','',root,'actions last')
 el('button','Open brief',nav,'primary').onclick=()=>{render(1);focusPanel()}
 el('button','View questions',nav).onclick=()=>{render(3);focusPanel()}
}
function hint(){
 const diff=Drafts.changed(out.value,originals[selected])
 $('hint').textContent=diff?'Edited draft · Your changes are unconfirmed. Other sections keep their original scope.':
   selected===3?'Edit one question per line. To resolve a question, record a client reply.':'Edit directly here. The original request and review evidence stay unchanged.'
 $('hint').classList.toggle('warning',diff)
 $('reset').disabled=out.value===originals[selected]
 $('copy').disabled=$('shortlist').disabled=!out.value.trim()
 $('shortlist').hidden=selected!==3||out.value.split('\n').filter(s=>s.trim()).length<=5
 for(const [i,b] of [...$('tabs').children].entries()){
  const dirty=drafts[i]!==originals[i]
  b.classList.toggle('dirty',dirty)
  b.setAttribute('aria-label',Drafts.titles[i]+(dirty?' (edited draft)':''))
 }
}
function render(i){
 if(i!==0){
  evidenceTrigger=null
  $('source-info').hidden=true
  raw.setAttribute('aria-describedby',requestDescription)
  raw.setSelectionRange(0,0)
  $('facts').querySelectorAll('.chosen').forEach(x=>x.classList.remove('chosen'))
 }
 selected=i
 for(const [k,b] of [...$('tabs').children].entries()){
  b.setAttribute('aria-checked',k===i)
  b.tabIndex=k===i?0:-1
 }
 $('editor').hidden=!i
 $('facts').hidden=!!i
 if(!i)return
 out.value=drafts[i]
 out.setAttribute('aria-label','Edit '+Drafts.titles[i])
 $('section-title').textContent=['','Project brief','Deliverables','Client questions'][i]
 $('reasons').hidden=i!==3
 hint()
}
// The reconciliation team can add scope intelligence in this single adapter.
function analyzeSource(text,holdKeys=held){return reviewProject(text,holdKeys)}
function generate(options={}){
 count()
 if(raw.value.length>8000){raw.focus();return}
 if(!/[\p{L}\d]/u.test(raw.value)){
  $('msg').textContent='Enter a project request first.'
  raw.setAttribute('aria-invalid','true');raw.focus();return
 }
 let next,nextOriginals,nextState
 const previous=clarificationPanel?.getDraft()||null
 try{
  nextState=clarification?.original===raw.value?clarification:ClientClarification.create(raw.value)
  next=analyzeSource(nextState.effective,held)
  if(!next.limited)nextOriginals=Drafts.make(next)
 }catch{
  $('msg').textContent='Could not review this message. Check the text and try again.'
  return
 }
 if(next.limited){
  $('msg').textContent='This message is too dense to review safely. Try a shorter request with separate sentences.'
  raw.setAttribute('aria-invalid','true');raw.focus()
  return
 }
 return publishReview(nextState,next,nextOriginals,{previous,focus:options.focus===false?false:'panel'})
}
function applyClarification(candidate){
 if(edited()&&!confirm('Apply this reviewed client reply? The generated drafts will be rebuilt. Undo restores the previous drafts.'))return false
 const revised=analyzeSource(candidate.state.effective,held)
 if(revised.limited)throw new Error('The revised source is too dense. Keep the earlier review and shorten the reply.')
 const nextOriginals=Drafts.make(revised)
 const previous={drafts:drafts.slice(),originals:originals.slice(),held:new Set(held)}
 const nextState=ClientClarification.apply(clarification,candidate)
 clarificationUndo.push(previous)
 filter='All'
 publishReview(nextState,revised,nextOriginals,{focus:'clarification'})
 note('Reviewed reply applied. Original request preserved.')
 return true
}
function undoClarification(){
 if((edited()||clarificationPanel?.pending())&&!confirm('Undo the last reviewed decision? This restores the previous scope, held items and draft edits, and clears the pending reply.'))return false
 const previous=clarificationUndo.at(-1)
 if(!previous)throw new Error('No previous client decision is available.')
 const nextState=ClientClarification.undo(clarification)
 const revised=analyzeSource(nextState.effective,previous.held)
 if(revised.limited)throw new Error('The earlier review could not be restored safely.')
 const regenerated=Drafts.make(revised)
 const draftsToRestore=previous.drafts.map((item,i)=>item===previous.originals[i]?regenerated[i]:item)
 clarificationUndo.pop()
 held=previous.held
 filter='All'
 publishReview(nextState,revised,regenerated,{restore:draftsToRestore,focus:'clarification'})
 note('Last reviewed decision undone.')
 return true
}
function publishReview(nextState,next,nextOriginals,options={}){
 clarification=nextState;source=nextState.effective;report=next
 evidenceTrigger=null;raw.setAttribute('aria-describedby',requestDescription)
 originals=nextOriginals;drafts=options.restore||originals.slice()
 raw.readOnly=true
 $('run').replaceChildren(icon('edit'),document.createTextNode('Edit request'))
 $('empty').hidden=$('reminder').hidden=$('source-info').hidden=true
 $('panel').classList.add('active')
 $('result').hidden=$('exports').hidden=$('all').hidden=false
 $('tabs').replaceChildren()
 Drafts.titles.forEach((n,i)=>{
  const b=el('button',n,$('tabs'))
  b.type='button'
  b.setAttribute('role','radio')
  b.onclick=()=>render(i)
  b.onkeydown=e=>{
   const count=Drafts.titles.length
   let next
   if(e.key==='ArrowRight'||e.key==='ArrowDown')next=(i+1)%count
   else if(e.key==='ArrowLeft'||e.key==='ArrowUp')next=(i+count-1)%count
   else if(e.key==='Home')next=0
   else if(e.key==='End')next=count-1
   else return
   e.preventDefault()
   render(next)
   $('tabs').children[next].focus()
  }
 })
 const reasons=$('reasons').querySelector('ol')
 reasons.replaceChildren()
 for(const q of report.questions){
  const li=el('li','',reasons)
  el('b',q.id+' · ',li)
  li.append(q.reason||'This decision affects the proposed scope.')
  if(q.downstreamImpact)el('p','Potential downstream review: '+q.downstreamImpact+' '+(q.downstreamImpact===1?'task':'tasks')+'.',li,'tip')
 }
 $('reasons').open=false
 renderFindings()
 render(0)
 clarificationPanel=ClientClarificationUI.mount($('clarification'),{
  state:clarification,report,analyze:text=>analyzeSource(text,held),onChange:syncLeaveGuard,
  isEdited:edited,apply:applyClarification,undo:undoClarification
 },options.previous)
 syncLeaveGuard()
 if(options.focus==='clarification')clarificationPanel.focus()
 else if(options.focus!==false)focusPanel()
 return true
}
async function copy(text,complete=false){
 const captured=complete?snapshot(false):null
 const saved=()=>{if(complete){exportedSnapshot=captured;syncLeaveGuard()}}
 try{await navigator.clipboard.writeText(text);saved();note('Copied to clipboard');return}catch{}
 const temp=el('textarea','',document.body,'clipboard')
 temp.value=text;temp.select()
 let copied=false
 try{copied=document.execCommand('copy')}catch{}finally{temp.remove()}
 if(copied){saved();return note('Copied to clipboard')}
 $('manual-text').value=text
 if(!$('manual-copy').open)$('manual-copy').showModal()
 $('manual-text').focus();$('manual-text').select()
}
const shortcut=/Mac|iPhone|iPad/.test(navigator.platform)?'⌘ ↵':'Ctrl ↵'
$('run').querySelector('kbd').textContent=shortcut
$('help-btn').onclick=()=>$('how').showModal()
$('close-help').onclick=()=>$('how').close()
$('manual-close').onclick=()=>$('manual-copy').close()
$('manual-copy').onclose=()=>$('manual-text').value=''
function returnToEvidence(){
 $('facts').querySelectorAll('.chosen').forEach(x=>x.classList.remove('chosen'))
 if(evidenceTrigger?.isConnected&&selected===0)evidenceTrigger.focus()
 else focusPanel()
 $('source-info').hidden=true
 raw.setAttribute('aria-describedby',requestDescription)
 raw.setSelectionRange(0,0)
 evidenceTrigger=null
}
$('back-result').onclick=returnToEvidence
$('back-result').onkeydown=e=>{
 if(e.key==='Escape'){e.preventDefault();returnToEvidence()}
}
raw.oninput=count
raw.onkeydown=e=>{
 if(e.key==='Escape'&&evidenceTrigger&&!$('source-info').hidden){e.preventDefault();returnToEvidence();return}
 if((e.ctrlKey||e.metaKey)&&e.key==='Enter'&&!raw.readOnly){e.preventDefault();generate()}
}
$('examples').onchange=e=>{const i=e.target.selectedIndex;e.target.selectedIndex=0;example(i,false)}
$('quick-launch-demo').onclick=()=>example(8,true)
$('quick-demo').onclick=()=>example(4,true)
$('run').onclick=()=>raw.readOnly?resetView(clarification?.original||source):generate()
$('clear').onclick=()=>resetView('')
out.oninput=()=>{
 if(out.value.length>262144){out.value=drafts[selected];note('Draft exceeds the safe editing limit.');return}
 drafts[selected]=out.value;hint();syncLeaveGuard()
}
$('reset').onclick=()=>{if(selected){drafts[selected]=originals[selected];syncLeaveGuard();render(selected);note('Original section restored')}}
$('copy').onclick=()=>copy(Drafts.section(selected,drafts[selected],originals[selected]))
$('shortlist').onclick=()=>copy(Drafts.shortlist(drafts[3],originals[3]))
$('all').onclick=()=>copy(full(),true)
$('download').onclick=()=>{
 const file=new Blob([full()],{type:'text/plain;charset=utf-8'})
 const a=document.createElement('a')
 a.href=URL.createObjectURL(file);a.download='BriefReady-review.txt'
 document.body.append(a);a.click();a.remove()
 setTimeout(()=>URL.revokeObjectURL(a.href),30000)
}
$('print-review').onclick=()=>window.print()
window.onbeforeprint=()=>$('printout').textContent=report?full():raw.value
window.onafterprint=()=>$('printout').textContent=''
window.addEventListener('pageshow',count)

 // Preserve old, explicitly saved work without enabling new in-browser persistence.
const legacyKey='briefready.recovery.v1'
function legacyCopy(){
 try{return localStorage.getItem(legacyKey)}catch{return null}
}
if(legacyCopy()!==null){
 const legacy=el('details','',$('clear').parentElement)
 el('summary','Previously saved on this browser',legacy)
 el('p','This local draft may contain confidential client text. Download it only to a trusted device.',legacy,'tip')
 const actions=el('div','',legacy,'actions')
 const download=el('button','Download saved copy',actions,'plain')
 const discard=el('button','Delete saved copy',actions,'plain')
 download.type=discard.type='button'
 download.onclick=()=>{
  const data=legacyCopy()
  if(data===null){legacy.remove();return note('The previously saved copy is no longer available.')}
  const a=document.createElement('a')
  a.href=URL.createObjectURL(new Blob([data],{type:'application/json;charset=utf-8'}))
  a.download='BriefReady-saved-copy.json'
  document.body.append(a);a.click();a.remove()
  setTimeout(()=>URL.revokeObjectURL(a.href),30000)
  note('Saved copy downloaded. The browser copy has not been deleted.')
 }
 discard.onclick=()=>{
  if(!confirm('Delete the previously saved copy from this browser?'))return
  try{localStorage.removeItem(legacyKey)}catch{return note('Could not delete the saved copy.')}
  legacy.remove()
  note('Saved copy deleted.')
 }
}
count()

/* Best-effort redacted export: never mutates the original evidence. */
const safeExport=el('button','Redacted export + fingerprint',$('exports'));
safeExport.type='button';
safeExport.onclick=async()=>{
 if(!report||safeExport.disabled)return;
 if(!globalThis.crypto?.subtle){note('Fingerprint unavailable in this browser context.');return;}
 safeExport.disabled=true;
 try{
 const clean=Drafts.redactExport(full());
 const digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(clean));
 const hex=Array.from(new Uint8Array(digest),b=>b.toString(16).padStart(2,'0')).join('');
 const body=clean+'\n\nSHA-256 of redacted review (UTF-8): '+hex+'\n';
 const a=document.createElement('a');
 a.href=URL.createObjectURL(new Blob([body],{type:'text/plain;charset=utf-8'}));
 a.download='BriefReady-redacted-review.txt';document.body.append(a);a.click();a.remove();
 setTimeout(()=>URL.revokeObjectURL(a.href),30000);
 note('Redacted review exported. Check for remaining sensitive details before sharing.');
 }catch{note('Secure export failed. No unredacted fallback was generated.');}finally{safeExport.disabled=false;}
};

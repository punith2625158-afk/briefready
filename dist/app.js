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
 'Build a three-page website. Launch date must be January 4, 2027. Launch requires approved page copy from Priya. Priya will deliver approved page copy January 8, 2027.',
 'Build a dashboard. Dashboard acceptance: display at least 20 rows. Dashboard acceptance: display at most 10 rows. Dashboard owner: Mira. Dashboard owner: Dev.',
 'Build an inventory dashboard. Add search. Search requires login. Login is excluded. Dashboard acceptance: display no fewer than 30 rows. Dashboard owner: Mira.',
 'Build a dashboard. Personal data must not be exported. Customer emails are personal data. Provide a CSV export of customer emails.'
]
let report,source='',originals=[],drafts=[],selected=0,timer,held=new Set(),filter='All'
let session=null, effectiveView=null, pendingReply=null, draftArchive=[], projectedStates=[]
let acceptanceRecords=[], acceptanceArchive=[], acceptanceDrafts=new Map(), detailedOriginals=[]
const edited=()=>drafts.some((s,i)=>s!==originals[i])
const workspaceChanges=()=>acceptanceRecords.length||acceptanceArchive.length||acceptanceDrafts.size||edited()||held.size||session?.events.length||draftArchive.length||$('reply-text').value.trim()
// Register the navigation guard only while user-created work is at risk.
function warnBeforeLeave(event){event.preventDefault();event.returnValue=''}
let exportedSnapshot=null, restoreSequence=0
function selectedSentences(){
 return [...$('multiple-list').querySelectorAll('input:checked')].map(input=>JSON.parse(input.value))
}
function pendingChoice(){
 return {...($('reply-mode').value==='multiple'?{selections:selectedSentences()}:{}),mode:$('reply-mode').value,question:$('reply-question').value,clause:$('reply-mode').value==='clause'?$('replace-clause').value:''}
}
const snapshot=()=>JSON.stringify([raw.value,drafts,[...held],session?.events||[],draftArchive,acceptanceRecords,acceptanceArchive,[...acceptanceDrafts],$('reply-text').value,$('reply-text').value?pendingChoice():null])
function syncLeaveGuard(){
 $('protect-save').hidden=!session
 $('export-history-warning').hidden=!(session?.events.length||draftArchive.length||acceptanceRecords.length||acceptanceArchive.length||acceptanceDrafts.size)
 window.removeEventListener('beforeunload',warnBeforeLeave)
 if((raw.value.trim()||workspaceChanges())&&snapshot()!==exportedSnapshot)window.addEventListener('beforeunload',warnBeforeLeave)
}
const full=(includeEvidence=true)=>{
 const original=session?.original||raw.value||source
 return Drafts.full(original,drafts,originals)+(includeEvidence&&detailedOriginals[1]?'\n\nSupporting analysis (generated; not manual edits)\n'+detailedOriginals[1]:'')+(session?.events.length?'\n\nClient reply evidence (accepted, rejected and undone)\n'+BriefWorkflow.history(session):'')+(draftArchive.length?'\n\nArchived manual drafts — unconfirmed\n'+draftArchive.join('\n\n'):'')+(acceptanceRecords.length?'\n\nUser-recorded acceptance observations — not independently verified\n'+acceptanceRecords.map(r=>formatObservation(AcceptanceTestPlanner.archiveRecord(r))).join('\n'):'')+(acceptanceArchive.length?'\n\nHistorical acceptance observations — stale, not evidence of current scope\n'+acceptanceArchive.map(formatObservation).join('\n'):'')
}
const formatObservation=r=>r.deliverable+' · '+r.quote+' — '+r.actual+' — '+r.evidence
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
function fileError(message=''){
 $('review-file-error').textContent=message
 if(message)note(message)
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
 if(value===''&&raw.value.trim()&&!workspaceChanges()&&!confirm('Clear the current request?'))return false
 if(workspaceChanges()&&!confirm('Replace this review? Edits, observations, archived drafts, holds and reply history will be cleared. Save an editable review file first.'))return false
 exportedSnapshot=null
 fileError()
 acceptanceRecords=[];acceptanceArchive=[];acceptanceDrafts.clear();source='';report=null;held.clear();filter='All';session=null;effectiveView=null;pendingReply=null;draftArchive=[]
 clearComposer();$('client-workflow').open=false;$('reply-history').open=false
 for(const id of ['reply-outcome','reply-preview','reply-history-list','reply-question','replace-clause','multiple-list'])$(id).replaceChildren()
 evidenceTrigger=null;raw.setAttribute('aria-describedby',requestDescription)
 $('manual-text').value=''
 if($('manual-copy').open)$('manual-copy').close()
 selected=0;drafts=[];originals=[];detailedOriginals=[];$('detailed-output').value='';$('output-evidence').open=false;raw.readOnly=false;raw.value=value;out.value=''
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
 if(raw.value.trim()&&raw.value!==examples[i]&&!workspaceChanges()&&!confirm('Replace the current request with this example?'))return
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
 const e=f.evidence||(effectiveView&&BriefWorkflow.locate(effectiveView,f.at,f.quote))
 const isOriginal=e?.messageId==='original'&&!e.partlySuperseded
 const hasOrigin=!!e
 const message=e?.messageId==='original'?raw.value:e?session.events.find(x=>x.id===e.messageId)?.text||'':''
 const start=e?.start??f.at,end=e?.end??f.at+f.quote.length,quote=e?.quote||f.quote
 const line=message.slice(0,start).split(/\r\n|\r|\n/).length
 const endLine=line+quote.split(/\r\n|\r|\n/).length-1
 $('evidence-location').textContent=hasOrigin?((e.messageId==='original'?'':e.messageId+' · ')+(line===endLine?'Line '+line:'Lines '+line+'–'+endLine)):'Current reviewed source · exact individual message span unavailable'
 $('evidence-quote').textContent=quote+(e?.partlySuperseded?' [partly superseded]':'')
 raw.setAttribute('aria-describedby',requestDescription+' evidence-label evidence-location evidence-quote evidence evidence-keyboard')
 $('evidence-label').textContent=Drafts.label(f)+' · '+(f.held?'On hold':f.kind)
 const text=f.held?'Held for confirmation. This item is outside the task list.':
  f.conflict?'The wording conflicts. This item needs a client decision.':
  ({Required:'This request appears in the generated checklist.',Excluded:'The client ruled this out. It stays outside the task list.',
   Owner:'This is a responsibility described in the source request or recorded reply.',Constraint:'This detail guides delivery and is recorded separately from tasks.',
   Unclear:'Confirm the meaning with the client before committing.'})[f.kind]
 $('evidence').textContent=text
 raw.focus({preventScroll:true})
 if(isOriginal)raw.setSelectionRange(start,end);else raw.setSelectionRange(0,0)
 if(innerWidth<=810||raw.getBoundingClientRect().top<0)raw.scrollIntoView({block:'center'})
}
function toggleHold(key){
 if(acceptanceDrafts.size&&!confirm('Unrecorded acceptance inputs may be discarded if this changes their scope. Continue?'))return
 if(edited()&&!confirm('Update all three drafts? Your manual edits will be archived in the full export.'))return
 const archiveCount=draftArchive.length
 try{archiveEdits()}catch(e){note(e.message);return}
 const paused=!held.has(key)
 if(paused)held.add(key);else held.delete(key)
 const previousFilter=filter
 filter='All'
 if(!generate(null,false)){
  if(paused)held.delete(key);else held.add(key)
  filter=previousFilter;draftArchive.length=archiveCount
  note('Could not update the review. Your previous review is unchanged.')
  return
 }
 const replacement=[...$('facts').querySelectorAll('[data-hold-key]')].find(button=>button.dataset.holdKey===key)
 if(replacement){$('findings-details').open=true;replacement.focus({preventScroll:true});replacement.scrollIntoView({block:'nearest'})}
 else focusPanel()
 note(paused?'Moved to Unclear. Checklist and questions updated.':'Restored to the checklist.')
}
function finding(f,root){
 const row=el('div','',root,'row')
 const b=el('button','',row,'fact')
 const inner=el('span','',b)
 el('b',f.id+' · '+(f.held?'On hold':f.kind)+(f.field?' · '+f.field:''),inner)
 el('span','“'+(f.evidence?.quote||f.quote)+'”'+(f.evidence?.messageId&&f.evidence.messageId!=='original'?' · '+f.evidence.messageId:'')+(f.evidence?.partlySuperseded?' · partly superseded':''),inner,'quote')
 b.append(icon('pin'))
 b.title='Find this quote in the request'
 b.onclick=()=>selectFact(f,b)
 if(f.kind==='Required'||f.held){
  const key=Drafts.label(f)
  const hold=el('button',f.held?'Resume':'Hold',row,'minor')
  hold.dataset.holdKey=key
  hold.setAttribute('aria-label',(f.held?'Resume ':'Hold ')+key)
  hold.title=f.held?'Return this item to the checklist':'Move this item to Unclear and update drafts'
  hold.onclick=()=>toggleHold(key)
 }
}
function estimateDifference(before,after,kind){
 const b=before.trim(),a=after.trim()
 if(!b&&!a)return ''
 if(!b||!a)return 'Enter both estimates.'
 const parse=kind==='cost'?value=>{
  if(!/^\d{1,9}(?:\.\d{1,2})?$/.test(value))return null
  const [whole,fraction='']=value.split('.')
  return Number(whole)*100+Number(fraction.padEnd(2,'0'))
 }:value=>{
  if(!/^\d{1,5}$/.test(value)||Number(value)>36500)return null
  return Number(value)
 }
 const start=parse(b),end=parse(a)
 if(start===null||end===null)return kind==='cost'?'Use nonnegative costs up to 999,999,999.99, with at most two decimals.':'Use a whole number of days from 0 to 36,500.'
 const diff=end-start,n=Math.abs(diff)
 const sign=diff>0?'+':diff<0?'−':''
 const value=kind==='cost'?Math.floor(n/100)+'.'+String(n%100).padStart(2,'0'):String(n)
 return sign+value+(kind==='cost'?' currency units':' days')
}
function renderManualEstimate(parent){
 const details=el('details','',parent,'manual-estimates')
 el('summary','Optional: compare your estimates',details)
 el('p','Enter your own before and after values in the same currency and whole days. These differences are illustrative only, not prices, commitments or readiness decisions. They are not saved.',details,'tip')
 const fields=el('div','',details,'estimate-fields')
 function field(label,mode){
  const wrapper=el('label',label,fields)
  const input=el('input','',wrapper)
  input.type='text';input.inputMode=mode;input.autocomplete='off'
  return input
 }
 const costBefore=field('Cost before (same currency)','decimal'),costAfter=field('Cost after (same currency)','decimal')
 const daysBefore=field('Days before','numeric'),daysAfter=field('Days after','numeric')
 const button=el('button','Calculate estimate difference',details,'plain')
 const output=el('div','',details);output.setAttribute('role','status')
 for(const input of [costBefore,costAfter,daysBefore,daysAfter])input.oninput=()=>output.replaceChildren()
 button.onclick=()=>{
  output.replaceChildren()
  const cost=estimateDifference(costBefore.value,costAfter.value,'cost')
  const days=estimateDifference(daysBefore.value,daysAfter.value,'days')
  if(cost)el('p','Cost difference: '+cost,output)
  if(days)el('p','Duration difference: '+days,output)
  if(!cost&&!days)el('p','Enter at least one complete before/after pair.',output)
 }
}
function renderFirstAction(root){
 const {facts,tasks,questions}=report
 const channel=questions.find(q=>q.id==='Reminder channel')
 const reminder=facts.filter(f=>f.id==='Reminders'&&!f.held)
 const hasPendingReminder=channel&&reminder.length
 const limited=facts.find(f=>f.id==='Launch date'&&f.conflict)||facts.find(f=>f.held||f.conflict)||facts.find(f=>f.dependency)
 const primaryConflict=report.conflicts?.[0]
 const relevant=report.scopeIntelligence?.issues.find(i=>i.blocking&&i.id===questions[0]?.issueId)
 const primaryScope=relevant||report.scopeIntelligence?.issues.find(i=>i.blocking)||null
 const related=primaryScope?primaryScope.evidence.map(e=>({...e,id:primaryScope.title,kind:'Unclear',conflict:true})):primaryConflict?primaryConflict.evidence.map(e=>({...e,id:primaryConflict.type,kind:'Unclear',conflict:true})):limited&&facts.filter(f=>Drafts.label(f)===Drafts.label(limited)&&(f.held||f.conflict||f.dependency))
 const dependency=facts.find(f=>f.id==='Approval dependency'&&f.kind==='Constraint')||facts.find(f=>f.id==='Task dependency'&&report.graph?.blockedTasks?.length)
 const approvalQuestion=questions.find(q=>q.w>=9&&q.reason.startsWith('This feature cannot be committed'))
 const approvalFact=approvalQuestion&&facts.find(f=>f.kind==='Unclear'&&Drafts.label(f)===approvalQuestion.id)
 const reminderConflict=f=>['Reminders','Outbound email','Outbound SMS'].includes(f?.id)&&f.conflict&&!f.held
 const otherConflict=report.conflicts?.some(c=>!['Reminders','Outbound email','Outbound SMS'].includes(c.type))
 const followup=hasPendingReminder&&!primaryScope&&!otherConflict&&(!limited||reminderConflict(limited))&&!dependency&&!approvalFact
 const blocker=followup?'Reminder delivery':primaryScope?primaryScope.title:primaryConflict?primaryConflict.type:limited?Drafts.label(limited):dependency?dependency.id:approvalFact?Drafts.label(approvalFact):''
 const ask=questions[0]
 const confirmed=tasks.filter(id=>!hasPendingReminder||id!=='Reminders').map(id=>facts.find(f=>f.id===id&&f.kind==='Required')).filter(Boolean)
 const strip=el('section','',root,'first-action')
 strip.setAttribute('aria-labelledby','first-action-title')
 const heading=el('div','',strip,'review-heading')
 el('h3','Start here',heading).id='first-action-title'
 const jump=el('button','Jump to findings',heading,'plain')
 jump.setAttribute('aria-controls','filtered-findings')
 jump.onclick=()=>focusFilters()
 const grid=el('div','',strip,'first-action-grid')
 function link(label,f,target,context=''){
  const b=el('button',label,target,'first-action-link')
  b.type='button';b.title=f.quote
  b.setAttribute('aria-label',context?'Show source for '+context+': '+(f.evidence?.quote||f.quote)+' (character '+(f.at+1)+')':'Show source: '+label)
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
 if(ask?.decision){
  el('p',ask.id,pause)
  for(const e of ask.decision.evidence.slice(0,2)){
   link(e.evidence?.quote||e.quote,{...e,id:ask.id,kind:'Unclear',conflict:true},pause)
  }
 }else if(blocker){
  el('p',primaryScope?.kind==='blocked-prerequisite'?'Prerequisite unavailable':blocker+(followup?' needs an allowed channel.':''),pause)
  if(primaryScope?.tasks.length&&!followup)el('p','Affected: '+primaryScope.tasks.join(', ')+' — blocked',pause,'tip')
  else if(primaryConflict?.affected.length)el('p','Affected: '+primaryConflict.affected.join(', ')+' — on hold',pause,'tip')
  const evidence=followup?[...reminder,...facts.filter(f=>f.id==='Outbound email'&&(f.kind==='Excluded'||f.conflict))]:related||[dependency||approvalFact]
  const quotes=[...new Map(evidence.filter(Boolean).map(f=>[f.at+':'+f.quote,f])).values()]
  for(const f of quotes.slice(0,primaryScope&&!followup?3:2))link(f.evidence?.quote||f.quote,f,pause)
  if(!followup&&primaryConflict?.type==='Page counts'&&!primaryScope&&questions.some(q=>q.id==='Pages')){
   el('button','Resolve page count',pause,'primary resolve-action').onclick=()=>beginReply('Pages','pages')
  }else if(!followup&&primaryScope?.kind==='schedule-conflict'){
   const evidence=primaryScope.evidence.find(e=>/\b(?:launch|release|go live)\b/i.test(e.quote)&&/\d/.test(e.quote))
   const clause=evidence&&BriefWorkflow.clauses(effectiveView).find(c=>c.messageId===evidence.evidence?.messageId&&c.start<=evidence.evidence.start&&c.end>=evidence.evidence.end)
   const topic=questions.find(q=>q.issueId===primaryScope.id||q.q===primaryScope.question)
   if(clause)el('button','Revise launch date',pause,'primary resolve-action').onclick=()=>beginReply(topic?.id,'clause',JSON.stringify(clause))
  }
 }else el('p',ask?.w>=9?'Resolve the critical decision before proceeding.':'No specific blocker detected.',pause)
 const next=el('div','',grid)
 el('b','Ask next',next)
 el('p',ask?.q||'No clarification question generated.',next)
 if(ask?.reason&&!blocker&&!ask.decision)el('p',ask.reason,next,'tip')
 if(ask){
  const single=el('button','Copy this question',next,'primary copy-question')
  single.id='copy-question'
  single.prepend(icon('copy-icon'))
  single.onclick=()=>{
   if(drafts[3]!==originals[3]){render(3);out.focus();return}
   copy(ask.q)
  }
  el('p','Questions edited. Review your draft before copying.',next,'tip').id='edited-question-note'
 }
 el('button','Record a client reply',next,'first-action-link').onclick=()=>beginReply(ask?.id,ask?.decision?'clause':'append')
 if(ask)el('button','Open client questions',next,'first-action-link').onclick=()=>{
  render(3)
  out.focus()
  const start=out.value.indexOf(ask.q)
  if(start>=0)out.setSelectionRange(start,start+ask.q.length)
 }
 const handoff=el('div','',strip,'handoff-action')
 const share=el('button','Preview client handoff',handoff,'plain')
 share.id='client-handoff';share.type='button';share.setAttribute('aria-haspopup','dialog')
 share.onclick=()=>{
  $('handoff-text').value=Drafts.clientHandoff(report)
  $('handoff-edits').hidden=!edited()
  $('handoff-status').textContent=''
  $('handoff-dialog').showModal()
 }
 const analysis=el('details','',strip,'review-disclosure')
 analysis.id='analysis-details'
 const coverage=report.acceptanceReadiness.summary
 el('summary','Readiness, risks and acceptance tests'+(coverage.reviewLimited?' · assessment withheld':coverage.total?' · '+coverage.passed+'/'+coverage.total+' checks met':''),analysis)
 if(ask?.reason)el('p','Why ask: '+ask.reason,analysis,'tip')
 if(report.scopeIntelligence?.issues.length){
  const section=el('details','',analysis,'dependency-graph')
  el('summary','Evidence-backed scope issues · '+report.scopeIntelligence.issues.length,section)
  for(const issue of report.scopeIntelligence.issues){
   const row=el('div','',section,'readiness-row')
   el('strong',issue.title+' · '+(issue.blocking?'Blocked':'Review required'),row)
   el('p',issue.detail,row)
   for(const evidence of issue.evidence)link(evidence.evidence?.quote||evidence.quote,{...evidence,id:issue.title,kind:'Unclear',conflict:issue.blocking},row,'scope issue / '+issue.title)
   if(issue.question)el('p','Ask: '+issue.question,row,'tip')
  }
 }
 if(report.conflicts?.length>1){
  const allConflicts=el('details','',analysis,'dependency-graph')
  el('summary','All '+report.conflicts.length+' conflicts',allConflicts)
  for(const conflict of report.conflicts){
   const row=el('div','',allConflicts,'readiness-row')
   el('b',conflict.type+(conflict.affected.length?' · '+conflict.affected.join(', '):''),row)
   el('p',conflict.reason,row,'tip')
   for(const e of conflict.evidence)link(e.evidence?.quote||e.quote,{...e,id:conflict.type,kind:'Unclear',conflict:true},row,'classifier conflict / '+conflict.type)
  }
 }
 if(report.dependencies?.length){
  const graph=el('section','',analysis,'dependency-graph')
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
 const statesForReadiness=projectedStates
 const lifecycle=el('details','',analysis,'dependency-graph')
 el('summary','Requirement states',lifecycle)
 el('p','Confirmed means detected in the request. Client approval is still needed before implementation.',lifecycle,'tip')
 try{
  const states=statesForReadiness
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
    el('p','Preview and accept a client reply to resolve the blocker without losing the original request or decision history.',explanation,'tip')
    const resolve=el('button','Review source request',explanation,'first-action-link')
    resolve.setAttribute('aria-label','Review source request for '+r.label)
    resolve.onclick=()=>{
     raw.focus()
     const evidence=r.evidence[0]
     if(evidence){const match=facts.find(x=>x.at===evidence.sourceStart&&x.quote===evidence.quote);if(match)selectFact(match,resolve)}
    }
   }
  }
  if(!states.length)el('p','No requirement states detected.',lifecycle)
 }catch{
  el('p','Requirement states could not be verified. Review the original findings before proceeding.',lifecycle)
 }

 if(report.inference?.length){
  const reasoning=el('details','',analysis,'dependency-graph')
  el('summary','Why work is blocked',reasoning)
  for(const trace of report.inference){
   el('p',trace.path.join(' → ')+' (unresolved prerequisite)',reasoning)
   for(const evidence of trace.evidence)el('p',evidence.quote,reasoning,'tip')
  }
 }
 if(report.graph?.impact?.length){
  const impact=el('details','',analysis,'dependency-graph')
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
 const readiness=el('section','',analysis,'judge-proof')
 readiness.setAttribute('aria-label','Implementation readiness')
 el('b','Implementation readiness',readiness)
 const assessment=report.acceptanceReadiness
 const totals=assessment.summary
 el('p',totals.reviewLimited?'Readiness assessment withheld: the request exceeds analysis limits. Split the request into smaller, complete scopes before committing work.':totals.total?totals.passed+' / '+totals.total+' readiness checks met · '+totals.percent+'% coverage':'No detected non-excluded deliverable to assess',readiness)
 if(!totals.reviewLimited)el('p',totals.blocked+' blocked deliverable checks · '+totals.open+' open deliverable checks · '+report.gaps.length+' missing decisions',readiness,'tip')
 el('p','Blocking scope issues detected: '+Drafts.blockingIssueCount(report)+'; classifier conflict records: '+(report.conflicts?.length||0)+'. Counts may overlap and are not additive.',readiness,'tip')
 const critical=[...report.questions,...(report.blockedQuestions||[])].filter(q=>q.w>=9)
 if(critical.length)el('p',critical.length+' critical clarification '+(critical.length===1?'decision remains':'decisions remain')+'. Confirm before affected work proceeds.',readiness,'notice')
 el('p',assessment.rubric.interpretation,readiness,'tip')
 const commercial=el('section','',readiness,'workflow-deliverables')
 commercial.setAttribute('aria-label','Commercial decisions')
 el('strong','Commercial decisions',commercial)
 el('p','These checks support decisions about quoting, starting work and verifying delivery. Client approval is still required.',commercial,'tip')
 const stageStatus={'review-required':'No detected blocker — review required','needs-decision':'Needs decision','blocked':'Blocked','withheld':'Assessment withheld'}
 for(const stage of Drafts.commercialReadiness(report)){
  const group=el('details','',commercial)
  group.dataset.stage=stage.id
  el('summary',stage.label+' · '+stageStatus[stage.status],group)
  // Avoid eagerly duplicating the entire findings/readiness evidence in the DOM.
  group.addEventListener('toggle',()=>{
   if(!group.open||group.dataset.loaded)return
   group.dataset.loaded='true'
   for(const reason of stage.reasons){
    const row=el('div','',group,'readiness-row')
    el('strong',reason.label,row)
    el('p',reason.reason,row,'tip')
    for(const evidence of reason.evidence)if(Number.isInteger(evidence.at)&&evidence.quote)link(evidence.evidence?.quote||evidence.quote,{...evidence,id:reason.label,kind:'Unclear'},row,stage.label+' / '+reason.label)
   }
   el('p',stage.caveat,group,'tip')
  })
 }
 if(totals.invalidEvidence)el('p','Some evidence could not be verified. Review the source before relying on this assessment.',readiness,'notice')
 const inputs=assessment.inputResponsibilities
 if(inputs&&inputs.state!=='not-assessed'){
  const group=el('section','',readiness,'readiness-inputs')
  group.setAttribute('aria-label','Required input responsibility')
  el('strong','Input responsibility (separate from delivery accountability)',group)
  for(const evidence of inputs.entries)link(evidence.evidence?.quote||evidence.quote,{...evidence,id:'Input responsibility',kind:'Owner'},group,'required input responsibility')
  if(inputs.state==='missing')el('p','Input owner is missing; confirm who supplies required materials.',group,'notice')
  else if(inputs.state==='partial')el('p','Some inputs are stated. Confirm remaining assets or suppliers; no delivery owner is inferred.',group,'tip')
  else el('p','Stated input responsibility does not establish who owns implementation or approves delivery.',group,'tip')
 }
 let observationIndex=0
 const acceptancePlans=new Map(AcceptanceTestPlanner.plan(source,assessment).map(p=>[p.deliverable,p]))
 const activeKeys=new Set([...acceptancePlans.values()].flatMap(p=>p.checks.map(t=>AcceptanceTestPlanner.recordKey(source,t))))
 const retired=acceptanceRecords.filter(r=>!activeKeys.has(r.key))
 acceptanceArchive.push(...retired.map(AcceptanceTestPlanner.archiveRecord))
 acceptanceRecords=acceptanceRecords.filter(r=>activeKeys.has(r.key))
 for(const key of acceptanceDrafts.keys())if(!activeKeys.has(key))acceptanceDrafts.delete(key)
 if(acceptanceArchive.length){
  const history=el('details','',readiness,'readiness-inputs')
  el('summary','Historical acceptance observations · '+acceptanceArchive.length,history)
  el('p','Previous review observations are retained for reference only. They cannot verify current scope, even after undo.',history,'notice')
  for(const observation of acceptanceArchive)el('p',formatObservation(observation),history,'tip')
  const remove=el('button','Clear historical acceptance observations',history,'plain');remove.type='button'
  remove.onclick=()=>{if(confirm('Permanently remove the historical acceptance observations from this review?')){acceptanceArchive=[];history.remove();syncLeaveGuard();focusPanel()}}
 }
 syncLeaveGuard()
 const labels={scope:'Explicit scope',criteria:'Acceptance wording',testability:'Testable pass conditions',owner:'Delivery accountability',dependencies:'Prerequisites'}
 for(const item of assessment.items){
  const group=el('details','',readiness,'workflow-deliverables')
  const stateText={'blocked':'Blocked','needs-clarification':'Needs clarification','ready-to-review':'Ready to review'}[item.status]||'Review'
  const passed=item.checks.filter(c=>c.state==='pass').length
  el('summary',item.label+' · '+stateText+' · '+passed+'/'+item.checks.length,group)
  for(const check of item.checks){
   const row=el('div','',group,'readiness-row')
   el('strong',(labels[check.id]||check.id)+' · '+({pass:'Met',open:'Open',blocked:'Blocked'}[check.state]),row)
   el('p',check.reason,row,'tip')
   for(const evidence of check.evidence)link(evidence.evidence?.quote||evidence.quote,{...evidence,id:item.label+' · '+(labels[check.id]||check.id),kind:check.state==='pass'?'Constraint':'Unclear'},row,item.label+' / '+(labels[check.id]||check.id))
  }
  const plan=acceptancePlans.get(item.id)
  if(plan){
   const planner=el('details','',group)
   el('summary','Acceptance test planner · '+plan.checks.length+' proposed checks',planner)
   el('p','Proposed verification only. No tests have been executed.',planner,'tip')
   if(!plan.checks.length)el('p','No mapped acceptance criteria. Confirm measurable delivery conditions.',planner)
   for(const test of plan.checks){
    const row=el('div','',planner,'readiness-row')
    el('strong',({ready:'Ready for measurement review',manual:'Manual verification',clarify:'Needs clarification'})[test.status],row)
    link(test.source.quote,{...test.source,id:'Acceptance criterion',kind:'Constraint'},row,item.label+' / proposed test')
    if(test.bound)el('p','Expected: '+test.bound.operator+' '+test.bound.value+' '+test.bound.unit,row)
    for(const condition of test.missing)el('p','Confirm: '+condition,row,'tip')
    for(const example of AcceptanceTestPlanner.boundaryCases(test))el('p','Illustrative boundary: '+example.actual+' '+test.bound.unit+' — '+(example.expected?'expected pass':'expected fail'),row,'tip')
    const key=AcceptanceTestPlanner.recordKey(source,test)
    const saved=acceptanceRecords.find(r=>r.key===key)
    const describeObservation=(value)=>{const outcome=AcceptanceTestPlanner.evaluate(test,value);return 'User-recorded observation: '+value+(outcome===null?' — manual review':outcome?' — meets numerical threshold':' — outside numerical threshold')+'; not independently verified.'}
    const result=el('p',saved?describeObservation(saved.actual):'Not tested',row,'tip');result.setAttribute('role','status');result.id='acceptance-observation-status-'+(++observationIndex)
    if(test.status!=='clarify'){
     const actualLabel=el('label','Observed result',row,'observation-field')
     const actual=el('input','',actualLabel);actual.type='text';actual.maxLength=120;actual.value=acceptanceDrafts.get(key)?.actual??saved?.actual??'';actual.autocomplete='off';actual.spellcheck=false
     const evidenceLabel=el('label','Supporting evidence or observation',row,'observation-field')
     const evidence=el('textarea','',evidenceLabel);evidence.maxLength=1000;evidence.value=acceptanceDrafts.get(key)?.evidence??saved?.evidence??'';evidence.spellcheck=false
     actual.setAttribute('aria-describedby',result.id);evidence.setAttribute('aria-describedby',result.id)
     const draftNotice=el('p','Unrecorded input. Record it or discard changes before saving the editable review.',row,'tip')
     draftNotice.hidden=!acceptanceDrafts.has(key)
     const save=el('button','Record observation',row);save.type='button'
     const discard=el('button','Discard unrecorded changes',row,'plain');discard.type='button';discard.hidden=!acceptanceDrafts.has(key)
     const syncObservation=()=>{
      const pending=acceptanceDrafts.has(key)
      const current=acceptanceRecords.find(r=>r.key===key)
      draftNotice.hidden=discard.hidden=!pending
      row.toggleAttribute('data-unrecorded',pending)
      result.textContent=pending?'Unrecorded changes. Record the observation to check it.':current?describeObservation(current.actual):'Not tested'
      if(!acceptanceDrafts.size&&$('review-file-error').textContent.startsWith('Record or discard'))fileError()
      syncLeaveGuard()
     }
     if(acceptanceDrafts.has(key))syncObservation()
     const dirty=()=>{
      const current=acceptanceRecords.find(r=>r.key===key)
      if(actual.value===(current?.actual||'')&&evidence.value===(current?.evidence||''))acceptanceDrafts.delete(key)
      else acceptanceDrafts.set(key,{actual:actual.value,evidence:evidence.value})
      actual.removeAttribute('aria-invalid');evidence.removeAttribute('aria-invalid')
      syncObservation()
     }
     actual.addEventListener('input',dirty);evidence.addEventListener('input',dirty)
     discard.onclick=()=>{const current=acceptanceRecords.find(r=>r.key===key);actual.value=current?.actual||'';evidence.value=current?.evidence||'';dirty();actual.focus()}
     const clear=el('button','Remove recorded observation',row,'plain');clear.type='button';clear.disabled=!saved
     clear.onclick=()=>{acceptanceRecords=acceptanceRecords.filter(r=>r.key!==key);actual.value='';evidence.value='';clear.disabled=true;dirty();actual.focus()}
     save.onclick=()=>{
      const value=actual.value.trim(),proof=evidence.value.trim()
      const invalid=(field,message)=>{result.textContent=message;field.setAttribute('aria-invalid','true');field.focus()}
      if(!value||!proof)return invalid(value?evidence:actual,'Enter a result and supporting observation.')
      const outcome=AcceptanceTestPlanner.evaluate(test,value)
      if(test.bound&&outcome===null)return invalid(actual,assessReadiness.measurementRules.countUnit.test(test.bound.unit)?'Enter a non-negative whole number of '+test.bound.unit+'.':'Enter a valid non-negative decimal in the stated unit.')
      if(!acceptanceRecords.some(r=>r.key===key)&&acceptanceRecords.length+acceptanceArchive.length>=100){result.textContent='100-observation limit reached. Export your review and clear historical observations or remove a recorded observation.';return}
      acceptanceRecords=acceptanceRecords.filter(r=>r.key!==key)
      acceptanceRecords.push({key,actual:value,evidence:proof});actual.value=value;evidence.value=proof;clear.disabled=false
      dirty()
     }
    }
   }
  }
  if(item.criteria.length){
   el('b','Acceptance criteria — not executed tests',group)
   for(const criterion of item.criteria){
    const row=el('div','',group,'readiness-row')
    el('p',(criterion.testable?'Testable wording':'Clarify measurable pass condition')+' · '+criterion.state,row,'tip')
    link(criterion.evidence?.quote||criterion.quote,{...criterion,id:'Acceptance criterion',kind:criterion.testable?'Constraint':'Unclear'},row,item.label+' / acceptance criterion')
   }
  }
 }
 if(assessment.unmappedCriteria.length){
  el('b','Acceptance criteria needing a deliverable',readiness)
  for(const criterion of assessment.unmappedCriteria)link(criterion.evidence?.quote||criterion.quote,{...criterion,id:'Unmapped acceptance criterion',kind:'Unclear'},readiness,'unmapped acceptance criterion')
 }
 const explanation=el('details','',readiness)
 el('summary','How coverage is calculated',explanation)
 el('p',assessment.rubric.denominator,explanation)
 for(const label of assessment.rubric.checks)el('p','• '+label,explanation)
 const deliverables=el('details','',readiness,'workflow-deliverables')
 el('summary','Recorded input owner and acceptance wording by deliverable',deliverables)
 el('p','These are recorded words and may still need scope or validation; the coverage checks above assess readiness separately.',deliverables,'tip')
 for(const item of report.readiness||[]){
  const row=el('div','',deliverables,'readiness-row')
  el('strong',item.id+' · '+item.state,row)
  el('p','Input owner: '+(item.owners.map(e=>e.quote).join(' / ')||'Decision needed'),row)
  if(!item.owners.length)el('p','Record as “'+item.id+' input owner: [name]”.',row,'tip')
  el('p','Acceptance wording: '+(item.criteria.map(e=>e.quote).join(' / ')||'Decision needed'),row)
 }
 if(report.blockedQuestions?.length){
  const blocked=el('details','',readiness)
  el('summary','Questions waiting on prerequisites',blocked)
  for(const q of report.blockedQuestions)el('p',q.q+' — first resolve '+q.blockedBy.join(', '),blocked)
 }
 const simulation=el('details','',analysis,'dependency-graph')
 el('summary','Simulate a scope change',simulation)
 el('p','Compare a hypothetical replacement request without changing the current review or its evidence.',simulation,'tip')
 const candidate=el('textarea','',simulation)
 candidate.value=source;candidate.maxLength=8000;candidate.setAttribute('aria-label','Hypothetical client request')
 const compare=el('button','Compare scope',simulation,'plain')
 const delta=el('div','',simulation);delta.setAttribute('role','status')
 renderManualEstimate(simulation)
 compare.onclick=()=>{
  delta.replaceChildren()
  try{
   const text=candidate.value.trim()
   if(!text||text.length>8000){el('p','Enter a request of 1–8,000 characters.',delta);return}
   const next=reviewProject(text,new Set(held))
   if(next.limited){el('p','Request exceeds analysis limits.',delta);return}
   const comparison=RequirementLifecycle.compareSnapshots(statesForReadiness,RequirementLifecycle.project(next,text),report,next)
   const changes=comparison.changes.length
   for(const change of comparison.changes){el('p',change.label+': '+change.before+' → '+change.after,delta);if(change.valueChanged)el('p',change.beforeValues.join(' / ')+' → '+change.afterValues.join(' / '),delta,'tip')}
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
   const oldScope=new Map((report.scopeIntelligence?.issues||[]).map(i=>[i.kind+'|'+i.title,i]))
   const newScope=new Map((next.scopeIntelligence?.issues||[]).map(i=>[i.kind+'|'+i.title,i]))
   for(const [key,issue] of newScope)if(!oldScope.has(key))el('p','New detected scope issue: '+issue.title,delta)
   for(const [key,issue] of oldScope)if(!newScope.has(key))el('p','Prior scope issue no longer detected: '+issue.title,delta)
   el('p',assessment.summary.reviewLimited||next.readiness.summary.reviewLimited?'Coverage comparison withheld. Split the request into smaller scopes.':'Readiness checks met: '+assessment.summary.passed+'/'+assessment.summary.total+' → '+next.readiness.summary.passed+'/'+next.readiness.summary.total+'; blocked deliverable checks: '+assessment.summary.blocked+' → '+next.readiness.summary.blocked+'.',delta)
   el('p','Blocking scope issues detected: '+Drafts.blockingIssueCount(report)+' → '+Drafts.blockingIssueCount(next)+' (may overlap with deliverable checks; not additive).',delta)
   el('p',changes+' detected state changes; '+report.gaps.length+' → '+next.gaps.length+' missing decisions.',delta)
   el('p','Hypothetical only. Existing hold keys are carried into the comparison where they match; no changes have been applied.',delta,'tip')
  }catch{el('p','Unable to compare this request safely.',delta)}
 }
 const proof=el('section','',analysis,'judge-proof')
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

function focusFilters(){
 $('findings-details').open=true
 const filters=$('filtered-findings').querySelector('.filters')
 filters.querySelector('[aria-pressed=true]').focus({preventScroll:true})
 filters.scrollIntoView({block:'start'})
}
function renderFindings(viewOnly=false){
 // Rebuilding findings removes their buttons; discard stale evidence navigation.
 evidenceTrigger=null
 $('source-info').hidden=true
 raw.setAttribute('aria-describedby',requestDescription)
 raw.setSelectionRange(0,0)
 const panel=$('facts')
 if(!viewOnly){
  panel.replaceChildren()
  renderFirstAction(panel)
  const details=el('details','',panel,'review-disclosure')
  details.id='findings-details'
  el('summary','All findings and missing decisions · '+(report.facts.length+report.gaps.length),details)
  el('div','',details).id='filtered-findings'
 }
 const root=$('filtered-findings')
 root.replaceChildren()
 const {facts,gaps,questions}=report
 const confirmed=facts.filter(f=>f.kind!=='Unclear')
 const unclear=facts.filter(f=>f.kind==='Unclear')
 const filters=el('div','',root,'filters')
 for(const [name,count] of [['All',facts.length+gaps.length],['Confirmed',confirmed.length],['Unclear',unclear.length],['Missing',gaps.length]]){
  const b=el('button',name+' ',filters,name.toLowerCase())
  el('span',String(count),b)
  b.setAttribute('aria-pressed',filter===name)
  b.onclick=()=>{filter=name;renderFindings(true);focusFilters()}
 }
 const back=el('button','Back to summary',root,'plain return-summary')
 back.onclick=()=>{
  if(filter!=='All'){filter='All';renderFindings(true)}
  $('findings-details').open=false
  focusPanel()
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
   const find=id=>questions.find(q=>q.id===id)||report.blockedQuestions?.find(q=>q.id===id)
   const q=find(f)||(f==='Form fields'&&find('Form routing'))
   el('span',q?q.q+(q.blockedBy?' First resolve '+q.blockedBy.join(', ')+'.':''):'Confirm this decision with the client.',line)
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
   selected===3?'Edit one question per line. The most important decisions come first.':'Edit this concise draft. Open detailed analysis below for the full evidence; findings stay unchanged.'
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
 if(!i){
  if($('copy-question')){
   const edited=drafts[3]!==originals[3]
   $('copy-question').hidden=edited
   $('edited-question-note').hidden=!edited
  }
  return
 }
 out.value=drafts[i]
 out.setAttribute('aria-label','Edit '+Drafts.titles[i])
 $('section-title').textContent=['','Project brief','Deliverables','Client questions'][i]
 $('reasons').hidden=i!==3
 $('output-evidence').hidden=i===3
 $('output-evidence').open=false
 $('detailed-output').value=i===3?'':detailedOriginals[i]||''
 hint()
}
function generate(prepared=null,moveFocus=true){
 count()
 if(raw.value.length>8000){raw.focus();return}
 if(!/[\p{L}\d]/u.test(raw.value)){
  $('msg').textContent='Enter a project request first.'
  raw.setAttribute('aria-invalid','true');raw.focus();return
 }
 let next,nextOriginals,view,nextStates,nextDetail
 try{
  if(!session)session=BriefWorkflow.create(raw.value)
  view=prepared?.view||BriefWorkflow.audit(session,held);next=view.report;nextOriginals=prepared?.drafts||Drafts.makeCompact(next);nextDetail=prepared?.detail||Drafts.make(next);nextStates=prepared?.states||RequirementLifecycle.project(next,view.eff.text)
 }catch(error){
  $('msg').textContent=error.message||'Could not review this message. Check the text and try again.'
  if(!raw.readOnly)session=null
  raw.setAttribute('aria-invalid','true');raw.focus()
  return false
 }
 source=view.eff.text;effectiveView=view.eff;report=next;projectedStates=nextStates
 evidenceTrigger=null;raw.setAttribute('aria-describedby',requestDescription)
 detailedOriginals=nextDetail;originals=nextOriginals;drafts=originals.slice();syncLeaveGuard()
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
  el('b',decisionLabel(q.id)+' · ',li)
  li.append(q.reason||'This decision affects the proposed scope.')
  if(q.covers)el('p','Estimated coverage: '+q.marginal.join(', ')+'. Effort '+q.effort+'; score '+q.priorityScore.toFixed(2)+'.',li,'tip')
 }
 $('reasons').open=false
 const outdated=!!pendingReply
 invalidateReply();refreshWorkflow()
 if(outdated)$('reply-error').textContent='Scope changed. Preview the reply again before accepting.'
 renderFindings()
 render(0)
 if(moveFocus)focusPanel()
 return true
}
async function copy(text,previewField=null){
 // Plain-text copying is not a restorable workspace backup.
 // Only an editable review export may clear the navigation guard.
 try{await navigator.clipboard.writeText(text);note('Copied to clipboard');if(previewField)$('handoff-status').textContent='Copied to clipboard.';return}catch{}
 if(previewField){previewField.focus();previewField.select();$('handoff-status').textContent='Clipboard access unavailable. The text is selected for you to copy manually.';return}
 const temp=el('textarea','',document.body,'clipboard')
 temp.value=text;temp.select()
 let copied=false
 try{copied=document.execCommand('copy')}catch{}finally{temp.remove()}
 if(copied)return note('Copied to clipboard')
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
$('handoff-close').onclick=()=>$('handoff-dialog').close()
$('handoff-dialog').onclose=()=>{$('handoff-text').value='';$('handoff-status').textContent=''}
$('handoff-copy').onclick=()=>copy($('handoff-text').value,$('handoff-text'))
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
$('run').onclick=()=>raw.readOnly?resetView(session?.original||raw.value):generate()
$('clear').onclick=()=>resetView('')
out.oninput=()=>{
 if(out.value.length>Drafts.MAX_DRAFT_LENGTH){out.value=drafts[selected];note('Draft exceeds the safe editing limit.');return}
 drafts[selected]=out.value;hint();if(pendingReply)invalidateReply();syncLeaveGuard()
}
$('reset').onclick=()=>{if(selected){drafts[selected]=originals[selected];if(pendingReply)invalidateReply();syncLeaveGuard();render(selected);note('Original section restored')}}
$('copy').onclick=()=>copy(Drafts.section(selected,drafts[selected],originals[selected]))
$('shortlist').onclick=()=>copy(Drafts.shortlist(drafts[3],originals[3]))
$('all').onclick=()=>copy(full(false))
$('copy-detail').onclick=()=>copy($('detailed-output').value)
$('download').onclick=()=>{
 try{downloadFile('BriefReady-review.txt',full(),'text/plain;charset=utf-8');note('Download requested. Check that the text file is saved.')}
 catch{note('Could not download the review. Your work is unchanged. Try copying the review or downloading again.')}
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
  try{downloadFile('BriefReady-saved-copy.json',data,'application/json;charset=utf-8');note('Download requested. The browser copy has not been deleted.')}
  catch{note('Could not download the saved copy. The browser copy is unchanged. Try again.')}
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
safeExport.setAttribute('aria-describedby','export-history-warning');
safeExport.onclick=async()=>{
 if(!report||safeExport.disabled)return;
 if(!globalThis.crypto?.subtle){note('Fingerprint unavailable in this browser context.');return;}
 safeExport.disabled=true;
 try{
 const clean=Drafts.redactExport(full());
 const digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(clean));
 const hex=Array.from(new Uint8Array(digest),b=>b.toString(16).padStart(2,'0')).join('');
 const body=clean+'\n\nSHA-256 of redacted review (UTF-8): '+hex+'\n';
 downloadFile('BriefReady-redacted-review.txt',body,'text/plain;charset=utf-8');
 note('Redacted download requested. Check for remaining sensitive details before sharing.');
 }catch{note('Secure export failed. No unredacted fallback was generated.');}finally{safeExport.disabled=false;}
};


// Reply UI is separate from the generated drafts. No input is written to storage.
function decisionLabel(id){
 if(id.startsWith('Scope · '))return report.scopeIntelligence?.issues.find(i=>'Scope · '+i.id===id)?.title||'Scope decision'
 return id.startsWith('Review wording · ')?'Wording':id
}
function updateGuidance(){
 const mode=$('reply-mode').value
 $('replace-clause-box').hidden=mode!=='clause'
 $('multiple-box').hidden=mode!=='multiple'
 $('reply-guidance').textContent=mode==='pages'?'Give one exact page count. Name the deliverable if there is more than one. Existing limits still apply.':
  mode==='multiple'?'Select 2 to 12 sentences. Your reply replaces them in full as one change. Repeat any details that still apply.':
  mode==='clause'?($('replace-clause').value?'Replacing the full sentence “'+JSON.parse($('replace-clause').value).quote+'”':'Select a sentence below. Repeat any details that still apply.'):
  'Adds evidence alongside the original. To correct an earlier statement, choose a replacement above.'
}
function clearComposer(){
 invalidateReply()
 $('reply-mode').value='append';$('reply-text').value='';$('reply-question').value='';$('replace-clause').value=''
 for(const input of $('multiple-list').querySelectorAll('input'))input.checked=false
 $('reply-outcome').hidden=true
 updateGuidance()
}
function beginReply(question='',mode='append',clause=''){
 $('client-workflow').open=true
 if(pendingReply){
  $('reply-preview').focus()
  return
 }
 if($('reply-text').value.trim()){
  $('reply-error').textContent='Your draft and selected decision are unchanged. Preview or clear this reply first.'
 }else{
  invalidateReply()
  $('reply-question').value=question||'';$('reply-mode').value=mode;$('replace-clause').value=clause
  updateGuidance()
 }
 if(mode==='clause'&&!clause&&!$('reply-text').value.trim())$('replace-clause').focus()
 else $('reply-text').focus()
}
function showOutcome(message){
 const region=$('reply-outcome'),next=report.questions[0]
 region.replaceChildren();region.hidden=false
 el('strong',message,region)
 el('p',next?'Ask next · '+next.q:'No eligible questions remain. Check the handoff before sharing.',region)
 const controls=el('div','',region,'actions')
 if(next)el('button','Answer next question',controls,'primary').onclick=()=>beginReply(next.id,next.id==='Pages'?'pages':next.decision?'clause':'append')
 el('button','View updated checklist',controls,'plain').onclick=()=>{render(2);out.focus();out.setSelectionRange(0,0)}
}
function refreshWorkflow(){
 if(!session||!effectiveView)return
 const q=$('reply-question'),previous=q.value
 q.replaceChildren(new Option('General update',''))
 for(const item of report.questions||[])q.append(new Option(item.q,item.id))
 if([...q.options].some(o=>o.value===previous))q.value=previous
 const picker=$('replace-clause'),old=picker.value
 picker.replaceChildren(new Option('Select a source clause',''))
 const priorSelections=new Set(selectedSentences().map(item=>JSON.stringify(item)))
 const list=$('multiple-list')
 list.replaceChildren()
 for(const item of BriefWorkflow.clauses(effectiveView)){
  const value=JSON.stringify(item)
  picker.append(new Option(item.messageId+' · '+item.quote,value))
  const label=el('label','',list),input=el('input','',label)
  input.type='checkbox';input.value=value;input.checked=priorSelections.has(value)
  el('span',(item.messageId==='original'?'Original':item.messageId)+' · '+item.quote,label)
 }
 if([...picker.options].some(o=>o.value===old))picker.value=old
 updateGuidance()
 const activeCount=session.events.filter(e=>e.status==='accepted').length
 $('history-count').textContent=session.events.length?' · '+activeCount+' active of '+session.events.length+' recorded':''
 $('undo-reply').disabled=!session.events.some(e=>e.status==='accepted')
 const history=$('reply-history-list');history.replaceChildren()
 if(!session.events.length)el('p','No client replies yet.',history,'tip')
 for(const event of session.events){
  const item=el('div','',history,'readiness-row')
  el('strong',event.id+' · '+event.status,item)
  el('p',event.text,item)
  if(event.historicalDecision)el('p','Historical decision link: '+event.historicalDecision+' (not treated as answered).',item,'tip')
  const replaced=report.supersededAnswers.find(a=>a.messageId===event.id)
  if(replaced)el('p','Answer superseded by '+replaced.by+'. Kept for reference.',item,'tip')
  for(const r of event.replace)el('p',(event.status==='accepted'?'Superseded ':'Proposed change to ')+r.messageId+' ['+r.start+', '+r.end+'): “'+r.quote+'”',item,'tip')
 }
 for(const a of report.staleAnswers||[])el('p','Needs review: '+decisionLabel(a.id)+' — '+a.reason,history,'tip')
}
function invalidateReply(){
 pendingReply=null;$('reply-preview').hidden=true;$('reply-error').textContent=''
}
for(const id of ['reply-text','reply-question','reply-mode','replace-clause','multiple-list']){
 const update=()=>{invalidateReply();updateGuidance();syncLeaveGuard()}
 $(id).addEventListener('input',update)
 if($(id).tagName==='SELECT')$(id).addEventListener('change',update)
}
$('preview-reply').onclick=()=>{
 invalidateReply()
 try{
  const p=BriefWorkflow.preview(session,$('reply-text').value,{
   mode:$('reply-mode').value,selections:selectedSentences(),clause:$('replace-clause').value?JSON.parse($('replace-clause').value):null,questionId:$('reply-question').value||null
  },held)
  pendingReply=p
  const box=$('reply-preview')
  box.replaceChildren();box.hidden=false
  el('h3','Review proposed change',box)
  const proposedNext=p.after.questions[0]
  const linked=p.before.questions.find(q=>q.id===p.event.question?.id)?.decision
  if(linked){
   const check=p.after.acceptanceReadiness.items.find(item=>item.id===linked.task)?.checks.find(c=>c.id===linked.check)
   const label=linked.check==='owner'?'Delivery owner':'Acceptance limits'
   el('p',linked.task+' · '+label+' · '+(check?.state==='pass'&&!p.event.question.unresolved?'Conflict cleared in this preview. Verify the replacement before accepting.':'Still needs review. Check the remaining evidence.'),box,'notice')
  }
  if(proposedNext)el('p','Next question if accepted · '+proposedNext.q,box,'next-question')
  for(const a of p.diff.superseded)el('p','Supersedes '+decisionLabel(a.id)+' from '+a.messageId+'. The earlier answer stays in history.',box,'notice')
  for(const a of p.diff.stale)el('p',(a.messageId===p.event.id?'Still unresolved: ':'Reopens: ')+decisionLabel(a.id)+' · '+a.messageId+'. '+a.reason,box,'notice')
  for(const r of p.event.replace)el('p','Supersede '+r.messageId+': “'+r.quote+'”',box)
  el('p','Added evidence: “'+p.event.text+'”',box)
  for(const c of p.diff.changes){
   const row=el('div','',box,'readiness-row');el('strong',c.id,row)
   el('p','Before: '+(c.before.join(' / ')||'Not detected'),row)
   el('p','After: '+(c.after.join(' / ')||'Not detected'),row)
  }
  if(!p.diff.changes.length)el('p','No detected requirement changes. Review the reply carefully.',box,'tip')
  el('p','Task groups: '+p.diff.added.length+' added, '+p.diff.removed.length+' held or removed.',box)
  for(const task of p.diff.readiness){
   const row=el('div','',box,'readiness-row')
   el('strong',task.id+' · '+(task.before?.state||'absent')+' → '+(task.after?.state||'absent'),row)
   for(const [attr,label] of [['owners','Input owner'],['criteria','Acceptance']]){
    const words=v=>v?.[attr].map(e=>e.quote+' ['+e.messageId+']').join(' / ')||'Decision needed'
    if(words(task.before)!==words(task.after))el('p',label+' · '+words(task.before)+' → '+words(task.after),row)
   }
  }
  const coverageBefore=p.before.acceptanceReadiness.summary,coverageAfter=p.after.acceptanceReadiness.summary
  el('p',coverageBefore.reviewLimited||coverageAfter.reviewLimited?'Coverage comparison withheld. Split the request into smaller scopes.':'Readiness checks met: '+coverageBefore.passed+'/'+coverageBefore.total+' → '+coverageAfter.passed+'/'+coverageAfter.total+'; blocked deliverable checks: '+coverageBefore.blocked+' → '+coverageAfter.blocked+'.',box)
  el('p','Blocking scope issues detected: '+Drafts.blockingIssueCount(p.before)+' → '+Drafts.blockingIssueCount(p.after)+' (may overlap with deliverable checks; not additive).',box)
  const activeIssues=new Map((p.before.scopeIntelligence?.issues||[]).map(i=>[i.kind+'|'+i.title,i]))
  const proposedIssues=new Map((p.after.scopeIntelligence?.issues||[]).map(i=>[i.kind+'|'+i.title,i]))
  for(const [key,issue] of activeIssues)if(!proposedIssues.has(key))el('p','Prior scope issue no longer detected: '+issue.title,box)
  for(const [key,issue] of proposedIssues)if(!activeIssues.has(key))el('p','New detected scope issue: '+issue.title,box)
  const comparison=Drafts.previewDelta(p.before,p.after)
  const compare=el('section','',box,'clarification-comparison')
  compare.setAttribute('aria-label','Generated checklist comparison')
  el('h3','Generated checklist · before and after',compare)
  el('p','Actual generated checklist items, not manual changes. Nothing is committed until you accept the client reply.',compare,'tip')
  const columns=el('div','',compare,'clarification-columns')
  for(const [title,rows,changed,label] of [['Current generated checklist',comparison.current,new Set(comparison.removed),'Removed or revised'],['Proposed generated checklist',comparison.proposed,new Set(comparison.added),'Added or revised']]){
   const column=el('div','',columns)
   el('strong',title,column)
   if(!rows.length)el('p','No confirmed builder tasks.',column)
   else{
    const list=el('ul','',column)
    for(const text of rows){
     const row=el('li','',list)
     el('span',text,row)
     el('small',changed.has(text)?label:'Unchanged',row,changed.has(text)?'clarification-delta':'clarification-unchanged')
    }
   }
  }
  const previewDraft=el('details','',box)
  el('summary','Compare complete checklist, open scope and constraints',previewDraft)
  const oldDraft=Drafts.make(p.before)[2],newDraft=Drafts.make(p.after)[2]
  el('h4','Before',previewDraft);el('pre',oldDraft,previewDraft,'workflow-pre')
  el('h4','After',previewDraft);el('pre',newDraft,previewDraft,'workflow-pre')
  el('p','Accept only if the reply and any selected replacements match what the client actually confirmed.',box,'tip')
  if(acceptanceRecords.length)el('p','Applying a changed scope retires prior acceptance observations into historical review evidence. They cannot verify the new scope.',box,'notice')
  if(acceptanceDrafts.size)el('p','Unrecorded acceptance inputs may be discarded if their scope changes. Record them before accepting if needed.',box,'notice')
  if(edited())el('p','Applying refreshes generated drafts. Current manual edits will be archived in the full export.',box,'tip')
  const actions=el('div','',box,'actions')
  const accept=el('button','Accept reply',actions,'primary'),reject=el('button','Reject reply',actions,'plain')
  accept.onclick=()=>applyReply(true);reject.onclick=()=>applyReply(false)
  box.focus();box.scrollIntoView({block:'start'})
 }catch(error){$('reply-error').textContent=error.message}
}
function archiveEdits(){
 if(edited()&&draftArchive.length>=24)throw Error('Manual draft archive is full. Export the review before making another revision.')
 if(edited())draftArchive.push(Drafts.titles.slice(1).map((n,i)=>n+'\n'+Drafts.section(i+1,drafts[i+1],originals[i+1])).join('\n\n'))
}
function applyReply(accept){
 if(!pendingReply)return
 if(accept&&acceptanceDrafts.size&&!confirm('Unrecorded acceptance inputs may be discarded if their scope changes. Continue?'))return
 const prior=session,archiveCount=draftArchive.length
 try{
  const next=BriefWorkflow.commit(session,pendingReply,accept)
  if(accept)archiveEdits()
  session=next
  if(accept&&!generate())throw Error('Could not apply this reply. The prior review is unchanged.')
  if(!accept)refreshWorkflow()
  clearComposer();syncLeaveGuard()
  if(accept)showOutcome('Reply accepted · '+report.tasks.length+' confirmed task groups')
  $('client-workflow').open=true
  $('reply-error').textContent=accept?'Reply accepted. Checklist, evidence and questions refreshed.':'Reply rejected. Original and active scope unchanged.'
  $('reply-text').focus()
 }catch(error){session=prior;draftArchive.length=archiveCount;$('reply-error').textContent=error.message}
}
$('undo-reply').onclick=()=>{
 if(acceptanceDrafts.size&&!confirm('Unrecorded acceptance inputs may be discarded if their scope changes. Continue?'))return
 const prior=session,archiveCount=draftArchive.length
 try{
  archiveEdits();session=BriefWorkflow.undo(session)
  if(!generate())throw Error('Could not undo. The prior review is unchanged.')
  invalidateReply();$('client-workflow').open=true
  showOutcome('Previous scope restored')
  $('reply-error').textContent='Last accepted reply undone. Earlier scope restored.'
  $('reply-text').focus()
 }catch(error){session=prior;draftArchive.length=archiveCount;$('reply-error').textContent=error.message}
}
function downloadFile(name,text,mime){
 const url=URL.createObjectURL(new Blob([text],{type:mime}));let a,requested=false
 try{a=el('a','',document.body);a.href=url;a.download=name;a.click();requested=true}
 finally{
  if(a)a.remove()
  if(requested)setTimeout(()=>URL.revokeObjectURL(url),30000)
  else URL.revokeObjectURL(url)
 }
}
// A protected backup uses the same validated JSON as the standard download.
// File format v1: magic, random salt (16), IV (12), ciphertext with GCM tag.
const lockMagic=new TextEncoder().encode('BRLOCK01')
function filePassword(saving){
 const dialog=$('file-lock'),pass=$('file-pass'),repeat=$('file-repeat')
 $('lock-title').textContent=saving?'Protect this review':'Unlock saved review'
 $('lock-help').textContent=saving?'Use at least 12 characters. Keep the password separately. It cannot be recovered. Only this download is protected.':'Enter the password you chose when saving this file.'
 $('lock-ok').textContent=saving?'Save protected file':'Unlock'
 $('repeat-box').hidden=!saving
 $('lock-error').textContent=''
 return new Promise(resolve=>{
  let result=null
  dialog.onclose=()=>{
   pass.value=repeat.value=''
   dialog.onclose=dialog.onkeydown=$('lock-ok').onclick=$('lock-cancel').onclick=null
   resolve(result)
  }
  $('lock-cancel').onclick=()=>dialog.close()
  $('lock-ok').onclick=()=>{
   if(saving&&pass.value.trim().length<12){$('lock-error').textContent='Enter at least 12 characters.';pass.focus();return}
   if(saving&&pass.value!==repeat.value){$('lock-error').textContent='The passwords differ. Enter the same password twice.';repeat.focus();return}
   result=pass.value;dialog.close()
  }
  dialog.onkeydown=e=>{
   if(e.key==='Enter'&&e.target.tagName==='INPUT'){
    e.preventDefault()
    if(saving&&e.target===pass)repeat.focus()
    else $('lock-ok').click()
   }
  }
  dialog.showModal();pass.focus()
 })
}
async function protectedReview(bytes,saving){
 if(!globalThis.crypto?.subtle)throw Error('Password protection requires HTTPS or localhost and Web Crypto.')
 const password=await filePassword(saving)
 if(password===null)return null
 const salt=saving?crypto.getRandomValues(new Uint8Array(16)):bytes.slice(8,24)
 const iv=saving?crypto.getRandomValues(new Uint8Array(12)):bytes.slice(24,36)
 const material=await crypto.subtle.importKey('raw',new TextEncoder().encode(password),'PBKDF2',false,['deriveKey'])
 const key=await crypto.subtle.deriveKey({name:'PBKDF2',hash:'SHA-256',iterations:600000,salt},material,{name:'AES-GCM',length:256},false,[saving?'encrypt':'decrypt'])
 const params={name:'AES-GCM',iv,additionalData:lockMagic}
 if(saving)return new Blob([lockMagic,salt,iv,await crypto.subtle.encrypt(params,key,bytes)])
 try{return new TextDecoder('utf-8',{fatal:true}).decode(await crypto.subtle.decrypt(params,key,bytes.slice(36)))}
 catch{throw Error('Unable to unlock this file. Check the password or select an intact backup.')}
}
async function saveReview(protect){
 if(!session)return
 fileError()
 if(acceptanceDrafts.size){
  // A failed save should take the user to the first unfinished observation,
  // even when it is hidden under filters, another tab or closed disclosures.
  render(0)
  if(filter!=='All'){filter='All';renderFindings(true)}
  const row=$('facts').querySelector('[data-unrecorded]')
  if(row){
   for(let node=row.parentElement;node;node=node.parentElement)if(node.tagName==='DETAILS')node.open=true
   const actual=row.querySelector('input'),proof=row.querySelector('textarea')
   const field=actual.value.trim()&&!proof.value.trim()?proof:actual
   field.focus({preventScroll:true});field.scrollIntoView({block:'center'})
  }
  fileError('Record or discard unrecorded acceptance inputs before saving your editable review.')
  return
 }
 const serialized=JSON.stringify({format:'briefready-review-v1',session,held:[...held],drafts,draftArchive,acceptanceRecords,acceptanceArchive,pendingText:$('reply-text').value,pendingChoice:pendingChoice()},null,2)
 if(new Blob([serialized]).size>BriefWorkflow.MAX_REVIEW_BYTES){fileError('Editable review exceeds the 2 MB restore limit. Save the full text to preserve the work, then reduce draft size.');return}
 if(protect){
  const saved=snapshot()
  try{
   const locked=await protectedReview(new TextEncoder().encode(serialized),true)
   if(!locked)return
   if(snapshot()!==saved)throw Error('The review changed. Save the current version again.')
   downloadFile('BriefReady-review.brlocked',locked,'application/octet-stream')
   exportedSnapshot=saved;syncLeaveGuard();note('Protected backup requested. Check your downloads before closing.')
  }catch(error){fileError(error.message||'Protected download failed. No plain file was generated.')}
  return
 }
 try{downloadFile('BriefReady-editable-review.json',serialized,'application/json')}catch{fileError('Could not download the editable review. Your workspace is unchanged.');return}
 exportedSnapshot=snapshot();syncLeaveGuard();note('Editable review download requested. Check that the file is saved before closing. Keep it private.')
}
$('save-session').onclick=$('save-session-editor').onclick=()=>saveReview(false)
$('protect-save').onclick=()=>saveReview(true)
$('load-session').onchange=async e=>{
 const file=e.target.files?.[0];e.target.value='';if(!file)return
 const sequence=++restoreSequence, before=snapshot()
 try{
  fileError()
  const locked=/\.brlocked$/i.test(file.name)
  if(file.size>BriefWorkflow.MAX_REVIEW_BYTES+(locked?52:0))throw Error('Review file is too large.')
  let contents
  if(locked){
   const bytes=new Uint8Array(await file.arrayBuffer())
   if(sequence!==restoreSequence)return
   if(bytes.length<=52||!lockMagic.every((v,i)=>bytes[i]===v))throw Error('Invalid protected review file.')
   contents=await protectedReview(bytes,false)
   if(contents===null)return
  }else contents=await file.text()
  if(sequence!==restoreSequence)return
  if(snapshot()!==before){fileError('Your workspace changed while reading the file. Nothing was replaced. Select the file again to restore it.');return}
  const data=JSON.parse(contents)
  if(data?.format!=='briefready-review-v1'||(data.pendingText!==undefined&&(typeof data.pendingText!=='string'||data.pendingText.length>3000))||!Array.isArray(data.drafts)||data.drafts.length!==4||!data.drafts.every(x=>typeof x==='string'&&x.length<=Drafts.MAX_DRAFT_LENGTH)||!Array.isArray(data.held)||data.held.length>140||!data.held.every(x=>typeof x==='string'&&x.length<=200)||!Array.isArray(data.draftArchive)||data.draftArchive.length>24||!data.draftArchive.every(x=>typeof x==='string'&&x.length<=BriefWorkflow.MAX_REVIEW_BYTES))throw Error('Invalid editable review file.')
  const importedRecords=data.acceptanceRecords??[]
  const next=BriefWorkflow.deserialize(JSON.stringify(data.session)),nextHeld=new Set(data.held)
  const restored=BriefWorkflow.audit(next,nextHeld)
  const records=AcceptanceTestPlanner.restoreRecords(restored.eff.text,restored.report.acceptanceReadiness,importedRecords)
  const active=new Set(records.map(r=>r.key))
  const priorArchive=AcceptanceTestPlanner.restoreArchive(data.acceptanceArchive??[])
  const archive=AcceptanceTestPlanner.restoreArchive([...priorArchive,...importedRecords.filter(r=>!active.has(r.key)).map(AcceptanceTestPlanner.archiveRecord)])
  if(records.length+archive.length>100)throw Error('Invalid acceptance observations: combined observation limit exceeded.')
  const prepared={view:restored,drafts:Drafts.makeCompact(restored.report),detail:Drafts.make(restored.report),states:RequirementLifecycle.project(restored.report,restored.eff.text)}
  if(data.pendingChoice!==undefined&&(data.pendingChoice===null||typeof data.pendingChoice!=='object'||Array.isArray(data.pendingChoice)))throw Error('Invalid saved reply selection.')
  const choice={...(data.pendingChoice||{question:'',clause:'',mode:'append'})}
  if(choice.mode==='multiple'){
   const available=new Set(BriefWorkflow.clauses(restored.eff).map(item=>JSON.stringify(item)))
   if(!Array.isArray(choice.selections)||choice.selections.some(item=>!available.delete(JSON.stringify(item))))throw Error('Invalid saved sentence selection.')
  }
  if(!['append','pages','clause','multiple'].includes(choice.mode)||typeof choice.question!=='string'||typeof choice.clause!=='string'||
   choice.question.length>200||/[\u0000-\u001f\u007f]/u.test(choice.question)||
   choice.clause&&(choice.mode!=='clause'||!BriefWorkflow.clauses(restored.eff).some(c=>JSON.stringify(c)===choice.clause)))throw Error('Invalid saved reply selection.')
  const retired=choice.question&&!restored.report.questions.some(q=>q.id===choice.question)
  if(retired)choice.question=''
  if((raw.value.trim()||session)&&!confirm('Open this saved review and replace the current workspace?'))return
  if($('handoff-dialog').open)$('handoff-dialog').close()
  if($('manual-copy').open)$('manual-copy').close()
  clearComposer();acceptanceRecords=records;acceptanceArchive=archive;acceptanceDrafts.clear();session=next;held=nextHeld;raw.value=next.original;raw.readOnly=false;draftArchive=data.draftArchive;filter='All'
  if(!generate(prepared))throw Error('Could not restore review.')
  const drift=data.drafts.some((draft,i)=>draft!==originals[i])
  drafts=data.drafts.slice();$('reply-text').value=data.pendingText||'';invalidateReply();render(0)
  $('reply-mode').value=choice.mode;$('reply-question').value=choice.question;$('replace-clause').value=choice.clause
  if(choice.mode==='multiple'){
   const selected=new Set(choice.selections.map(item=>JSON.stringify(item)))
   for(const input of $('multiple-list').querySelectorAll('input'))input.checked=selected.has(input.value)
  }
  updateGuidance();$('client-workflow').open=!!data.pendingText;syncLeaveGuard();note(retired||next.events.some(e=>e.historicalDecision)?'Editable review restored. Some older decision links are no longer eligible; review the history and pending reply.':drift?'Editable review restored. Saved drafts differ from regenerated scope; review findings before sharing.':'Editable review restored.')
 }catch(error){if(sequence===restoreSequence)fileError(error.message||'The selected file could not be restored.')}
}

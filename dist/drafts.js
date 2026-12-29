'use strict'
// Pure text creation is shared by the editor, clipboard, download and print.
const Drafts = (() => {
 const titles=['Findings','Brief','Checklist','Questions']
 const MAX_DRAFT_LENGTH=262144
 const label=f=>f.id+(f.field?' · '+f.field:'')
 const unique=list=>[...new Set(list)]
 const block=(title,rows)=>rows.length?title+'\n'+rows.join('\n'):''
 const combine=parts=>parts.filter(Boolean).join('\n\n')
 const quote=f=>f.evidence?.quote||f.quote
 const provenance=f=>(f.evidence?.messageId&&f.evidence.messageId!=='original'?' ['+f.evidence.messageId+']':'')+(f.evidence?.partlySuperseded?' [partly superseded]':'')
 const bullet=f=>'- '+label(f)+' — “'+quote(f)+'”'+provenance(f)
 const citation=e=>e.evidence?.messageId?' ['+e.evidence.messageId+':'+e.evidence.start+'–'+e.evidence.end+']':''
 const sourceQuote=e=>'“'+quote(e)+'”'+provenance(e)
 const blockingIssueCount=r=>(r.scopeIntelligence?.issues||[]).filter(i=>i.blocking===true).length
 const verbs=Object.freeze({'Custom page':'Build',Website:'Build',App:'Build',Dashboard:'Create',Booking:'Implement',Store:'Set up',Design:'Design',Documentation:'Prepare',Menu:'Include',Gallery:'Include',Blog:'Add',Login:'Implement',Payments:'Support',Chat:'Add',Export:'Support',Filters:'Include',Search:'Add',Map:'Include',Profile:'Include',Notifications:'Set up',Reviews:'Display','Data migration':'Deliver','Data pipeline':'Build','Contact form':'Implement'})
 function scopeItems(r,required=r.facts.filter(f=>f.kind==='Required'),constraints=r.facts.filter(f=>f.kind==='Constraint')){
  return r.tasks.flatMap(id=>{
   if(id==='User action')return unique(required.filter(f=>f.id===id).map(f=>f.quote))
   const values=unique(required.filter(f=>f.id===id).map(f=>f.field||f.quote))
   const count=['Website','App','Design'].includes(id)&&constraints.find(f=>f.id==='Pages'&&(f.scope===id||!f.scope&&id==='Website')&&(!f.quantity||f.quantity.operator==='exact'))
   if(!Object.prototype.hasOwnProperty.call(verbs,id))return id+' — '+values.join(', ')
   const label=id==='Website'&&/\b(?:redesign|revamp|rebuild)\b/i.test(r.requestAction||'')?r.requestAction:verbs[id]
   const countPhrase=count?.quote?.match(/\b(?:\d+|one|two|three|four|five|six|seven|eight|nine|ten|zero|single)[ -]pages?\b/i)?.[0]
   const quantity=count?' ('+(countPhrase||count.quote).replace(/[- ]page$/i,' pages').replace(/-pages$/i,' pages')+')':''
   if(id==='Website'&&values.length===1&&/^(?:web\s?site|site)$/i.test(values[0]))return label+' the website'+quantity
   if(values.length===1&&r.facts.some(f=>f.id==='Task dependency'&&f.quote===values[0]))return verbs[id]+' '+id.toLowerCase()+' after its prerequisite is available'
   if(id==='Payments'){
    // Retain every quote in the findings while naming guest checkout once.
    if(values.some(v=>/^guest check[ -]?out(?: only)?$/i.test(v))){
     const generic=values.findIndex(v=>/^check[ -]?out$/i.test(v))
     if(generic!==-1)values.splice(generic,1)
    }
    const conditions=constraints.filter(f=>f.id==='Payment suspension')
    if(conditions.length)return label+' '+values.join(', ')+' — '+conditions.map(f=>f.quote).join(' / ')
   }
   if(id==='Chat'&&r.facts.some(f=>f.id==='Chat exception'&&f.kind==='Constraint')){
    return 'Add '+values.join(', ')+' — apply account restrictions in Chat exception'
   }
   if(id==='Export'&&values.every(x=>/\b(?:can|may|allow|allowed to)\b.*\bexport\b/i.test(x)))return 'Apply export permissions — '+values.join(' / ')
   if(id==='Booking'&&values.length===1){
    if(/ (?:page|calendar|form)$/i.test(values[0]))return 'Build the '+values[0]
    return 'Support '+values[0]
   }
   if(id==='Contact form'&&values.length===1)return 'Implement the '+values[0]
   if(id==='Dashboard'&&values.length===1)return 'Create the '+values[0]
   if(id==='App'&&values.length===1)return 'Build the '+values[0]+quantity
   if(id==='Blog'&&values.length===1)return 'Add the '+values[0]
   const value=values.join(', ')
   return label+' '+value+quantity
  })
 }
 function previewDelta(current,proposed){
  const before=unique(scopeItems(current).map(item=>'[ ] '+item)),after=unique(scopeItems(proposed).map(item=>'[ ] '+item))
  const b=new Set(before),a=new Set(after)
  return {current:before,proposed:after,added:after.filter(x=>!b.has(x)),removed:before.filter(x=>!a.has(x)),unchanged:before.filter(x=>a.has(x))}
 }
 function make(r) {
  // Index facts once; preserve original order within each category.
  const factsByKind=new Map()
  for(const fact of r.facts){
   if(!factsByKind.has(fact.kind))factsByKind.set(fact.kind,[])
   factsByKind.get(fact.kind).push(fact)
  }
  const ofKind=kind=>factsByKind.get(kind)||[]
  const required=ofKind('Required')
  const open=ofKind('Unclear')
  const scope=scopeItems(r,required,ofKind('Constraint'))
  const exclusions=block('Exclusions',ofKind('Excluded').map(bullet))
  const constraints=block('Constraints and decisions',unique(ofKind('Constraint').map(f=>f.id==='Pages'&&f.scope?'- Pages · '+f.scope+' — “'+quote(f)+'”'+provenance(f):bullet(f))))
  const owners=block('Responsibilities',ofKind('Owner').map(bullet))
  const unclear=block('Unclear · To be confirmed',open.map(f=>'- '+label(f)+(f.held?' (held for review)':f.conflict?' (conflicting)':'')+' — “'+quote(f)+'”'+provenance(f)))
  const missing=block('Missing decisions',r.gaps.map(g=>'- '+g+' — To be confirmed'))
  // Explain readiness without inventing a probability or a confirmed decision.
  const blockers=[...r.questions,...(r.blockedQuestions||[])].filter(q=>q.w>=9)
  const acceptance=r.acceptanceReadiness||(!Array.isArray(r.readiness)?r.readiness:null)
  const readiness=block('Execution readiness',[
   '- Status: '+(acceptance?.summary.reviewLimited?'Readiness assessment withheld. Split the request into smaller scopes before committing work.':blockers.length||blockingIssueCount(r)||acceptance?.summary.blocked||r.conflicts?.length?'Blocked by critical decisions':!scope.length?'Scope not established':r.questions.length?'Clarification needed':'No detected blockers'),
   '- Confirmed task groups: '+scope.length,
   '- Critical decisions: '+blockers.length+'; total open eligible questions: '+r.questions.length,
   ...blockers.map(q=>'- Resolve '+q.id+': '+q.q),
   ...(r.blockedQuestions||[]).map(q=>'- Waiting question: '+q.q+' — first resolve '+q.blockedBy.join(', '))
  ])
  const assessment=acceptance?block('Explainable acceptance readiness',[
   ...acceptance.summary.reviewLimited?[]:[
   '- Deliverable checks met: '+acceptance.summary.passed+'/'+acceptance.summary.total+(acceptance.summary.percent===null?' (no detected deliverables)':' · '+acceptance.summary.percent+'% coverage'),
   '- '+acceptance.summary.blocked+' blocked deliverable checks; '+acceptance.summary.open+' open deliverable checks'],
   '- Blocking scope issues detected: '+blockingIssueCount(r)+'; classifier conflict records: '+(r.conflicts?.length||0)+' (these may overlap with each other and the deliverable checks; not additive).',
   '- '+acceptance.rubric.interpretation,
   ...(acceptance.inputResponsibilities?.entries||[]).map(e=>'- Input responsibility (not delivery accountability): '+sourceQuote(e)),
   ...(acceptance.inputResponsibilities?.state==='missing'?['- Input responsibility: missing; confirm who supplies the required inputs.']:acceptance.inputResponsibilities?.state==='partial'?['- Input responsibility: some inputs stated, remaining assets or suppliers need clarification.']:[]),
   ...acceptance.items.flatMap(item=>[
    '- '+item.label+' — '+item.status.replaceAll('-',' ')+' ('+item.checks.filter(c=>c.state==='pass').length+'/'+item.checks.length+' checks met)',
    ...item.checks.map(c=>'  - '+c.id+': '+c.state+' · '+c.reason+(c.evidence.length?' Evidence: '+c.evidence.map(sourceQuote).join('; '):'')),
    ...item.criteria.map(c=>'  - Acceptance criterion ('+c.state+', '+(c.testable?'testable wording':'needs measurable pass condition')+'): '+sourceQuote(c))
   ]),
   ...acceptance.unmappedCriteria.map(c=>'- Acceptance criterion requiring a deliverable: '+sourceQuote(c))
  ]):''
  const dependencies=block('Execution prerequisites',[
   ...ofKind('Constraint').filter(f=>f.id==='Approval dependency').map(f=>'- Approval prerequisite — “'+f.quote+'” (source character '+(f.at+1)+'); resolve approval authority before the conditional action.'),
   ...(r.dependencies||[]).map(d=>'- Blocked task: '+d.task+' — depends on “'+d.prerequisite+'” (source character '+(d.at+1)+').')
  ])
  const deliveryDetails=block(acceptance?'Recorded input and acceptance wording (not approval or executed tests)':'Deliverable readiness',(Array.isArray(r.readiness)?r.readiness:[]).map(x=>'- '+x.id+' ('+x.state+'): input owner '+(x.owners.map(e=>e.quote+' ['+e.messageId+':'+e.start+'–'+e.end+']').join(' / ')||'to confirm')+'; acceptance '+(x.criteria.map(e=>e.quote+' ['+e.messageId+':'+e.start+'–'+e.end+']').join(' / ')||'to confirm')))
  const recordedAnswers=block('Recorded client replies',(r.answers||[]).map(a=>'- '+a.id+' — “'+a.text+'” ['+a.messageId+']'+(a.recognized?'':' · recorded by reviewer, check interpretation')))
  const stale=block('Answers needing confirmation',(r.staleAnswers||[]).map(a=>'- Needs review · '+a.id+' ['+a.messageId+'] — '+a.reason))
  const decisions=block('Resolve before committing affected work',blockers.filter(q=>q.decision).map(q=>'- '+q.q))
  const conflicts=block('Conflicts requiring reconciliation',(r.conflicts||[]).map(c=>'- '+c.type+(c.affected.length?' · affected '+c.affected.join(', '):'')+' — '+c.evidence.map(e=>'“'+(e.evidence?.quote||e.quote)+'”' +citation(e)).join(' versus ')))
  const scopeIssues=block('Evidence-backed scope issues',(r.scopeIntelligence?.issues||[]).flatMap(issue=>[
   '- '+issue.title+' · '+(issue.blocking?'Blocked':'Review required')+' — '+issue.detail,
   ...issue.evidence.map(e=>'  - Evidence: “'+quote(e)+'”'+citation(e)),
   ...(issue.question?['  - Ask: '+issue.question]:[])
  ]))
  const brief=combine([
   block('Confirmed requirements',scope.length?scope.map(s=>'- '+s):['No agreed builder tasks identified.']),
   'Client review requested: Please confirm the scope and exclusions and resolve any open decisions. This draft does not establish client approval.',
   readiness,decisions,assessment,dependencies,conflicts,scopeIssues,deliveryDetails,recordedAnswers,stale,constraints,owners,exclusions,unclear,missing
  ])
  const pending=open.filter(f=>!['Timing','Quality','Review wording','Check input'].includes(f.id))
  const checklist=combine([
   scope.length?scope.map(s=>'[ ] '+s).join('\n'):'No clear builder tasks yet.',
   exclusions,block('On hold · To be confirmed',unique(pending.map(f=>f.conflictReason?'- '+label(f)+' — resolve '+f.conflictReason.toLowerCase():bullet(f)))),decisions,conflicts,scopeIssues,deliveryDetails,owners,constraints
  ])
  const questions=r.questions.map((item,i)=>(i+1)+'. '+item.q).join('\n')||'No outstanding questions detected.'
  const drafts=['',brief,checklist,questions]
  if(drafts.some(text=>text.length>MAX_DRAFT_LENGTH))throw Error('This request is too dense to produce a safely editable review. Split it into shorter requests or reduce repeated/conflicting rules. Your previous review is unchanged.')
  return drafts
 }
 // Concise client-facing output: keep exact source facts and actionable
 // decisions, but put per-check reasoning and audit history in the detail view.
 // No assumption, inference, or user-edited text is promoted to confirmed scope.
 function compactParts(r){
  const facts=r.facts||[],questions=r.questions||[],waiting=r.blockedQuestions||[]
  const assessment=r.acceptanceReadiness||(!Array.isArray(r.readiness)?r.readiness:null)
  const scope=unique(scopeItems(r)),seen=new Set()
  const key=e=>quote(e)+'\0'+provenance(e)
  const evidence=e=>{const k=key(e);if(seen.has(k))return '';seen.add(k);return sourceQuote(e)}
  const cited=list=>unique(list.map(evidence).filter(Boolean)).join(' / ')
  const factRows=items=>items.flatMap(f=>{const q=evidence(f);return q?['- '+label(f)+' — '+q]:[]})
  const excluded=factRows(facts.filter(f=>f.kind==='Excluded'))
  const issues=[]
  for(const i of r.scopeIntelligence?.issues||[]){
   const refs=cited(i.evidence||[])
   issues.push('- '+i.title+(i.blocking?' (blocked)':' (review)')+(refs?' — '+refs:''))
  }
  for(const c of r.conflicts||[]){
   const refs=cited(c.evidence||[])
   // Same exact source conflict is already named by scoped intelligence.
   if(refs)issues.push('- '+c.type+(c.affected?.length?' ('+c.affected.join(', ')+')':'')+' — '+refs)
  }
  const hold=unique([...(r.scopeIntelligence?.blockedTasks||[]),...(r.graph?.blockedTasks||[]),...facts.filter(f=>f.held).map(label)])
  const readinessBlocked=(assessment?.items||[]).filter(i=>i.status==='blocked'&&!hold.includes(i.label)).map(i=>i.label)
  const constraints=factRows(facts.filter(f=>f.kind==='Constraint'||f.kind==='Owner'))
  const unresolved=factRows(facts.filter(f=>f.kind==='Unclear'))
  const asked=new Set([...questions,...waiting].map(q=>q.id))
  const critical=unique([...questions,...waiting].filter(q=>q.w>=9).map(q=>waiting.includes(q)?q.q+' (after '+q.blockedBy.join(', ')+')':q.q))
  const open=unique([...critical,...questions.map(q=>q.q),...waiting.map(q=>q.q+' (after '+q.blockedBy.join(', ')+')'),...(r.gaps||[]).filter(g=>!asked.has(g)).map(g=>'Confirm '+g.toLowerCase()+'.')])
  const shortlist=open.slice(0,Math.max(5,critical.length))
  const stale=unique((r.staleAnswers||[]).map(a=>'- Needs review · '+a.id+' — '+a.reason))
  const briefQuestions=shortlist.map(q=>'- '+q).concat(open.length>shortlist.length?['- '+(open.length-shortlist.length)+' more '+(open.length-shortlist.length===1?'decision':'decisions')+'. See the client handoff for the full list.']:[])
  const limited=!!(r.limited||assessment?.summary?.reviewLimited)
  const status=limited?'Analysis limited — split the request before committing work.':hold.length||readinessBlocked.length||questions.some(q=>q.w>=9)||waiting.some(q=>q.w>=9)||blockingIssueCount(r)||r.conflicts?.length?'Blocked by critical decisions':!scope.length?'Scope not established':open.length||unresolved.length?'Clarification needed':'No detected blockers — still requires client approval.'
  return {scope,excluded,issues,hold,readinessBlocked,constraints,unresolved,open,briefQuestions,stale,status,limited}
 }
 function makeCompact(r){
  const p=compactParts(r)
  const brief=combine([
   'Draft for client review — not approval or authorization to start work.',
   block('Confirmed requirements',p.scope.length?p.scope.map(s=>'- '+s):['- No clear tasks yet.']),
   'Status: '+p.status,
   block('Exclusions',p.excluded),
   block('Resolve before proceeding',p.issues.concat(p.hold.map(x=>'- '+x+' (on hold)'),p.readinessBlocked.map(x=>'- '+x+' — check what must be agreed or done first.'))),
   block('Requirements and responsibilities',p.constraints),
   block('Needs clarification',p.unresolved),
   block('Reopened decisions',p.stale),
   block('Open decisions',p.briefQuestions)
  ])
  const checklist=combine([
   p.scope.length?p.scope.map(s=>'[ ] '+s).join('\n'):'No clear tasks yet.',
   p.limited?'This request is too complex to review fully. Split it before agreeing to work.':'',
   block('On hold · To be confirmed',p.hold.map(x=>'- '+x+' (on hold)').concat(p.issues,p.readinessBlocked.map(x=>'- '+x+' — check what must be agreed or done first.'),p.unresolved)),
   block('Exclusions',p.excluded),
   block('Requirements and responsibilities',p.constraints),
   block('Reopened decisions',p.stale),
   block('Resolve before proceeding',unique([...(r.questions||[]),...(r.blockedQuestions||[])].filter(q=>q.w>=9).map(q=>'- '+q.q)))
  ])
  const questions=(r.questions||[]).map((item,i)=>(i+1)+'. '+item.q).join('\n')||'No outstanding questions detected.'
  const result=['',brief,checklist,questions]
  if(result.some(x=>x.length>MAX_DRAFT_LENGTH))throw Error('This request is too dense to produce a safely editable review. Split it into shorter requests.')
  return result
 }
 // Advisory commercial stages are derived from the same reviewed evidence as
 // per-deliverable coverage. They do not establish prices, granted approval
 // or the results of tests on completed work.
 function commercialReadiness(r){
  const assessment=r?.acceptanceReadiness,items=assessment?.items||[],totals=assessment?.summary
  const definitions=[
   ['quote','Before quoting','Confirm price, dates, scope boundaries and revision limits with the client. A budget is not a quoted price.'],
   ['start','Before starting work','Obtain explicit approval and confirm the stated prerequisites and owners before starting work.'],
   ['delivery','Before verifying delivery','Documented conditions are not test results. Verify the actual work against the client-agreed conditions.']
  ]
  function stage(def,reasons,withheld){
   const uniqueReasons=[...new Map(reasons.map(x=>[x.label+'\0'+x.reason,x])).values()].sort((a,b)=>Number(b.state==='blocked')-Number(a.state==='blocked'))
   return {id:def[0],label:def[1],status:withheld?'withheld':uniqueReasons.some(x=>x.state==='blocked')?'blocked':uniqueReasons.length?'needs-decision':'review-required',reasons:uniqueReasons,caveat:def[2]}
  }
  if(!totals||totals.reviewLimited||totals.invalidEvidence||!items.length||r.limited){
   const reason=totals?.reviewLimited||r?.limited?'Analysis is limited. Split the request and review again.':totals?.invalidEvidence?'Some evidence could not be verified. Review the original request.':'No detected deliverable to assess.'
   return definitions.map(d=>stage(d,[{label:'Assessment',state:'open',reason,evidence:[]}],true))
  }
  const names={scope:'scope',criteria:'acceptance wording',testability:'measurable pass conditions',owner:'delivery accountability',dependencies:'prerequisites'}
  const collect=(ids,onlyBlocked=[])=>items.flatMap(item=>item.checks.filter(c=>ids.includes(c.id)&&c.state!=='pass'&&(!onlyBlocked.includes(c.id)||c.state==='blocked'||c.conflictEvidence?.length)).map(c=>({label:item.label+' — '+names[c.id],reason:c.reason,state:c.state==='blocked'||c.conflictEvidence?.length?'blocked':'open',evidence:c.conflictEvidence?.length?c.conflictEvidence:c.evidence||[]})))
  const facts=r.facts||[],questions=[...(r.questions||[]),...(r.blockedQuestions||[])]
  const isTerm=q=>/^(?:Budget|Deadline|Timing|Launch date|Launch schedule|Pages|Page counts|Revision limits)(?: ·|$)/i.test(q.id)
  function questionReason(q){
   const matches=facts.filter(f=>(f.id===q.id||q.id==='Deadline'&&f.id==='Timing')&&(f.kind==='Unclear'||f.conflict))
   const evidence=q.decision?.evidence||matches
   return {label:q.id,reason:q.q,state:q.w>=9?'blocked':'open',evidence}
  }
  const commercial=questions.filter(isTerm).map(questionReason)
  const otherScope=facts.filter(f=>f.kind==='Unclear'&&f.id!=='Responsibility'&&f.id!=='Acceptance'&&!items.some(i=>i.id===f.id)&&!questions.some(q=>q.id===f.id&&isTerm(q))).map(f=>({label:f.id,state:f.conflict||f.dependency||f.held?'blocked':'open',reason:'Review unresolved wording: “'+f.quote+'”.',evidence:[f]}))
  const input=assessment.inputResponsibilities
  const inputs=input&&['missing','partial'].includes(input.state)?[{label:'Required input responsibility',state:'open',reason:input.state==='missing'?'Confirm who supplies required materials.':'Confirm the remaining inputs or suppliers.',evidence:input.entries||[]}]:[]
  const quote=[...collect(['scope','criteria'],['criteria']),...commercial,...otherScope]
  const start=[...collect(['scope','criteria','testability','owner','dependencies']),...commercial,...otherScope,...inputs,...questions.filter(q=>q.w>=9&&!isTerm(q)&&!q.decision).map(questionReason)]
  const delivery=collect(['scope','criteria','testability','dependencies'])
  return [stage(definitions[0],quote,false),stage(definitions[1],start,false),stage(definitions[2],delivery,false)]
 }
 // A current-scope handoff is intentionally separate from internal history,
 // archived edits, pending replies and the full original request.
 function clientHandoff(r){
  const p=compactParts(r)
  return combine([
   'Client confirmation requested — draft only, not approval or authorization to start work.',
   p.limited?'Assessment limited. Review smaller, complete scopes before agreeing to a quote.':'Please confirm the scope and outstanding decisions before agreeing to a quote.',
   block('Requested scope (subject to confirmation)',p.scope.length?p.scope.map(s=>'- '+s):['- No clear tasks identified.']),
   block('Excluded from scope',p.excluded.length?p.excluded:['- No explicit exclusions detected; confirm boundaries.']),
   block('Resolve before proceeding',p.issues.concat(p.hold.map(x=>'- '+x+' (on hold)'),p.readinessBlocked.map(x=>'- '+x+' — check what must be agreed or done first.'))),
   block('Recorded constraints and responsibilities',p.constraints),
   block('Unresolved wording and held scope',p.unresolved),
   block('Reopened decisions',p.stale),
   block('Open decisions',p.open.length?p.open.map(q=>'- '+q):['- No outstanding question detected; confirm scope before work.']),
   'Agree scope, price, dates, owners and measurable acceptance conditions before committing.'
  ])
 }
 // Preserve line structure because a new line can introduce a task.
 const splitLines=text=>text.split(/\r\n|[\r\n\u2028\u2029\u0085\v\f]/)
 const lineKey=line=>line.trim().replace(/[ \t]+/g,' ')
 const normalized=text=>splitLines(text).map(lineKey).join('\n')
 function changed(a,b){return normalized(a)!==normalized(b)}
 function section(i,text,original){
  if(!changed(text,original))return text
  const note='Edited draft · To be confirmed with the client'
  // In a changed draft, never export a new checklist line as source-backed.
  const remaining=new Map()
  for(const key of splitLines(original).map(lineKey)){
   remaining.set(key,(remaining.get(key)||0)+1)
  }
  const lines=splitLines(text).map(line=>{
   const key=lineKey(line)
   const count=remaining.get(key)
   if(count){
    remaining.set(key,count-1)
    return line
   }
   if(i===2&&line.trim())return 'To be confirmed · '+line.trim()
   if(i===1&&line.trim()&&!/^\s*(?:To be confirmed|Unclear)/i.test(line))return 'User edit · To be confirmed · '+line
   return line
  })
  return note+'\n'+lines.join('\n')
 }
 function full(source,drafts,originals){
  return combine(['Original request\n'+source,...titles.slice(1).map((title,n)=>title+'\n'+section(n+1,drafts[n+1],originals[n+1]))])
 }
 function shortlist(text,original){
  const selected=splitLines(text).filter(s=>s.trim()).slice(0,5).join('\n')
  return changed(text,original)?section(3,selected,''):selected
 }
 function redactExport(text){
  // Match only from the start of a local-part character run; an interior
  // word boundary would repeatedly rescan malformed punctuation-heavy text.
 return text
 // Conventional environment variable names are matched as complete keys;
 // redact only the assigned value, keeping adjacent configuration fields.
 .replace(/(?<![\w-])(["']?)(N8N_API_KEY|N8N_ENCRYPTION_KEY|AWS_ACCESS_KEY_ID|AWS_SECRET_ACCESS_KEY|AWS_SESSION_TOKEN|OPENAI_API_KEY|ANTHROPIC_API_KEY|GOOGLE_API_KEY|GITHUB_TOKEN|GH_TOKEN|VERCEL_TOKEN|STRIPE_SECRET_KEY)\1([ \t]*[:=][ \t]*)("(?:\\[^\r\n]|[^"\\\r\n])*"|'(?:\\[^\r\n]|[^'\\\r\n])*'|[^\s,;'"{}\[\]]+)/g,(_,q,key,sep,value)=>q+key+q+sep+(/["']/.test(value[0])?value[0]+'[SECRET REDACTED]'+value[0]:'[SECRET REDACTED]'))
 // International numbers with explicit country prefix, including spaced groups.
 .replace(/(?<![\w+])\+(?:\d[ .()-]?){7,14}\d(?!\d)/g,'[PHONE REDACTED]')
 // Userinfo is confined to the authority, before the final @. Apply
 // before e-mail recognition so that the destination host is retained.
 .replace(/\b(https?:\/\/)[^/\s?#<>"']+@/gi,'$1[USERINFO REDACTED]@')
 .replace(/-----BEGIN (?:[A-Z0-9]+ )*PRIVATE KEY-----[\s\S]*?(?:-----END (?:[A-Z0-9]+ )*PRIVATE KEY-----|$)/g,'[PRIVATE KEY REDACTED]').replace(/(?<![A-Z0-9._%+-])([.%+-]*)[A-Z0-9_][A-Z0-9._%+-]*@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi,'$1[EMAIL REDACTED]')
 .replace(/\b(?:sk-[A-Za-z0-9_-]{16,}|gh[pousr]_[A-Za-z0-9]{20,}|AKIA[A-Z0-9]{16})\b/g,'[TOKEN REDACTED]')
 .replace(/\beyJ[A-Za-z0-9_-]{5,}\.[A-Za-z0-9_-]{5,}\.[A-Za-z0-9_-]{5,}\b/g,'[JWT REDACTED]')
 .replace(/\b(?:postgres(?:ql)?|mysql|mongodb(?:\+srv)?|redis):\/\/[^\s<>"']+/gi,'[CONNECTION STRING REDACTED]')
 // Quoted keys appear in pasted JSON/configuration. Mask the entire quoted
 // value, including escaped quotes, without consuming sibling fields.
 .replace(/(["'])(password|passphrase|api[_ -]?key|secret|client[_ -]?secret|access[_ -]?token|refresh[_ -]?token|authorization)\1([ \t]*:[ \t]*)("(?:\\[^\r\n]|[^"\\\r\n])*"|'(?:\\[^\r\n]|[^'\\\r\n])*')/gi,(_,q,key,sep,value)=>q+key+q+sep+value[0]+'[SECRET REDACTED]'+value[0])
 .replace(/\bauthorization([ \t]*:[ \t]*)(basic|bearer)[ \t]+[^\s]+/gi,'Authorization$1$2 [TOKEN REDACTED]')
 .replace(/\bBearer[ \t]+[A-Za-z0-9._~+\/-]{12,}={0,2}/gi,'Bearer [TOKEN REDACTED]')
 .replace(/\b(password|passphrase|api[_ -]?key|secret|client[_ -]?secret|access[_ -]?token|refresh[_ -]?token)([ \t]*[:=][ \t]*)(?:"[^"\r\n]*"|'[^'\r\n]*'|[^\r\n\u2028\u2029]+)/gi,'$1$2[SECRET REDACTED]');
}
 return {titles,MAX_DRAFT_LENGTH,label,make,makeCompact,previewDelta,blockingIssueCount,section,full,changed,shortlist,redactExport,clientHandoff,commercialReadiness}
})()
if(typeof module!=='undefined')module.exports=Drafts

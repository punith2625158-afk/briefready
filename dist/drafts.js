'use strict'
// Pure text creation is shared by the editor, clipboard, download and print.
const Drafts = (() => {
 const titles=['Findings','Brief','Checklist','Questions']
 const label=f=>f.id+(f.field?' · '+f.field:'')
 const unique=list=>[...new Set(list)]
 const block=(title,rows)=>rows.length?title+'\n'+rows.join('\n'):''
 const combine=parts=>parts.filter(Boolean).join('\n\n')
 const bullet=f=>'- '+label(f)+' — “'+f.quote+'”'
 const verbs=Object.freeze({'Custom page':'Build',Website:'Build',App:'Build',Dashboard:'Create',Booking:'Implement',Store:'Set up',Design:'Design',Documentation:'Prepare',Menu:'Include',Gallery:'Include',Blog:'Add',Login:'Implement',Payments:'Support',Chat:'Add',Export:'Support',Filters:'Include',Search:'Add',Map:'Include',Profile:'Include',Notifications:'Set up',Reviews:'Display','Data migration':'Deliver','Data pipeline':'Build','Contact form':'Implement'})
 function scopeItems(r,required=r.facts.filter(f=>f.kind==='Required'),constraints=r.facts.filter(f=>f.kind==='Constraint')){
  return r.tasks.flatMap(id=>{
   if(id==='User action')return unique(required.filter(f=>f.id===id).map(f=>f.quote))
   const values=unique(required.filter(f=>f.id===id).map(f=>f.field||f.quote))
   const count=id==='Website'&&constraints.find(f=>f.id==='Pages')
   if(!Object.prototype.hasOwnProperty.call(verbs,id))return id+' — '+values.join(', ')
   const label=id==='Website'&&/\b(?:redesign|revamp|rebuild)\b/i.test(r.requestAction||'')?r.requestAction:verbs[id]
   const quantity=count?' ('+count.quote.replace(/[- ]page$/i,' pages')+')':''
   if(id==='Website'&&values.length===1&&/^(?:web\s?site|site)$/i.test(values[0]))return label+' the website'+quantity
   if(id==='Booking'&&values.length===1){
    if(/ (?:page|calendar|form)$/i.test(values[0]))return 'Build the '+values[0]
    return 'Support '+values[0]
   }
   if(id==='Contact form'&&values.length===1)return 'Implement the '+values[0]
   if(id==='Dashboard'&&values.length===1)return 'Create the '+values[0]
   if(id==='App'&&values.length===1)return 'Build the '+values[0]
   if(id==='Blog'&&values.length===1)return 'Add the '+values[0]
   const value=values.join(', ')
   return label+' '+value+quantity
  })
 }
 // Compare actual generated checklist wording, not just task IDs or counts.
 // Manual edits never enter this preview as source-backed requirements.
 function previewDelta(current,proposed){
  const before=unique(scopeItems(current).map(item=>'[ ] '+item))
  const after=unique(scopeItems(proposed).map(item=>'[ ] '+item))
  const b=new Set(before),a=new Set(after)
  const relevant=new Set(['Pages','Launch date','Launch schedule','Timing','Deadline','Budget','Acceptance','Approval dependency','Content delivery'])
  function constraintMap(report){
   const groups=new Map()
   for(const f of report.facts){
    if(f.kind!=='Constraint'&&!(f.kind==='Unclear'&&relevant.has(f.id)))continue
    const key=label(f)
    if(!groups.has(key))groups.set(key,[])
    const rows=groups.get(key)
    const row={at:f.at,quote:f.quote,kind:f.kind,conflict:!!f.conflict,held:!!f.held}
    if(!rows.some(e=>e.quote===row.quote&&e.kind===row.kind&&e.conflict===row.conflict&&e.held===row.held))rows.push(row)
   }
   return groups
  }
  const old=constraintMap(current),next=constraintMap(proposed)
  const signature=rows=>JSON.stringify(rows.map(e=>[e.kind,e.quote,e.conflict,e.held]).sort((a,b)=>JSON.stringify(a).localeCompare(JSON.stringify(b))))
  const constraints=[]
  for(const key of new Set([...old.keys(),...next.keys()])){
   const before=old.get(key)||[],after=next.get(key)||[]
   if(signature(before)!==signature(after))constraints.push({label:key,before,after})
  }
  return {current:before,proposed:after,added:after.filter(line=>!b.has(line)),removed:before.filter(line=>!a.has(line)),unchanged:before.filter(line=>a.has(line)),constraints}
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
  const constraints=block('Constraints and decisions',ofKind('Constraint').map(bullet))
  const owners=block('Responsibilities',ofKind('Owner').map(bullet))
  const unclear=block('Unclear · To be confirmed',open.map(f=>'- '+label(f)+(f.held?' (held for review)':f.conflict?' (conflicting)':'')+' — “'+f.quote+'”'))
  const missing=block('Missing decisions',r.gaps.map(g=>'- '+g+' — To be confirmed'))
  // Explain readiness without inventing a probability or a confirmed decision.
  const blockers=r.questions.filter(q=>q.w>=9)
  const readiness=r.readiness?block('Execution readiness · Explainable acceptance readiness',[
   '- Status: '+(blockers.length||r.readiness.summary.blocked?'Blocked by critical decisions':r.questions.length?'Clarification needed':!r.readiness.summary.total?'Scope not established':'No detected blockers'),
   ...blockers.map(q=>'- Resolve '+q.id+': '+q.q),
   '- Checks met: '+r.readiness.summary.passed+'/'+r.readiness.summary.total+(r.readiness.summary.percent===null?' (no detected deliverables)':' · '+r.readiness.summary.percent+'% coverage'),
   '- '+r.readiness.summary.blocked+' blocked checks; '+r.readiness.summary.open+' open checks; '+r.questions.length+' detected questions',
   '- '+r.readiness.rubric.interpretation,
   ...(r.readiness.inputResponsibilities?.entries||[]).map(e=>'- Input responsibility (not delivery accountability): “'+e.quote+'”'),
   ...(r.readiness.inputResponsibilities?.state==='missing'?['- Input responsibility: missing; confirm who supplies the required inputs.']:r.readiness.inputResponsibilities?.state==='partial'?['- Input responsibility: some inputs are stated; remaining assets or suppliers still need confirmation.']:[]),
   ...r.readiness.items.flatMap(item=>[
    '- '+item.label+' — '+item.status.replaceAll('-',' ')+' ('+item.checks.filter(c=>c.state==='pass').length+'/'+item.checks.length+' checks met)',
    ...item.checks.map(c=>'  - '+c.id+': '+c.state+' · '+c.reason+(c.evidence.length?' Evidence: '+c.evidence.map(e=>'“'+e.quote+'”').join('; '):'')),
    ...item.criteria.map(c=>'  - Acceptance criterion ('+c.state+', '+(c.testable?'testable wording':'needs measurable pass condition')+'): “'+c.quote+'”')
   ]),
   ...r.readiness.unmappedCriteria.map(c=>'- Acceptance criterion requiring a deliverable: “'+c.quote+'”')
  ]):block('Execution readiness',[
   '- Status: '+(!scope.length?'Scope not established':blockers.length?'Blocked by critical decisions':r.questions.length?'Clarification needed':'No detected blockers'),
   '- Confirmed task groups: '+scope.length,
   '- Critical decisions: '+blockers.length+'; total open questions: '+r.questions.length,
   ...blockers.map(q=>'- Resolve '+q.id+': '+q.q)
  ])
  const dependencies=block('Execution prerequisites',[
   ...ofKind('Constraint').filter(f=>f.id==='Approval dependency').map(f=>'- Approval prerequisite — “'+f.quote+'” (source character '+(f.at+1)+'); resolve approval authority before the conditional action.'),
   ...(r.dependencies||[]).map(d=>'- Blocked task: '+d.task+' — depends on “'+d.prerequisite+'” (source character '+(d.at+1)+').')
  ])
  const scopeIssues=block('Scope conflicts and risks',(r.scopeIntelligence?.issues||[]).flatMap(item=>[
   '- '+item.title+' · '+(item.blocking?'Blocked':'Review required')+' — '+item.detail,
   ...item.evidence.map(e=>'  - Evidence: “'+e.quote+'” (review source character '+(e.at+1)+')'),
   ...(item.question?['  - Ask: '+item.question]:[])
  ]))
  const brief=combine([
   block('Confirmed requirements',scope.length?scope.map(s=>'- '+s):['No agreed builder tasks identified.']),
   readiness,scopeIssues,dependencies,constraints,owners,exclusions,unclear,missing
  ])
  const pending=open.filter(f=>!['Timing','Quality','Review wording','Check input'].includes(f.id))
  const checklist=combine([
   scope.length?scope.map(s=>'[ ] '+s).join('\n'):'No clear builder tasks yet.',
   exclusions,block('On hold · To be confirmed',pending.map(bullet)),owners,constraints
  ])
  const questions=r.questions.map((item,i)=>(i+1)+'. '+item.q).join('\n')||'No outstanding questions detected.'
  return ['',brief,checklist,questions]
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
 return text.replace(/-----BEGIN (?:[A-Z0-9]+ )*PRIVATE KEY-----[\s\S]*?(?:-----END (?:[A-Z0-9]+ )*PRIVATE KEY-----|$)/g,'[PRIVATE KEY REDACTED]').replace(/\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi,'[EMAIL REDACTED]')
 .replace(/\b(?:sk-[A-Za-z0-9_-]{16,}|gh[pousr]_[A-Za-z0-9]{20,}|AKIA[A-Z0-9]{16})\b/g,'[TOKEN REDACTED]')
 .replace(/\beyJ[A-Za-z0-9_-]{5,}\.[A-Za-z0-9_-]{5,}\.[A-Za-z0-9_-]{5,}\b/g,'[JWT REDACTED]')
 .replace(/\b(?:postgres(?:ql)?|mysql|mongodb(?:\+srv)?|redis):\/\/[^\s<>"']+/gi,'[CONNECTION STRING REDACTED]')
 .replace(/\bauthorization([ \t]*:[ \t]*)(basic|bearer)[ \t]+[^\s]+/gi,'Authorization$1$2 [TOKEN REDACTED]')
 .replace(/\bBearer[ \t]+[A-Za-z0-9._~+\/-]{12,}={0,2}/gi,'Bearer [TOKEN REDACTED]')
 .replace(/\b(password|passphrase|api[_ -]?key|secret|access[_ -]?token)([ \t]*[:=][ \t]*)(?:"[^"\r\n]*"|'[^'\r\n]*'|[^\r\n\u2028\u2029]+)/gi,'$1$2[SECRET REDACTED]');
}
 return {titles,label,make,previewDelta,section,full,changed,shortlist,redactExport}
})()
if(typeof module!=='undefined')module.exports=Drafts

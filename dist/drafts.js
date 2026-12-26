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
  const waiting=new Set(r.graph?.waiting||[])
  const scope=r.tasks.filter(id=>!waiting.has(id)).flatMap(id=>{
   if(id==='Export'&&required.some(f=>f.id===id&&f.permission))return unique(required.filter(f=>f.id===id).map(f=>'Enforce permission — “'+f.quote+'”'))
   if(id==='Guest checkout')return 'Support guest checkout'
   if(id==='Order tracking')return 'Implement order tracking'
   if(id==='User action')return unique(required.filter(f=>f.id===id).map(f=>f.quote))
   const values=unique(required.filter(f=>f.id===id).map(f=>f.decided?f.id.toLowerCase():f.field||f.quote))
   const count=id==='Website'&&ofKind('Constraint').find(f=>f.id==='Pages')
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
  const exclusions=block('Exclusions',ofKind('Excluded').map(bullet))
  const constraints=block('Constraints and decisions',ofKind('Constraint').map(bullet))
  const superseded=block('Superseded by client decision',ofKind('Superseded').map(bullet))
  const owners=block('Responsibilities',ofKind('Owner').map(bullet))
  const unclear=block('Unclear · To be confirmed',open.map(f=>'- '+label(f)+(f.held?' (held for review)':f.conflict?' (conflicting)':'')+' — “'+f.quote+'”'))
  const missing=block('Missing decisions',r.gaps.map(g=>'- '+g+' — To be confirmed'))
  // Explain readiness without inventing a probability or a confirmed decision.
  const blockers=r.questions.filter(q=>q.w>=9)
  const history=block('Client decisions and notes',(r.answers||[]).map(d=>
   '- '+d.id+' · '+d.action+(d.inactive?' (inactive after scope change)':'')+' — '+d.answer+
   (d.quote?' · “'+d.quote+'” at character '+(d.at+1):' · '+d.question)))
  const readiness=block('Execution readiness',[
   '- Status: '+(r.readiness?.status||(!scope.length?'Scope not established':blockers.length?'Blocked by critical decisions':r.questions.length?'Clarification needed':'No detected blockers')),
   ...(r.readiness?.reasons||[]).map(reason=>'- '+reason),
   '- Confirmed task groups: '+scope.length,
   '- Critical decisions: '+blockers.length+'; total open questions: '+r.questions.length,
   ...blockers.map(q=>'- Resolve '+q.id+': '+q.q)
  ])
  const dependencies=block('Execution prerequisites',[
   ...ofKind('Constraint').filter(f=>f.id==='Approval dependency').map(f=>'- Approval prerequisite — “'+f.quote+'” (source character '+(f.at+1)+'); resolve approval authority before the conditional action.'),
   ...(r.dependencies||[]).map(d=>'- Blocked task: '+d.task+' — depends on “'+d.prerequisite+'” (source character '+(d.at+1)+').')
  ])
  const plan=block('Delivery sequence',(r.delivery?.stages.length>1?r.delivery.stages:[]).map((group,i)=>
   (i+1)+'. '+group.join(' · ')))
  const needs=block('Waiting for prerequisite confirmation',[...waiting].map(id=>'- '+id))
  const checks=block('Suggested acceptance checks · Client review required',(r.delivery?.tests||[]).map(t=>
   '- '+t.id+' · '+t.text+' (source character '+(t.at+1)+(t.decided?', recorded decision':'')+')'))
  const brief=combine([
   block('Confirmed requirements',scope.length?scope.map(s=>'- '+s):['No agreed builder tasks identified.']),
   readiness,history,superseded,dependencies,needs,plan,constraints,owners,exclusions,unclear,missing,checks
  ])
  const pending=open.filter(f=>!waiting.has(f.id)&&!['Timing','Quality','Review wording','Check input'].includes(f.id))
  const checklist=combine([
   scope.length?scope.map(s=>'[ ] '+s).join('\n'):'No clear builder tasks yet.',
   needs,plan,exclusions,block('On hold · To be confirmed',pending.map(bullet)),owners,constraints,history,superseded,checks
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
 return {titles,label,make,section,full,changed,shortlist,redactExport}
})()
if(typeof module!=='undefined')module.exports=Drafts

'use strict'
// Pure text creation is shared by the editor, clipboard, download and print.
const Drafts = (() => {
 const titles=['Findings','Brief','Checklist','Questions']
 const label=f=>f.id+(f.field?' · '+f.field:'')
 const unique=list=>[...new Set(list)]
 const block=(title,rows)=>rows.length?title+'\n'+rows.join('\n'):''
 const combine=parts=>parts.filter(Boolean).join('\n\n')
 const bullet=f=>'- '+label(f)+' — “'+f.quote+'”'
 function make(r) {
  const ofKind=kind=>r.facts.filter(f=>f.kind===kind)
  const required=ofKind('Required')
  const open=ofKind('Unclear')
  const verbs={'Custom page':'Build',Website:'Build',App:'Build',Dashboard:'Create',Booking:'Implement',Store:'Set up',Design:'Design',Documentation:'Prepare',Menu:'Include',Gallery:'Include',Blog:'Add',Login:'Implement',Payments:'Support',Chat:'Add',Export:'Support',Filters:'Include',Search:'Add',Map:'Include',Profile:'Include',Notifications:'Set up',Reviews:'Display','Data migration':'Deliver','Data pipeline':'Build','Contact form':'Implement'}
  const scope=r.tasks.map(id=>{
   const values=unique(required.filter(f=>f.id===id).map(f=>f.field||f.quote))
   const count=id==='Website'&&ofKind('Constraint').find(f=>f.id==='Pages')
   if(!verbs[id])return id+' — '+values.join(', ')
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
  const owners=block('Responsibilities',ofKind('Owner').map(bullet))
  const unclear=block('Unclear · To be confirmed',open.map(f=>'- '+label(f)+(f.held?' (held for review)':f.conflict?' (conflicting)':'')+' — “'+f.quote+'”'))
  const missing=block('Missing decisions',r.gaps.map(g=>'- '+g+' — To be confirmed'))
  // Explain readiness without inventing a probability or a confirmed decision.
  const blockers=r.questions.filter(q=>q.w>=9)
  const readiness=block('Execution readiness',[
   '- Status: '+(!scope.length?'Scope not established':blockers.length?'Blocked by critical decisions':r.questions.length?'Clarification needed':'No detected blockers'),
   '- Confirmed task groups: '+scope.length,
   '- Critical decisions: '+blockers.length+'; total open questions: '+r.questions.length,
   ...blockers.map(q=>'- Resolve '+q.id+': '+q.q)
  ])
  const dependencies=block('Execution prerequisites',ofKind('Constraint').filter(f=>f.id==='Approval dependency').map(f=>'- Approval prerequisite — “'+f.quote+'” (source character '+(f.at+1)+'); resolve approval authority before the conditional action.'))
  const brief=combine([
   block('Confirmed requirements',scope.length?scope.map(s=>'- '+s):['No agreed builder tasks identified.']),
   readiness,dependencies,constraints,owners,exclusions,unclear,missing
  ])
  const pending=open.filter(f=>!['Timing','Quality','Review wording','Check input'].includes(f.id))
  const checklist=combine([
   scope.length?scope.map(s=>'[ ] '+s).join('\n'):'No clear builder tasks yet.',
   exclusions,block('On hold · To be confirmed',pending.map(bullet)),owners,constraints
  ])
  const questions=r.questions.map((item,i)=>(i+1)+'. '+item.q).join('\n')||'No outstanding questions detected.'
  return ['',brief,checklist,questions]
 }
 function changed(a,b){return a.trim().replace(/\s+/g,' ')!==b.trim().replace(/\s+/g,' ')}
 function section(i,text,original){
  if(!changed(text,original))return text
  const note='Edited draft · To be confirmed with the client'
  // In a changed draft, never export a new checklist line as source-backed.
  const known=new Set(original.split('\n').map(line=>line.trim()))
  const lines=text.split('\n').map(line=>{
   if(known.has(line.trim()))return line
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
  const selected=text.split('\n').filter(s=>s.trim()).slice(0,5).join('\n')
  return changed(text,original)?section(3,selected,''):selected
 }
 return {titles,label,make,section,full,changed,shortlist}
})()
if(typeof module!=='undefined')module.exports=Drafts

'use strict'
// The UI treats pasted replies as text, never executable markup or instructions.
const ClientClarificationUI = (() => {
 function add(parent,tag,text,id){
  const node=document.createElement(tag)
  if(id)node.id=id
  if(text!==undefined)node.textContent=text
  parent.append(node)
  return node
 }
 function button(parent,text,handler,cls){
  const node=add(parent,'button',text)
  node.type='button'
  if(cls)node.className=cls
  node.onclick=handler
  return node
 }
 function mount(root,ctx,previous=null){
  root.replaceChildren()
  const details=add(root,'details')
  details.className='clarification-details'
  details.open=!!previous?.open||ctx.state.decisions.length>0
  const summary=add(details,'summary','Resolve client questions · '+ctx.state.decisions.length+' reviewed')
  add(details,'p','Record the actual client response after you receive it. Preview its effect before confirming. Original wording and previous decisions remain traceable.').className='tip'
  const questionLabel=add(details,'label','Clarification topic')
  questionLabel.htmlFor='clarification-question'
  const question=add(details,'select',undefined,'clarification-question')
  for(const q of ctx.report.questions){
   const option=add(question,'option',q.q);option.value=q.q
  }
  const other=add(question,'option','Other client-confirmed change')
  other.value='Other client-confirmed change'
  if(previous?.question&&[...question.options].some(o=>o.value===previous.question))question.value=previous.question
  const replyLabel=add(details,'label','Client reply')
  replyLabel.htmlFor='clarification-reply'
  const reply=add(details,'textarea',undefined,'clarification-reply')
  reply.maxLength=2000;reply.autocomplete='off';reply.spellcheck=false
  reply.placeholder='Paste the client’s actual agreed words, not your assumption.'
  reply.value=previous?.reply||''
  const hint=add(details,'p','A bare “yes” or “no” may not resolve a rule-based finding. Ask the client for the agreed requirement in full.')
  hint.className='tip'
  const changes=add(details,'details')
  changes.className='clarification-changes'
  add(changes,'summary','Explicitly supersede earlier wording')
  add(changes,'p','Only select clauses the client explicitly replaced. Unselected text stays in scope, including conflicts.').className='tip'
  const clauseList=add(changes,'div')
  clauseList.className='clarification-clauses'
  const inputs=[]
  const previouslySelected=new Set(previous?.selected||[])
  for(const clause of ClientClarification.clauses(ctx.state)){
   const label=add(clauseList,'label')
   label.className='clarification-choice'
   const box=add(label,'input')
   box.type='checkbox'
   box.checked=previouslySelected.has(clause.start+':'+clause.end)
   add(label,'span',clause.quote)
   inputs.push({box,clause})
  }
  changes.open=inputs.some(x=>x.box.checked)
  const controls=add(details,'div');controls.className='actions clarification-actions'
  const notice=add(details,'p');notice.className='clarification-notice';notice.setAttribute('role','status')
  const view=add(details,'div');view.className='clarification-preview';view.hidden=true
  let active=null
  function selected(){return inputs.filter(x=>x.box.checked).map(x=>x.clause)}
  function getDraft(){return {open:details.open,question:question.value,reply:reply.value,selected:selected().map(c=>c.start+':'+c.end)}}
  function pending(){
   const keys=selected().map(c=>c.start+':'+c.end)
   return reply.value||keys.length?JSON.stringify([reply.value,keys,question.value]):''
  }
  function invalidate(){
   active=null
   view.hidden=true
   view.replaceChildren()
   notice.textContent=''
  }
  function changed(){invalidate();ctx.onChange()}
  question.onchange=changed;reply.oninput=changed
  inputs.forEach(({box})=>box.onchange=changed)
  const previewButton=button(controls,'Preview reply',()=>{
   invalidate()
   try{
    const candidate=ClientClarification.preview(ctx.state,{question:question.value,reply:reply.value,supersede:selected()})
    const revised=ctx.analyze(candidate.state.effective)
    if(revised.limited)throw new Error('This revised review is too dense. Shorten the reply or split the decision.')
    active={candidate,revised}
    view.hidden=false
    const heading=add(view,'h3','Not applied · Preview of changes');heading.tabIndex=-1
    const decision=candidate.state.decisions.at(-1)
    add(view,'p',ctx.report.questions.length+' → '+revised.questions.length+' detected open questions; '+ctx.report.tasks.length+' → '+revised.tasks.length+' task groups.')
    if(ctx.report.readiness&&revised.readiness){
     const before=ctx.report.readiness.summary,after=revised.readiness.summary
     add(view,'p','Readiness checks met: '+before.passed+'/'+before.total+' → '+after.passed+'/'+after.total+'; blocked checks: '+before.blocked+' → '+after.blocked+'.')
    }
    const checklist=Drafts.previewDelta(ctx.report,revised)
    const comparison=add(view,'section')
    comparison.className='clarification-comparison'
    comparison.setAttribute('aria-label','Generated checklist comparison')
    add(comparison,'h3','Generated checklist · before and after')
    add(comparison,'p','These are actual generated confirmed checklist items, not your manual edits. The current checklist stays unchanged until you apply.').className='tip'
    const columns=add(comparison,'div');columns.className='clarification-columns'
    for(const [title,rows,changed,changedLabel] of [['Current generated checklist',checklist.current,new Set(checklist.removed),'Removed or revised'],['Proposed generated checklist',checklist.proposed,new Set(checklist.added),'Added or revised']]){
     const column=add(columns,'div')
     add(column,'strong',title)
     if(!rows.length)add(column,'p','No confirmed builder tasks.')
     else{
      const list=add(column,'ul')
      for(const text of rows){
       const row=add(list,'li')
       add(row,'span',text)
       const status=add(row,'small',changed.has(text)?changedLabel:'Unchanged')
       status.className=changed.has(text)?'clarification-delta':'clarification-unchanged'
      }
     }
    }
    if(checklist.constraints.length){
     add(comparison,'h3','Changed constraints and decisions')
     for(const item of checklist.constraints){
      const row=add(comparison,'div');row.className='clarification-constraint'
      add(row,'strong',item.label)
      const before=add(row,'p','Current: '+(item.before.length?item.before.map(e=>e.kind+' — “'+e.quote+'”').join('; '):'No stated constraint'))
      const after=add(row,'p','Proposed: '+(item.after.length?item.after.map(e=>e.kind+' — “'+e.quote+'”').join('; '):'No stated constraint'))
     }
    }else add(comparison,'p','No explicit constraint changes detected.')
    const currentIssues=new Map((ctx.report.scopeIntelligence?.issues||[]).map(i=>[i.kind+'|'+i.title,i]))
    const nextIssues=new Map((revised.scopeIntelligence?.issues||[]).map(i=>[i.kind+'|'+i.title,i]))
    for(const [key,issue] of currentIssues)if(!nextIssues.has(key))add(view,'p','Prior scope issue no longer detected: '+issue.title)
    for(const [key,issue] of nextIssues)if(!currentIssues.has(key))add(view,'p','New detected scope issue: '+issue.title)
    const before=new Set(ctx.report.questions.map(q=>q.q))
    const after=new Set(revised.questions.map(q=>q.q))
    const disappeared=[...before].filter(q=>!after.has(q))
    const added=[...after].filter(q=>!before.has(q))
    if(disappeared.length){
     add(view,'b','Questions no longer detected')
     const list=add(view,'ul');for(const q of disappeared)add(list,'li',q)
    }
    if(added.length){
     add(view,'b','New questions detected')
     const list=add(view,'ul');for(const q of added)add(list,'li',q)
    }
    add(view,'p','A disappeared question is not proof of acceptance; inspect the source and remaining decisions.').className='tip'
    if(decision.removed.length){
     add(view,'b','Selected clauses to replace')
     const list=add(view,'ul');for(const c of decision.removed)add(list,'li',c.quote)
    }else add(view,'p','No prior clause will be removed. Conflicting instructions remain visible for review.')
    const proposed=add(view,'details');proposed.open=true
    add(proposed,'summary','Proposed active review source')
    add(proposed,'pre',candidate.state.effective)
    if(ctx.isEdited())add(view,'p','Applying regenerates the generated brief and checklist. You will be asked before replacing your manual edits. Undo restores the previous drafts.').className='notice'
    const confirmLabel=add(view,'label');confirmLabel.className='clarification-choice'
    const verified=add(confirmLabel,'input');verified.type='checkbox'
    add(confirmLabel,'span',"I verified these are the client's agreed words and changes.")
    const actions=add(view,'div');actions.className='actions clarification-actions'
    const apply=button(actions,'Apply reviewed reply',()=>{
     if(!verified.checked||!active)return
     try{
      if(ctx.apply(active.candidate,active.revised)){active=null;return}
      notice.textContent='The review is unchanged.'
     }catch(error){notice.textContent=error.message||'Unable to apply this reply safely.'}
    },'primary')
    apply.disabled=true
    verified.onchange=()=>{apply.disabled=!verified.checked}
    button(actions,'Cancel preview',()=>{invalidate();notice.textContent='Preview cancelled. No change was applied.';previewButton.focus()})
    heading.focus({preventScroll:true})
   }catch(error){notice.textContent=error.message||'Could not preview the reply safely.'}
  },'primary')
  if(ctx.state.decisions.length){
   const history=add(details,'section');history.className='clarification-history';history.setAttribute('aria-label','Reviewed decision history')
   add(history,'h3','Reviewed decisions')
   add(history,'p','The active review includes these recorded words. Original request remains unchanged.').className='tip'
   for(const decision of ctx.state.decisions){
    const item=add(history,'details')
    add(item,'summary','Decision '+decision.id+' · '+decision.question)
    add(item,'pre',decision.reply)
    if(decision.removed.length){
     add(item,'b','Replaced clauses')
     const list=add(item,'ul')
     for(const c of decision.removed)add(list,'li',c.quote)
    }
   }
   button(history,'Undo last decision',()=>{
    try{ctx.undo()}catch(error){notice.textContent=error.message||'Unable to undo.'}
   })
  }
  return {
   getDraft,pending,
   open(topic){
    details.open=true
    if(topic&&[...question.options].some(o=>o.value===topic)){question.value=topic;changed()}
    reply.focus()
   },
   focus(){details.open=true;summary.focus({preventScroll:true})}
  }
 }
 return Object.freeze({mount})
})()

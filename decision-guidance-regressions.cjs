'use strict'
const test=require('node:test'),assert=require('node:assert/strict')
const W=require('./dist/workflow.js'),Drafts=require('./dist/drafts.js')
const audit=source=>W.audit(W.create(source)).report
const owner='Build a website. Website owner: Alice. Website owner: Bob.'
const low='Dashboard acceptance: display at least 20 rows'
const high='Dashboard acceptance: display at most 10 rows'
const limits='Build a dashboard. '+low+'. '+high+'.'
const targeted=r=>r.questions.filter(q=>q.decision)

test('ask about incompatible limits first and keep only the conflicting lines out of confirmed constraints',()=>{
 const extra='Dashboard acceptance: display exactly 3 columns'
 const r=audit(limits+' '+extra+'.'),q=r.questions[0]
 assert.match(q.q,/Dashboard.*at least 20 rows.*at most 10 rows/)
 assert.deepEqual(q.decision.evidence.map(e=>e.evidence.quote),[low,high])
 assert.equal(r.questions.filter(q=>q.id==='Acceptance').length,0)
 assert.equal(r.facts.find(f=>f.quote===extra).kind,'Constraint')
 assert.equal(r.facts.find(f=>f.quote===low).kind,'Unclear')
 assert.equal(Drafts.make(r)[3].split('\n')[0],'1. '+q.q)
 assert.ok(Drafts.make(r)[2].includes(q.q))
 assert.equal(r.acceptanceReadiness.items[0].status,'blocked')
})
test('ask once about competing delivery assignments without copying client names',()=>{
 const r=audit(owner+' Website owner: ALICE.'),q=r.questions[0]
 assert.match(q.q,/Who .*website/i)
 assert.doesNotMatch(q.q,/Alice|Bob/i)
 assert.equal(targeted(r).length,1)
 assert.equal(r.facts.filter(f=>f.kind==='Owner').length,0)
 assert.ok(r.questions.some(x=>x.id==='Content owner'))
 assert.ok(!Drafts.make(r)[1].includes('Responsibilities\n- Responsibility'))
})
test('multiple independent decisions preserve the unrelated acceptance gap',()=>{
 const r=audit(limits+' Dashboard owner: Dev. Dashboard owner: Mia. Build a website.')
 assert.deepEqual(r.questions.slice(0,2).map(q=>q.decision.check),['criteria','owner'])
 assert.equal(new Set(r.questions.map(q=>q.id)).size,r.questions.length)
 const q=r.questions.find(q=>q.id==='Acceptance')
 assert.match(q.q,/Website/)
 assert.doesNotMatch(q.q,/Dashboard/)
})
test('existing direct scope conflicts still outrank delivery questions',()=>{
 const r=audit(owner+' Add login. Do not add login.')
 assert.equal(r.questions[0].id,'Login')
 assert.equal(targeted(r).length,1)
})
for(const input of [
 owner.replace('Bob','ALICE'),owner.replace('Website owner: Bob','Dashboard owner: Bob'),
 limits.replace('20 rows','5 rows'),limits.replace('10 rows','10 columns'),
 limits.replace('10 rows','20 rows'),limits.replace('10 rows','10 rows if requested'),
 'Build a dashboard. The client will supply images and text.'
])test('avoid false conflicts for '+input,()=>assert.equal(targeted(audit(input)).length,0))

test('exact corrections, stale replies, undo and restored sessions reflect current evidence',()=>{
 for(const [source,old,replacement] of [[owner,'Website owner: Bob','Website owner: Alice'],[limits,high,'Dashboard acceptance: display at most 30 rows']]){
  const session=W.create(source),view=W.audit(session),q=targeted(view.report)[0]
  const vague=W.preview(session,'Will check later.',{questionId:q.id})
  assert.equal(vague.after.staleAnswers.length,1)
  const clause=W.clauses(view.eff).find(c=>c.quote.replace(/\.$/,'')===old)
  assert.ok(clause)
  const p=W.preview(session,replacement,{mode:'clause',clause,questionId:q.id})
  assert.equal(targeted(p.after).length,0)
  assert.equal(targeted(W.audit(W.commit(session,p,false)).report).length,1)
  const accepted=W.commit(session,W.preview(session,replacement,{mode:'clause',clause,questionId:q.id}))
  const restored=W.deserialize(W.serialize(accepted))
  assert.equal(targeted(W.audit(restored).report).length,0)
  assert.equal(targeted(W.audit(W.undo(restored)).report)[0].id,q.id)
 }
})
test('source links follow a new conflict in an accepted reply',()=>{
 const s=W.create('Build a dashboard. '+low+'.')
 const q=targeted(W.preview(s,high+'.').after)[0]
 assert.deepEqual(q.decision.evidence.map(e=>e.evidence.messageId),['original','reply-1'])
})
test('withheld assessment never prints a zero score or all-clear',()=>{
 const r=audit('Build a website.')
 const a=r.acceptanceReadiness
 a.summary={...a.summary,reviewLimited:true,total:0,passed:0,open:0,percent:null}
 r.questions=[];r.blockedQuestions=[]
 const brief=Drafts.make(r)[1]
 assert.match(brief,/assessment withheld/i)
 assert.doesNotMatch(brief,/0\/0|no detected deliverables|No detected blockers/i)
})
test('different design deliverables can have different owners',()=>{
 const r=audit('Design a brochure and a poster. Brochure owner: Alice. Poster owner: Bob.')
 assert.equal(targeted(r).length,0)
 assert.equal(r.facts.filter(f=>f.kind==='Owner').length,2)
})
test('a correction needs supporting evidence in the reply, even when removing a clause eliminates a conflict',()=>{
 for(const [source,old,text] of [[limits,high,'Dashboard acceptance: TBD.'],[owner,'Website owner: Bob','I do not know.']]){
  const s=W.create(source),v=W.audit(s)
  const clause=W.clauses(v.eff).find(c=>c.quote.startsWith(old))
  const p=W.preview(s,text,{mode:'clause',clause,questionId:v.report.questions[0].id})
  assert.deepEqual(p.after.answers,[])
  assert.equal(p.after.staleAnswers.length,1)
  const restored=W.deserialize(W.serialize(W.commit(s,p)))
  assert.equal(W.audit(restored).report.staleAnswers.length,1)
 }
})

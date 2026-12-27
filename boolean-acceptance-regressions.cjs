'use strict'
const {test}=require('node:test'),assert=require('node:assert/strict')
const W=require('./dist/workflow.js'),D=require('./dist/drafts.js')
const cases=[
 {
  "name": "Opposed gallery criteria must block readiness",
  "s": "Add gallery. Gallery owner: Alice. We provide all content. Deliver by January 10, 2027. Gallery acceptance: display a confirmation message. Gallery acceptance: never display a confirmation message.",
  "id": "Gallery",
  "conflict": true
 },
 {
  "name": "Opposed receipt criteria must block readiness",
  "s": "Add a contact form. Contact form owner: Mira. Contact form acceptance: send a receipt. Contact form acceptance: do not send a receipt.",
  "id": "Contact form",
  "conflict": true
 },
 {
  "name": "Modal polarity requires clarification",
  "s": "Build a dashboard. Dashboard acceptance: must display a confirmation message. Dashboard acceptance: must not display a confirmation message.",
  "id": "Dashboard",
  "conflict": true
 },
 {
  "name": "Distinct results are not conflict",
  "s": "Build a dashboard. Dashboard acceptance: display a confirmation message. Dashboard acceptance: never display an error message.",
  "id": "Dashboard",
  "conflict": false
 },
 {
  "name": "Conditional distinct situations are not collapsed",
  "s": "Build a dashboard. Dashboard acceptance: display a confirmation message when successful. Dashboard acceptance: never display a confirmation message when failed.",
  "id": "Dashboard",
  "conflict": false
 },
 {
  "name": "Unrelated deliverable not conflated",
  "s": "Add a gallery. Add a dashboard. Gallery acceptance: display a confirmation message. Dashboard acceptance: never display a confirmation message.",
  "id": "Gallery",
  "conflict": false
 },
 {
  "name": "Repeated positive statement not conflict",
  "s": "Add a gallery. Gallery acceptance: display a confirmation message. Gallery acceptance: must display a confirmation message.",
  "id": "Gallery",
  "conflict": false
 }
]
const item=(report,id)=>report.acceptanceReadiness.items.find(i=>i.id===id)
const criteria=(report,id)=>item(report,id).checks.find(c=>c.id==='criteria')
for(const c of cases)test(c.name,()=>{
 const r=W.audit(W.create(c.s)).report,check=criteria(r,c.id)
 assert.equal(!!check.conflictEvidence,c.conflict)
 if(c.conflict){
  assert.equal(check.state,'blocked')
  assert.equal(item(r,c.id).status,'blocked')
  assert.equal(item(r,c.id).checks.find(c=>c.id==='testability').state,'open')
  assert.equal(check.conflictEvidence.length,2)
  assert.ok(check.conflictEvidence.every(e=>c.s.slice(e.at,e.at+e.quote.length)===e.quote))
  assert.ok(check.conflictEvidence.every(e=>r.facts.some(f=>f.id==='Acceptance'&&f.quote===e.quote&&f.kind==='Unclear'&&f.conflict)))
  assert.ok(r.questions.some(q=>q.decision?.task===c.id&&q.decision.check==='criteria'&&/which acceptance condition/.test(q.q)))
  assert.equal(D.commercialReadiness(r).find(x=>x.id==='delivery').status,'blocked')
 }
})
test('reviewed acceptance replacement clears conflict; undo retains original and restores blocker',()=>{
 const s=W.create(cases[0].s),before=W.audit(s),q=before.report.questions.find(q=>q.decision?.task==='Gallery')
 assert.equal(criteria(before.report,'Gallery').state,'blocked')
 const clause=W.clauses(before.eff).find(e=>e.quote.includes('never display'))
 assert.ok(clause)
 const p=W.preview(s,'Gallery acceptance: display a confirmation message.',{mode:'clause',clause,questionId:q.id})
 assert.equal(criteria(p.after,'Gallery').state,'pass')
 const accepted=W.commit(s,p)
 assert.equal(accepted.original,cases[0].s)
 assert.equal(criteria(W.audit(accepted).report,'Gallery').state,'pass')
 assert.equal(criteria(W.audit(W.undo(accepted)).report,'Gallery').state,'blocked')
})

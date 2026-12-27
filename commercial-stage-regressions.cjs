'use strict'
const test=require('node:test'),assert=require('node:assert/strict')
const W=require('./dist/workflow.js'),D=require('./dist/drafts.js')
const assess=source=>D.commercialReadiness(W.audit(W.create(source)).report)
const stages=rows=>Object.fromEntries(rows.map(s=>[s.id,s]))
const states=rows=>rows.map(s=>s.status)
const base='Build a dashboard showing sales and revenue. Use data from CSV files. Deliver by January 10, 2027.'
const gallery='Add gallery. Gallery owner: Alice. We provide all content. Deliver by January 10, 2027. Gallery acceptance: display at least 10 photos.'
test('quotation scope clear does not imply named implementation owner',()=>{
 const s=stages(assess(base+' Dashboard acceptance: display at least 10 rows.'))
 assert.equal(s.quote.status,'review-required')
 assert.equal(s.start.status,'needs-decision')
 assert.ok(s.start.reasons.some(x=>x.label.includes('accountability')))
 assert.equal(s.delivery.status,'review-required')
})
test('subjective acceptance wording is not a measurable delivery condition',()=>{
 const s=stages(assess(base+' Dashboard owner: Alice. Dashboard acceptance: looks professional.'))
 assert.equal(s.quote.status,'review-required')
 assert.equal(s.start.status,'needs-decision')
 assert.equal(s.delivery.status,'needs-decision')
 assert.ok(s.delivery.reasons.some(x=>x.label.includes('pass conditions')))
})
test('all detected checks met is never authorization or actual delivery verification',()=>{
 const s=assess(gallery)
 assert.deepEqual(states(s),['review-required','review-required','review-required'])
 assert.match(s[0].caveat,/price.*revision/i)
 assert.match(s[1].caveat,/approval/i)
 assert.match(s[2].caveat,/actual work/i)
})
test('external pending prerequisite blocks affected work and stage assessment',()=>{
 const s=stages(assess('Build a website. Add login. Login depends on security review. Add notifications. Notifications depend on login.'))
 assert.equal(s.start.status,'blocked')
 assert.ok(s.start.reasons.some(r=>r.evidence.some(e=>/security review/.test(e.quote))))
 assert.equal(s.quote.status,'blocked')
 assert.equal(s.delivery.status,'blocked')
})
test('contradictory price limits block quoting and starting, not measurable wording',()=>{
 const s=stages(assess(base+' Dashboard owner: Alice. Dashboard acceptance: display at least 10 rows. Budget must be at least ₹50,000. Budget cannot exceed ₹40,000.'))
 assert.equal(s.quote.status,'blocked')
 assert.equal(s.start.status,'blocked')
 assert.ok(s.quote.reasons.some(r=>r.label==='Budget'&&r.evidence.length>=2))
 assert.equal(s.delivery.status,'review-required')
})
test('owner dispute affects starting, not quote scope or documented acceptance criteria',()=>{
 const s=stages(assess(base+' Dashboard owner: Alice. Dashboard owner: Bob. Dashboard acceptance: display at least 10 rows.'))
 assert.equal(s.quote.status,'review-required')
 assert.equal(s.start.status,'blocked')
 assert.equal(s.delivery.status,'review-required')
})
test('unclear scope never reports review-required merely because stated checks pass',()=>{
 const s=stages(assess('Build a website.'))
 assert.equal(s.quote.status,'needs-decision')
 assert.equal(s.start.status,'needs-decision')
 assert.equal(s.delivery.status,'needs-decision')
})
test('no detected deliverable and truncated analysis withhold stage assessment',()=>{
 assert.deepEqual(states(assess('No payments.')),['withheld','withheld','withheld'])
 assert.deepEqual(states(D.commercialReadiness({limited:true})),['withheld','withheld','withheld'])
})
test('conflicting acceptance conditions block quote and delivery until reviewed correction and undo reopens',()=>{
 const original=base+' Dashboard owner: Alice. Dashboard acceptance: display at least 200 rows. Dashboard acceptance: display fewer than 200 rows.'
 const s=W.create(original),before=W.audit(s)
 assert.equal(stages(D.commercialReadiness(before.report)).quote.status,'blocked')
 assert.equal(stages(D.commercialReadiness(before.report)).delivery.status,'blocked')
 const clause=W.clauses(before.eff).find(c=>c.quote.includes('fewer than'))
 const next=W.commit(s,W.preview(s,'Dashboard acceptance: display fewer than 300 rows.',{mode:'clause',clause,questionId:before.report.questions[0].id}))
 assert.equal(stages(D.commercialReadiness(W.audit(next).report)).delivery.status,'review-required')
 assert.equal(stages(D.commercialReadiness(W.audit(W.undo(next)).report)).delivery.status,'blocked')
})
test('invalid evidence withholds rather than implying commercial readiness',()=>{
 const r=W.audit(W.create(gallery)).report
 r.acceptanceReadiness.summary.invalidEvidence=1
 const rows=D.commercialReadiness(r)
 assert.deepEqual(states(rows),['withheld','withheld','withheld'])
 assert.ok(rows.every(s=>s.reasons.some(x=>/evidence could not be verified/.test(x.reason))))
})

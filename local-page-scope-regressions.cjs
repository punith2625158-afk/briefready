'use strict'
const test=require('node:test'),assert=require('node:assert/strict')
const W=require('./dist/workflow'),D=require('./dist/drafts')
const audit=s=>W.audit(W.create(s)).report
const pageFacts=r=>r.facts.filter(f=>f.id==='Pages')
test('adjacent quantity attaches to website rather than an independent app',()=>{
 const s='Build a three-page website and a mobile app.',r=audit(s)
 assert.ok(pageFacts(r).some(f=>f.kind==='Constraint'&&f.scope==='Website'&&f.quantity?.value===3&&f.evidence.quote==='three-page website'))
 assert.ok(!r.questions.some(q=>q.q.includes('unassigned page counts')))
 assert.ok(D.make(r)[1].includes('Build the website (three pages)'))
})
test('two quantities on explicitly named different deliverables stay independent',()=>{
 const r=audit('Build a three-page website and a five-page brochure.')
 assert.deepEqual(pageFacts(r).map(f=>[f.scope,f.quantity.value,f.kind]),[['Website',3,'Constraint'],['Design',5,'Constraint']])
 assert.ok(!r.conflicts.some(c=>c.type==='Page counts'))
})
test('a deliverable immediately before with + quantity is local and evidence backed',()=>{
 const s='Build a three-page website and a mobile app with five pages.',r=audit(s)
 assert.ok(pageFacts(r).some(f=>f.scope==='App'&&f.quantity.value===5&&f.evidence.quote==='mobile app with five pages'))
 assert.ok(pageFacts(r).some(f=>f.scope==='Website'&&f.quantity.value===3))
 for(const f of pageFacts(r))assert.equal(s.slice(f.evidence.start,f.evidence.end),f.evidence.quote)
})
test('unassigned follow-up remains ambiguous with two deliverables',()=>{
 const r=audit('Build a website and an app. Create three pages.')
 assert.ok(pageFacts(r).some(f=>!f.scope&&f.kind==='Unclear'))
 assert.ok(r.questions.some(q=>q.q.includes('unassigned page counts')))
})
test('contradictory same-deliverable local counts still conflict and conditional language stays uncertain',()=>{
 const r=audit('Build a three-page website and a mobile app. Build a five-page website.')
 assert.ok(r.conflicts.some(c=>c.type==='Page counts'&&c.affected.includes('Website')))
 const q=audit('Build a website and an app. Maybe add a five-page brochure.')
 assert.ok(!pageFacts(q).some(f=>f.scope==='Design'&&f.kind==='Constraint'))
})
test('mixed bounded phrases stay uncertain instead of moving a bound to another deliverable',()=>{
 const r=audit('Build a three-page website and a mobile app with at least five pages.')
 assert.ok(!pageFacts(r).some(f=>f.scope==='Website'&&f.quantity?.operator==='at least'))
 assert.ok(r.questions.some(q=>q.q.includes('unassigned page counts')))
})

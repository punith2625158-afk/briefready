'use strict'
const {test}=require('node:test')
const assert=require('node:assert/strict')
const inspect=require('./dist/integrated-review.js')
const C=require('./dist/clarification.js')
const Drafts=require('./dist/drafts.js')
const source='Build a three-page website. Launch date must be January 4, 2027. Launch requires approved page copy from Priya. Priya will deliver approved page copy January 8, 2027.'
const reply='Build a five-page website. Launch date must be January 10, 2027. Each page must have a unique title.'
const grounded=(review,text)=>{
 const evidence=[
  ...review.facts,
  ...(review.scopeIntelligence.issues||[]).flatMap(i=>i.evidence),
  ...review.readiness.items.flatMap(i=>i.checks.flatMap(c=>c.evidence))
 ]
 for(const e of evidence)assert.equal(text.slice(e.at,e.at+e.quote.length),e.quote,e.quote)
}
test('one integrated judge flow clears a schedule contradiction without assuming receipt, increases acceptance coverage, and preserves original',()=>{
 const state=C.create(source),initial=inspect(source)
 assert.ok(initial.scopeIntelligence.issues.some(i=>i.kind==='schedule-conflict'))
 const proposed=C.preview(state,{question:'Confirm scope and release date',reply,supersede:C.clauses(state).slice(0,2)})
 assert.equal(state.effective,source)
 const after=C.apply(state,proposed),report=inspect(after.effective)
 assert.equal(after.original,source)
 assert.ok(!report.scopeIntelligence.issues.some(i=>i.kind==='schedule-conflict'))
 assert.ok(report.scopeIntelligence.issues.some(i=>i.kind==='approval-pending'))
 assert.ok(report.readiness.summary.passed>initial.readiness.summary.passed)
 assert.ok(report.readiness.summary.blocked>0)
 assert.match(Drafts.make(report)[1],/five pages/)
 assert.doesNotMatch(Drafts.make(report)[1],/January 4, 2027/)
 assert.match(C.exportHistory(after),/January 4, 2027/)
 assert.match(C.exportHistory(after),/January 10, 2027/)
 grounded(initial,source);grounded(report,after.effective)
})
test('testable explicit criterion is accepted as wording, not falsely marked unclear or as a completed test',()=>{
 const text=source+' Each page must have a unique title.'
 const r=inspect(text)
 const f=r.facts.find(f=>f.quote==='Each page must have a unique title')
 assert.equal(f.id,'Acceptance')
 assert.equal(f.kind,'Constraint')
 assert.ok(!r.questions.some(q=>q.id.startsWith('Review wording')&&q.q.includes('Each page must have a unique title')))
 assert.ok(r.questions.some(q=>q.id==='Acceptance'&&q.q.includes('Launch')))
 const owner=r.questions.find(q=>q.id==='Content owner')
 assert.ok(owner.q.includes('images')&&!owner.q.includes('text, images'))
 const acceptanceNode=r.semanticGraph.nodes.find(n=>n.type==='category'&&n.label==='Acceptance')
 assert.ok(r.semanticGraph.edges.some(e=>e.to===acceptanceNode.id&&e.status==='Constraint'&&e.quote===f.quote))
 grounded(r,text)
})
test('conditional criterion remains unresolved; conflicting count criteria do not become confirmed',()=>{
 const vague='Build a website. Maybe each page must have a unique title.'
 const r=inspect(vague)
 assert.ok(!r.facts.some(f=>f.id==='Acceptance'&&f.kind==='Constraint'&&f.quote.includes('Maybe')))
 const conflicting='Build a website. Acceptance criteria: website contains exactly 3 pages. Acceptance criteria: website contains exactly 5 pages.'
 const report=inspect(conflicting)
 assert.ok(report.readiness.items.some(i=>i.checks.some(c=>c.id==='criteria'&&c.state==='blocked')))
 grounded(report,conflicting)
})
test('holds still prevent a reviewed task being actionable, and source evidence remains exact',()=>{
 const text='Build a website. Each page must have a unique title.'
 const r=inspect(text,new Set(['Website']))
 assert.ok(!r.tasks.includes('Website'))
 assert.ok(r.readiness.items.some(i=>i.id==='Website'&&i.status==='blocked'))
 grounded(r,text)
})
test('legacy explicit launch approval gate is still a release blocker in unified readiness',()=>{
 const text='Build a website. Launch only after design approval.'
 const r=inspect(text)
 assert.ok(r.readiness.items.some(i=>i.id==='Launch'&&i.status==='blocked'))
 assert.ok(r.scopeIntelligence.issues.some(i=>i.blocking&&i.evidence.some(e=>e.quote==='Launch only after design approval')))
 const handoff=Drafts.make(r)[1]
 assert.match(handoff,/Execution readiness/)
 assert.match(handoff,/Blocked by critical decisions/)
 assert.match(handoff,/Resolve Approval dependency/)
 grounded(r,text)
})
test('legacy dated required-copy conflict survives new readiness, without removing independent website design task',()=>{
 const text='Build a website. Final launch is 2027-05-06. Our marketing team will supply required website copy on 2027-05-08.'
 const r=inspect(text)
 assert.ok(r.tasks.includes('Website'))
 assert.ok(r.readiness.items.some(i=>i.id==='Launch'&&i.status==='blocked'))
 assert.match(Drafts.make(r)[1],/Blocked by critical decisions/)
 grounded(r,text)
})

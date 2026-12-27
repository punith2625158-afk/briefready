const test=require('node:test')
const assert=require('node:assert/strict')
const review=require('./dist/integrated-review.js')

const owner='Sarah is responsible for website delivery'
test('exact named delivery accountability is not asked again',()=>{
 const source='Build a website. The client will supply images and text. '+owner+'. Website acceptance: all 3 pages load in under 2 seconds.'
 const r=review(source)
 const check=r.readiness.items.find(i=>i.id==='Website').checks.find(c=>c.id==='owner')
 assert.equal(check.state,'pass')
 assert.deepEqual(check.evidence,[{at:source.indexOf(owner),quote:owner}])
 assert.ok(!r.questions.some(q=>q.q.includes(owner)))
 assert.ok(r.facts.some(f=>f.id==='Responsibility'&&f.kind==='Owner'&&f.role==='delivery'&&f.quote===owner))
 assert.equal(r.readiness.inputResponsibilities.state,'stated')
})
test('ambiguous or input-only ownership is not promoted as delivery accountability',()=>{
 for(const text of ['Sarah might be responsible for website delivery','Sarah is responsible for website copy','Sarah is not responsible for website delivery']){
  const r=review('Build a website. '+text+'.')
  assert.equal(r.readiness.items.find(i=>i.id==='Website').checks.find(c=>c.id==='owner').state,'open')
  assert.ok(!r.facts.some(f=>f.kind==='Owner'&&f.role==='delivery'&&f.quote===text))
 }
})
const csv='Build a mobile app. Only managers can export CSV. Analysts can export CSV. Use no external APIs. Integrate Stripe. Deliver in 2 weeks.'
test('equivalent exclusive CSV role questions consolidate with exact paired evidence',()=>{
 const r=review(csv)
 assert.equal(r.questions.filter(q=>q.id==='Export'||q.issueId?.startsWith('permission-overlap')).length,1)
 const issue=r.scopeIntelligence.issues.find(i=>i.kind==='permission-overlap')
 assert.deepEqual(issue.evidence.map(e=>e.quote),['Only managers can export CSV','Analysts can export CSV'])
 assert.ok(r.questions.some(q=>q.issueId===issue.id))
 assert.ok(r.questions.some(q=>q.id==='Payments'))
 assert.ok(!r.tasks.includes('Export'))
})
test('separate formats retain their separate overlap and same-role conflict questions',()=>{
 const r=review('Build a mobile app. Only managers can export CSV. Analysts can export CSV. Only managers can export PDF. Auditors can export PDF. Managers cannot export CSV.')
 for(const format of ['CSV','PDF'])assert.ok(r.scopeIntelligence.issues.some(i=>i.kind==='permission-overlap'&&i.title.includes(format)))
 const conflict=r.scopeIntelligence.issues.find(i=>i.kind==='permission-conflict')
 assert.ok(conflict)
 assert.ok(r.questions.some(q=>q.issueId===conflict.id))
})

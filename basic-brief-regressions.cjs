const test=require('node:test')
const assert=require('node:assert/strict')
const W=require('./dist/workflow')
const D=require('./dist/drafts')
const review=input=>W.audit(W.create(input)).report
const has=(r,id,kind)=>r.facts.some(f=>f.id===id&&f.kind===kind)
const issue=(r,kind)=>r.scopeIntelligence.issues.find(i=>i.kind===kind)

test('Shared exclusions reach both the facts and exported checklist',()=>{
  const r=review('Build a website. Login and payments are not required.')
  for(const id of ['Login','Payments'])assert.ok(has(r,id,'Excluded'))
  assert.deepEqual(r.tasks,['Website'])
  assert.doesNotMatch(D.make(r)[2],/^\[ \].*(login|payments)/im)
})
test('Parallel negative inherits a stated requirement predicate only',()=>{
  const r=review('Login is required but payments are not.')
  assert.ok(has(r,'Payments','Excluded'))
  assert.deepEqual(r.tasks,['Login'])
})
for(const [input,id] of [['No blog, add search.','Search'],['No blog needed, just a contact form.','Contact form']]){
  test('Independent instructions preserve source offsets — '+input,()=>{
    const r=review(input)
    assert.ok(has(r,'Blog','Excluded'))
    assert.deepEqual(r.tasks,[id])
    for(const f of r.facts)assert.equal(input.slice(f.at,f.at+f.quote.length),f.quote)
  })
}
test('Saving, restoring and undoing a client correction preserves exclusions',()=>{
  const s=W.create('No blog, add search.')
  const p=W.preview(s,'No blog, add login.',{mode:'clause',clause:W.clauses(W.effective(s))[0]})
  const restored=W.deserialize(W.serialize(W.commit(s,p,true)))
  assert.deepEqual(W.audit(restored).report.tasks,['Login'])
  assert.deepEqual(W.audit(W.undo(restored)).report.tasks,['Search'])
})
// Synthetic examples from Defect Hunter execution 12. Expectations reviewed separately.
test('Past sign-off is evidence, and a pending production gate blocks launch only',()=>{
  const input='The product manager signed off on the new Search feature and Login workflow yesterday. Final deployment to production remains blocked until the security officer signs the compliance audit checklist.'
  const r=review(input+' Build a dashboard.')
  assert.deepEqual(r.tasks,['Dashboard'])
  assert.ok(has(r,'Approval','Constraint'))
  assert.ok(!r.questions.some(q=>q.id==='Access'))
  assert.deepEqual([...r.scopeIntelligence.blockedTasks],['Launch'])
  assert.match(issue(r,'release-signature').question,/security officer/)
  assert.ok(review(input+' Add search.').tasks.includes('Search'))
})
test('Quality expectations never create a second application',()=>{
  const r=review('Revamp the user Password reset flow to be fast and user-friendly. The system must feel snappy on mobile devices and provide clear feedback when validation fails.')
  assert.deepEqual(r.tasks,['Password reset'])
  assert.ok(has(r,'Quality','Unclear'))
})
test('Raw event retention needs a privacy decision without asserting impossibility',()=>{
  const r=review('Ensure absolute user anonymity and zero persistent tracking, while storing complete raw user clickstream logs for thirty days for internal debugging.')
  assert.equal(issue(r,'tracking-retention').severity,'review')
  assert.ok(!issue(review('Ensure anonymity. Store aggregated totals.'),'tracking-retention'))
})
test('An outage threshold is distinct from a delivery deadline',()=>{
  const r=review('Integrate real-time support Chat across the website and mobile app. If the third-party provider experiences an outage exceeding two hours, fallback to an asynchronous email ticketing flow instead of dropping the user message.')
  assert.ok(issue(r,'outage-fallback'))
  assert.ok(!has(r,'Timing','Unclear'))
})
test('Sign-off conditions leave the gated feature out of unconditional work',()=>{
  const r=review('Build a website. Add chat provided that the security lead gives formal sign-off.')
  assert.deepEqual(r.tasks,['Website'])
  assert.ok(issue(r,'conditional-signoff'))
  assert.deepEqual(review('Build a website. Add chat.').tasks,['Website','Chat'])
})
test('Pilot and launch capacity differ without creating an extra app',()=>{
  const r=review('We need our custom Dashboard built to handle 500 concurrent users during the initial pilot phase next month. However, the system architecture must guarantee support for up to 5000 concurrent users from day one of the public launch.')
  assert.deepEqual(r.tasks,['Dashboard'])
  assert.ok(has(r,'Capacity','Constraint'))
  assert.ok(!r.scopeIntelligence.issues.some(i=>i.blocking))
})
test('Conditional exclusions and questions remain open for review',()=>{
  for(const suffix of [' unless approved.','?']){
    const r=review('Login and payments are not required'+suffix)
    for(const id of ['Login','Payments'])assert.ok(has(r,id,'Unclear'))
  }
})

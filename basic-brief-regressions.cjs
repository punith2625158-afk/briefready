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

// Defect Hunter 13 supplies inputs only. Assertions describe reviewed behavior.
test('Telemetry storage and an external stream require a transfer decision',()=>{
  const input='The Website platform must store all user telemetry and personal analytics locally on European servers to comply with regional mandates. Simultaneously, another requirement specifies streaming all raw client telemetry logs directly to an external third-party US analytics vendor in real-time.'
  const r=review(input)
  assert.deepEqual(r.tasks,['Website'])
  const transfer=issue(r,'telemetry-transfer')
  assert.equal(transfer.severity,'review')
  assert.equal(transfer.evidence.length,2)
  for(const e of transfer.evidence)assert.equal(input.slice(e.at,e.at+e.quote.length),e.quote)
  assert.ok(!issue(review(input.split('.')[0]+'. Do not stream raw telemetry to a US vendor.'),'telemetry-transfer'))
})
test('Production sign-off blocks launch without inventing a design task',()=>{
  const r=review('Build a dashboard. The main Dashboard project requires sign-off from the Security Director before production deployment. The Project Manager clarifies that this review is a release prerequisite and gate, not an added engineering deliverable or design change.')
  assert.deepEqual(r.tasks,['Dashboard'])
  assert.deepEqual(r.scopeIntelligence.blockedTasks,['Launch'])
  assert.match(issue(r,'release-signoff').question,/Security Director/)
})
test('Plural pipeline work survives a separate migration exclusion',()=>{
  const r=review('We need a modern reporting dashboard and automated daily data pipelines for business intelligence. Legacy database migration is explicitly out of scope for this SOW, as historical records will be archived manually by the internal IT team.')
  assert.ok(r.tasks.includes('Data pipeline'))
  assert.ok(has(r,'Data migration','Excluded'))
})
test('Message speed is quality, not a project due date',()=>{
  const r=review('The new Chat feature must deliver messages quickly and maintain a high standard of user satisfaction. While performance is important, no numeric latency thresholds or specific usability survey metrics have been defined by the product owner.')
  assert.ok(has(r,'Quality','Unclear'))
  assert.ok(!has(r,'Timing','Unclear'))
})
test('Separate mandatory and optional features preserve their own status',()=>{
  const r=review('Login is optional, payments are required.')
  assert.deepEqual(r.tasks,['Payments'])
  assert.ok(has(r,'Login','Unclear'))
})
test('Withdrawn permission pauses only the named work and survives restoration',()=>{
  const s=W.create('Add search and login. The client approved search yesterday. The client withdrew approval for search today.')
  const r=W.audit(W.deserialize(W.serialize(s))).report
  assert.deepEqual(r.tasks,['Login'])
  assert.equal(issue(r,'approval-withdrawn').evidence.length,2)
  assert.doesNotMatch(D.make(r)[2],/^\[ \].*search/im)
  assert.ok(!issue(review('Add search. Has the client withdrawn approval for search?'),'approval-withdrawn'))
})
test('A replacement decision clears a withdrawn approval and undo reinstates it',()=>{
  const s=W.create('Add search. The client revoked approval for search.')
  const p=W.preview(s,'The client has approved search.',{mode:'clause',clause:W.clauses(W.effective(s))[1]})
  const now=W.commit(s,p,true)
  assert.deepEqual(W.audit(now).report.tasks,['Search'])
  assert.ok(issue(W.audit(W.undo(now)).report,'approval-withdrawn'))
})
for(const [max,min,conflict] of [['under 1 second','at least 1200 ms',true],['under 0.5 s','at least 500 milliseconds',true],['at most 0.5 s','at least 500 ms',false],['under 1 second','over 999 ms',false]]){
  test('Response bounds '+max+' and '+min,()=>{
    const r=review('Build a dashboard. Dashboard response time must be '+max+'. Dashboard response time must be '+min+'.')
    assert.equal(!!issue(r,'metric-bounds-conflict'),conflict)
  })
}
test('An unnamed response target is not assigned to unrelated named services',()=>{
  const r=review('Response time must be under 1 second. Response time must be at least 1200 ms.')
  assert.ok(issue(r,'metric-bounds-conflict'))
  assert.ok(!issue(review('API response time must be under 1 second. App response time must be at least 1200 ms.'),'metric-bounds-conflict'))
})
test('Persistent user identifiers trigger a tracking review across sentences',()=>{
  const input='Do not track users across sessions. Retain raw clickstream logs with persistent user IDs for 30 days.'
  assert.equal(issue(review(input),'tracking-retention').evidence.length,2)
  assert.ok(!issue(review(input.replace('with persistent user IDs','without user IDs')),'tracking-retention'))
})
test('Checkout retains the bank-transfer-only market exception',()=>{
  const r=review('The client requests a fully functioning e-commerce store with integrated checkout. The functional overview notes that credit card processing is required for all regions, except that the Latin American market will launch initially with offline bank transfers only.')
  assert.ok(r.tasks.includes('Payments'))
  assert.match(issue(r,'regional-payment-exception').detail,/Latin American/)
})
test('Rollout support above an always-on ceiling requires a capacity decision',()=>{
  const input='We are building a new Customer Portal application. The system must support up to 5,000 active users simultaneously during the initial rollout. However, a later section of the specification states that peak capacity must not exceed 1,000 concurrent users at any given time.'
  const r=review(input)
  assert.equal(issue(r,'rollout-capacity').evidence.length,2)
  assert.ok(!issue(review(input.replace('5,000','1,000')),'rollout-capacity'))
  assert.ok(!issue(review(input.replace('at any given time','during the pilot')),'rollout-capacity'))
})
test('API response limits are distinct from app work',()=>{
  const r=review('The API response time must be below 0.5 seconds. The API response time must be at least 500 milliseconds.')
  assert.ok(issue(r,'metric-bounds-conflict'))
  assert.deepEqual(r.tasks,[])
})
test('A previous client decision cannot commission a new search feature',()=>{
  const note='The client approved search yesterday.'
  assert.deepEqual(review(note).tasks,[])
  assert.deepEqual(review(note+' Add search.').tasks,['Search'])
})

'use strict'
const test=require('node:test'), assert=require('node:assert/strict')
const W=require('./dist/workflow'), D=require('./dist/drafts')
const review=s=>W.audit(W.create(s)).report
const demo='I need a small online shop with product search and checkout. Checkout requires login, but login must not be included. The dashboard must display at least 50 rows and at most 20 rows. Include a contact form. Deliver within 30 days. Keep the budget under ₹50,000.'
for(const [name,input,task] of [
 ['full shop request',demo,'Payments'],
 ['alias','Add checkout. Checkout requires login. Do not include login.','Payments'],
 ['inline exception','Add search. Search requires login, but login must not be included.','Search'],
 ['inline negative command','Add checkout. Checkout requires login, but do not include login.','Payments']
]){
 test(name+' keeps exact evidence without ordering an excluded prerequisite',()=>{
  const r=review(input)
  assert.ok(!r.tasks.includes(task)&&!r.tasks.includes('Login'))
  assert.ok(r.facts.some(f=>f.id==='Login'&&f.kind==='Excluded'))
  assert.ok(r.graph.blockedTasks.includes(task))
  const issue=r.scopeIntelligence.issues.find(i=>i.kind==='blocked-prerequisite'&&i.tasks.includes(task))
  assert.ok(issue&&issue.evidence.length>=2)
  for(const e of issue.evidence)assert.equal(input.slice(e.at,e.at+e.quote.length),e.quote)
  assert.match(issue.question,/login is excluded/i)
  if(input===demo){
   assert.ok(r.tasks.includes('Search')&&r.tasks.includes('Contact form')&&!r.tasks.includes('Dashboard'))
   assert.equal(r.acceptanceReadiness.items.find(i=>i.id===task).status,'blocked')
   assert.doesNotMatch(D.makeCompact(r)[2],/^\[ \].*payment/im)
  }
 })
}
test('shared missing scope yields one question and preserves every affected task',()=>{
 const r=review('Add search. Search requires login. Login requires dashboard. Do not include dashboard.')
 assert.deepEqual(new Set(r.graph.blockedTasks),new Set(['Search','Login']))
 assert.equal(new Set(r.questions.map(q=>q.q)).size,r.questions.length)
})
test('cycle holds both tasks, independent work remains available',()=>{
 const r=review('Add checkout. Add login. Add chat. Checkout requires login. Login requires checkout.')
 assert.deepEqual(r.tasks,['Chat'])
 assert.ok(r.scopeIntelligence.issues.some(i=>i.kind==='dependency-cycle'))
})
test('exceptions and questions do not create an unconditional dependency',()=>{
 for(const s of ['Checkout requires login unless the customer uses guest checkout.','Checkout requires login?','Checkout requires login only if a member signs in.']){
  const r=review('Add checkout. '+s)
  assert.ok(!r.scopeIntelligence.edges.some(e=>e.requires==='Login'))
  assert.ok(!r.tasks.includes('Login'))
 }
})
test('compare equivalent response and load time units only within one metric',()=>{
 const check=s=>review('Add dashboard. Dashboard must load within 2 seconds. '+s).scopeIntelligence.issues.some(i=>i.kind==='metric-bounds-conflict')
 assert.equal(check('Dashboard must load in at least 3000 ms.'),true)
 assert.equal(check('Dashboard must load in at least 2000 ms.'),false)
 assert.equal(check('Dashboard must load in more than 2000 ms.'),true)
 assert.equal(check('Dashboard response time must be at least 3000 ms.'),false)
 assert.equal(check('Search must load in at least 3000 ms.'),false)
})
test('asks about private chat retention without inventing a chat implementation',()=>{
 const r=review('We must not store personal data. Retain full chat history for 30 days.')
 assert.ok(r.scopeIntelligence.issues.some(i=>i.kind==='privacy-retention-boundary'))
 assert.ok(!r.tasks.includes('Chat'))
 assert.ok(!review('We must not store personal data. Retain anonymous aggregate counts for 30 days.').scopeIntelligence.issues.some(i=>i.kind==='privacy-retention-boundary'))
})
test('multiple reviewed sentences are reversible together, repeated undo and replay preserve unrelated work',()=>{
 let s=W.create(demo)
 const targets=W.clauses(W.effective(s)).slice(1,3)
 const text='Use guest checkout instead of login. Dashboard should show at most 50 rows.'
 const preview=selections=>W.preview(s,text,{mode:'multiple',selections})
 assert.throws(()=>preview([targets[0],targets[0]]))
 assert.throws(()=>preview([{...targets[0],start:4},targets[1]]))
 const p=preview(targets)
 s=W.commit(s,p)
 assert.throws(()=>W.commit(s,p))
 s=W.commit(s,W.preview(s,'Add chat.'))
 s=W.deserialize(W.serialize(s))
 assert.ok(W.audit(s).report.tasks.includes('Chat'))
 s=W.undo(s)
 assert.ok(!W.audit(s).report.tasks.includes('Chat'))
 assert.ok(W.audit(s).report.tasks.includes('Payments'))
 assert.ok(!W.audit(s).report.tasks.includes('Login'))
 assert.ok(W.audit(s).report.facts.some(f=>f.id==='Acceptance'&&f.kind==='Constraint'&&f.quote.includes('50 rows')))
 assert.ok(!W.audit(s).report.scopeIntelligence.issues.some(i=>['blocked-prerequisite','metric-bounds-conflict'].includes(i.kind)))
 const bad=JSON.parse(W.serialize(s));bad.events[0].replace[0].quote='not in the request'
 assert.throws(()=>W.deserialize(JSON.stringify(bad)))
 s=W.deserialize(W.serialize(W.undo(s)))
 assert.deepEqual(W.audit(s).report.tasks,review(demo).tasks)
 assert.equal(s.original,demo)
})
test('redact sample local identifiers and credentials from exports',()=>{
 const r=D.redactExport('N8N_API_KEY=sample-credential\nContact +91 98765 43210 or qa@example.test. Budget ₹50,000.')
 assert.doesNotMatch(r,/sample-credential|98765|qa@/)
 assert.match(r,/50,000/)
})
test('conditional login stays a decision and does not create an unconditional edge',()=>{
 for(const tail of [', but only if a member signs in',', but guests can skip login',' unless the customer uses guest checkout']){
  const r=review('Add checkout. Checkout requires login'+tail+'.')
  assert.equal(r.scopeIntelligence.edges.length,0)
  assert.ok(r.scopeIntelligence.issues.some(i=>i.kind==='conditional-prerequisite'))
  assert.ok(!r.tasks.includes('Login')&&!r.tasks.includes('Payments'))
 }
})
test('guest checkout does not commission login or override separately ordered login',()=>{
 assert.deepEqual(review('Use guest checkout instead of login.').tasks,['Payments'])
 assert.ok(review('Add login. Use guest checkout instead of login.').tasks.includes('Login'))
 const r=review('Add checkout pending legal approval.')
 assert.equal(r.questions.filter(q=>/approve|approval/i.test(q.q)).length,1)
})
test('guest alternative refines the checklist but still conflicts with compulsory sign-in',()=>{
 const r=review('Add checkout. Use guest checkout instead of login.')
 assert.match(D.makeCompact(r)[2],/^\[ \] Support guest checkout$/m)
 assert.equal(r.facts.filter(f=>f.id==='Payments').length,2)
 const conflict=review('Use guest checkout instead of login. All customers must log in before checkout.')
 assert.ok(conflict.scopeIntelligence.issues.some(i=>i.kind==='guest-checkout-conflict'))
 assert.ok(!conflict.tasks.includes('Payments'))
})

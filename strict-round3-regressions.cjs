'use strict'
const test=require('node:test'),assert=require('node:assert/strict')
const W=require('./dist/workflow')
const check=s=>W.audit(W.create(s)).report
const quotesValid=(s,r)=>r.facts.every(f=>f.evidence?.messageId==='original'&&s.slice(f.evidence.start,f.evidence.end)===f.evidence.quote)
test('passive prohibition never authorizes a feature and conflicts with an explicit request',()=>{
 for(const [feature,id] of [['login','Login'],['checkout','Payments'],['search','Search']]){
  const deny=feature+' must not be added',allow='Add '+feature
  for(const s of ['Build a website. '+deny+'. '+allow+'.','Build a website. '+allow+'. '+deny+'.']){
   const r=check(s)
   assert(!r.tasks.includes(id),s)
   assert(r.tasks.includes('Website'),s)
   assert(r.conflicts.some(c=>c.affected.includes(id)&&c.evidence.some(e=>e.quote===deny)&&c.evidence.some(e=>e.quote===allow)),JSON.stringify(r.conflicts))
   assert(quotesValid(s,r))
  }
  const s='Build a website. '+deny+'.',r=check(s)
  assert(r.facts.some(f=>f.id===id&&f.kind==='Excluded'&&f.quote===deny),s)
  assert(!r.tasks.includes(id),s)
 }
})
test('unqualified imperative after a named prerequisite is a gate, not a second build request',()=>{
 for(const prior of ['', 'Do not implement login. ', 'Login is optional. ']){
  const s='Build a website. '+prior+'Add search after login. Add a contact form.',r=check(s)
  assert(r.tasks.includes('Website')&&r.tasks.includes('Contact form'),s)
  assert(!r.tasks.includes('Login')&&!r.tasks.includes('Search'),s)
  assert(r.graph.edges.some(e=>e.task==='Search'&&e.requires==='Login'),s)
  assert(r.graph.blockedTasks.includes('Search'),s)
  assert(quotesValid(s,r))
 }
})
test('an existing prerequisite permits its dependent without commissioning a second login',()=>{
 for(const s of ['Build a website. Add search after login. Login already exists.','Login already exists. Build a website. Add search after login.']){
  const r=check(s)
  assert(r.tasks.includes('Search')&&!r.tasks.includes('Login'),s)
  assert(r.graph.edges.some(e=>e.task==='Search'&&e.requires==='Login'),s)
 }
})
test('outbound SMS prohibition verbs hold only the affected reminder channel',()=>{
 for(const verb of ['enable','use','send']){
  const s='Build a booking app. Do not '+verb+' SMS. Enable SMS reminders. Add search.',r=check(s)
  assert(r.tasks.includes('Booking')&&r.tasks.includes('Search'),s)
  assert(!r.tasks.includes('Reminders'),s)
  assert(r.facts.some(f=>f.id==='Outbound SMS'&&f.kind==='Excluded'&&f.quote==='Do not '+verb+' SMS'),s)
  assert(quotesValid(s,r))
  assert(r.conflicts.some(c=>c.affected.includes('Reminders')&&c.evidence.some(e=>e.quote==='Do not '+verb+' SMS')&&c.evidence.some(e=>e.quote==='Enable SMS reminders')),s)
  assert(r.graph.blockedTasks.includes('Reminders'),s)
  const other=check('Build a booking app. Do not '+verb+' SMS. Send email reminders.')
  assert(other.tasks.includes('Reminders')&&other.tasks.includes('Outbound email'),verb)
  const mixed=check('Build a booking app. Do not '+verb+' SMS. Send SMS reminders. Send email reminders.')
  assert(mixed.tasks.includes('Reminders')&&mixed.tasks.includes('Outbound email'),verb)
  assert(mixed.conflicts.some(c=>c.evidence.some(e=>e.quote==='Send SMS reminders')&&c.evidence.some(e=>e.quote==='Do not '+verb+' SMS')&&!c.affected.includes('Reminders')),verb)
 }
})
test('bare after-gate does not turn a genuine approval into ordinary task sequencing',()=>{
 const r=check('Build a website. Add checkout after legal approval. Add search.')
 assert(!r.tasks.includes('Payments')&&r.tasks.includes('Search'))
})
test('redaction handles JSON-quoted credential keys, retaining unrelated sibling fields',()=>{
 const D=require('./dist/drafts')
 const fake='{"api_key":"example-fake-secret-1234","mode":"demo"}\n{"password": "fictional-password", "feature":"search"}\n{"Authorization": "Basic ZmFrZTpmYWtl"}'
 const redacted=D.redactExport(fake)
 for(const secret of ['example-fake-secret-1234','fictional-password','ZmFrZTpmYWtl'])assert(!redacted.includes(secret),redacted)
 assert(redacted.includes('"mode":"demo"')&&redacted.includes('"feature":"search"'))
 const original=D.redactExport('password: confidential example\nBuild a website.')
 assert(!original.includes('confidential example')&&original.includes('Build a website.'))
})
test('dependency resolution changes eligible questions and task state, with provenance and undo',()=>{
 let s=W.create('Build a website. Add search after login. Add a contact form.')
 const original=W.audit(s).report
 assert(!original.tasks.includes('Search'))
 const p=W.preview(s,'Login already exists.',{questionId:'Login'})
 assert.deepEqual(p.diff.added,['Search'])
 assert(p.after.answers.some(a=>a.id==='Login'&&a.messageId==='reply-1'))
 assert(!p.after.questions.some(q=>q.id==='Login'||q.id==='Search'))
 s=W.commit(s,p)
 const restored=W.deserialize(W.serialize(s))
 assert.deepEqual(restored,s)
 const undone=W.audit(W.undo(restored)).report
 assert(!undone.tasks.includes('Search')&&undone.questions.some(q=>q.id==='Login'))
})
test('guest sign-in requirement is scoped, not a ban on implementing login for admins',()=>{
 for(const allow of ['Add a login','Login is required for admins']){
  const s='Build a website. '+allow+'. Do not require login for guests.',r=check(s)
  assert(r.tasks.includes('Login'),s)
  assert(!r.conflicts.some(c=>c.affected.includes('Login')),s)
  assert(r.facts.some(f=>f.id==='Login'&&f.kind==='Constraint'&&f.quote==='Do not require login for guests'),s)
 }
 const only=check('Build a website. Do not require login for guests.')
 assert(!only.tasks.includes('Login')&&only.facts.some(f=>f.id==='Login'&&f.kind==='Constraint'))
 for(const allow of ['Login is required for guests','Guests must log in']){
  const s='Build a website. '+allow+'. Do not require login for guests.',r=check(s)
  assert(!r.tasks.includes('Login')&&r.conflicts.some(c=>c.affected.includes('Login')),s)
 }
 const global=check('Build a website. Add a login. Do not add login.')
 assert(!global.tasks.includes('Login')&&global.conflicts.some(c=>c.affected.includes('Login')))
})

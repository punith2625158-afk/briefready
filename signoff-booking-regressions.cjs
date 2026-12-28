'use strict'
const test=require('node:test')
const assert=require('node:assert/strict')
const review=require('./dist/integrated-review')
const base='Build a website and add a booking form. '
const gate='Do not start development until the client signs off on the scope.'
const blocked=r=>r.scopeIntelligence.blockedTasks
for(const suffix of ['', ' The client has not signed off on the scope.', ' The manager has signed off on the scope.', ' The client has signed off on the design.', ' The client has signed off on the scope. The client has not signed off on the scope.']){
 test('scope sign-off blocks work: '+(suffix||'no approval'),()=>{
  const input=base+gate+suffix,r=review(input)
  assert.ok(blocked(r).includes('Website'))
  assert.ok(blocked(r).includes('Booking'))
  assert.ok(!r.tasks.includes('Website'))
  assert.ok(r.scopeIntelligence.issues.some(i=>i.kind==='project-approval-pending'&&i.evidence.some(e=>input.slice(e.at,e.at+e.quote.length)===e.quote&&e.quote.includes('signs off'))))
 })
}
test('exact project scope sign-off clears the matching gate',()=>{
 const r=review(base+gate+' The client has signed off on the scope.')
 assert.ok(!blocked(r).includes('Website'));assert.ok(r.tasks.includes('Website'))
})
test('question or launch-only sign-off does not block development',()=>{
 for(const s of ['Do not start development until the client signs off on the scope?','Do not launch until the client signs off on the scope.']){
  const r=review(base+s);assert.ok(!blocked(r).includes('Website'),s)
 }
})
for(const type of ['booking','appointment','reservation']){
 test(type+' form is booking work, not contact form',()=>{
  const r=review('Build a website. Add a '+type+' form.')
  assert.ok(r.tasks.includes('Booking'));assert.ok(!r.tasks.includes('Contact form'))
  assert.ok(!r.facts.some(f=>f.id==='Contact form'&&f.kind==='Required'))
 })
}
test('excluding a contact form does not conflict with a separately requested booking form',()=>{
 const r=review('Build a website. The client does not want a contact form but requires a booking form.')
 assert.ok(r.tasks.includes('Booking'));assert.ok(r.facts.some(f=>f.id==='Contact form'&&f.kind==='Excluded'))
 assert.ok(!r.conflicts.some(c=>c.type==='Contact form'))
})
test('explicit contact form and booking form are both retained, without redundant generic form evidence',()=>{
 const r=review('Build a website. Add a contact form and booking form.')
 assert.ok(r.tasks.includes('Booking'));assert.ok(r.tasks.includes('Contact form'))
 assert.deepEqual(r.facts.filter(f=>f.id==='Contact form'&&f.kind==='Required').map(f=>f.quote),['contact form'])
})
test('bare and explicitly named contact forms still work',()=>{
 for(const s of ['Add a form.','Add a contact form.','Add a feedback form.']){
  assert.ok(review(s).tasks.includes('Contact form'),s)
 }
})
test('signed off then withdrawn remains blocked',()=>{
 const r=review(base+gate+' The client has signed off on the scope. The client has withdrawn sign-off on the scope.')
 assert.ok(blocked(r).includes('Website'))
})
test('a conflicting explicit pending scope sign-off remains blocked',()=>{
 const r=review(base+gate+' The client has signed off on the scope. Scope sign-off is still pending.')
 assert.ok(blocked(r).includes('Website'))
})

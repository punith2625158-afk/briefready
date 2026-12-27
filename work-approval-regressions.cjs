'use strict'
const test=require('node:test')
const assert=require('node:assert/strict')
const review=require('./dist/integrated-review')
const blocked=r=>r.scopeIntelligence.blockedTasks
const dependencies=(r,id)=>r.readiness.items.find(i=>i.id===id).checks.find(c=>c.id==='dependencies')
for(const [name,s] of [
 ['works after the feature declaration','Add a dashboard and contact form. The project manager must approve the dashboard before work begins.'],
 ['works before the feature declaration','The project manager must approve the dashboard before work begins. Add a dashboard and contact form.'],
 ['supports explicit implementation start synonyms','Build a report and gallery. The client shall approve the report before implementation starts.'],
 ['named reviewer gate, exact feature','Create a blog and contact form. The design lead needs to approve the blog before development begins.']
])test(name,()=>{
 const r=review(s),task=s.includes('dashboard')?'Dashboard':s.includes('report')?'Report':'Blog',other=s.includes('gallery')?'Gallery':'Contact form'
 assert.ok(blocked(r).includes(task))
 assert.ok(!blocked(r).includes(other))
 assert.ok(!r.tasks.includes(task))
 assert.ok(r.tasks.includes(other))
 assert.equal(dependencies(r,task).state,'blocked')
 const issue=r.scopeIntelligence.issues.find(i=>i.kind==='approval-pending'&&i.tasks.includes(task))
 assert.ok(issue)
 assert.equal(issue.evidence.length,1)
 assert.equal(s.slice(issue.evidence[0].at,issue.evidence[0].at+issue.evidence[0].quote.length),issue.evidence[0].quote)
})
test('exact actor and task already approved does not block',()=>{
 const s='Add a dashboard and contact form. The project manager must approve the dashboard before work begins. The project manager has already approved the dashboard.'
 const r=review(s)
 assert.ok(!blocked(r).includes('Dashboard'))
 assert.ok(r.tasks.includes('Dashboard'))
})
test('an approval from a different role or of a different task does not clear the gate',()=>{
 for(const approved of ['The client has already approved the dashboard.','The project manager has already approved the contact form.']){
  const s='Add a dashboard and contact form. The project manager must approve the dashboard before work begins. '+approved
  const r=review(s)
  assert.ok(blocked(r).includes('Dashboard'))
  assert.ok(!blocked(r).includes('Contact form'))
 }
})
test('optional, ambiguous, release-only, and question phrasing do not create a work blocker',()=>{
 for(const gate of ['The manager may approve the dashboard before work begins.','The manager must approve the dashboard before launch.','Either Alice or Bob must approve the dashboard before work begins.','The manager must approve the dashboard before work begins?','The manager must approve it before work begins.']){
  const r=review('Add a dashboard and contact form. '+gate)
  assert.ok(!blocked(r).includes('Dashboard'),gate)
  assert.ok(!blocked(r).includes('Contact form'),gate)
 }
})
test('a named work gate does not introduce an unrequested deliverable',()=>{
 const r=review('Add a dashboard and contact form. The project manager must approve the booking before work begins.')
 assert.ok(!blocked(r).includes('Booking'))
 assert.ok(!r.tasks.includes('Booking'))
 assert.ok(!r.facts.some(f=>f.id==='Booking'&&f.kind==='Required'))
})
test('an unrecognized task name is not used as a new checklist item',()=>{
 const r=review('Add a dashboard and contact form. The project manager must approve the portal migration before work begins.')
 assert.ok(!blocked(r).includes('Dashboard'))
 assert.ok(!blocked(r).includes('Contact form'))
})
test('an explicit refusal or withdrawn approval prevents a stated approval from clearing a gate',()=>{
 for(const negative of ['The project manager has not approved the dashboard.','The project manager has revoked approval of the dashboard.']){
 const s='Add a dashboard and contact form. The project manager must approve the dashboard before work begins. The project manager has already approved the dashboard. '+negative
 const r=review(s)
 assert.ok(blocked(r).includes('Dashboard'))
 assert.ok(!blocked(r).includes('Contact form'))
 }
})
test('a conflicting build prohibition is never restored as approved work',()=>{
 const r=review('The manager must approve the dashboard before work begins. Add a dashboard. Do not add a dashboard.')
 assert.ok(!r.tasks.includes('Dashboard'))
 assert.ok(!r.facts.some(f=>f.id==='Dashboard'&&f.kind==='Required'))
})
test('an already-approved gate in reverse order still retains the explicit task',()=>{
 const r=review('The manager must approve the dashboard before work begins. The manager has already approved the dashboard. Add a dashboard and contact form.')
 assert.ok(!blocked(r).includes('Dashboard'))
 assert.ok(r.tasks.includes('Dashboard'))
 assert.ok(r.tasks.includes('Contact form'))
})

test('passive work approval gates preserve task scope and exact evidence',()=>{
 const s='Add a dashboard and contact form. The dashboard must be approved by the project manager before work begins.'
 const r=review(s)
 assert.ok(blocked(r).includes('Dashboard'))
 assert.ok(!blocked(r).includes('Contact form'))
 assert.ok(!r.tasks.includes('Dashboard'))
 assert.ok(r.tasks.includes('Contact form'))
 const issue=r.scopeIntelligence.issues.find(i=>i.kind==='approval-pending'&&i.tasks.includes('Dashboard'))
 assert.ok(issue)
 for(const e of issue.evidence)assert.equal(s.slice(e.at,e.at+e.quote.length),e.quote)
})
test('passive work approval gate clears only on matching stated approval',()=>{
 const s='Add a dashboard and contact form. The dashboard must be approved by the project manager before work begins. '
 assert.ok(!blocked(review(s+'The project manager has approved the dashboard.')).includes('Dashboard'))
 assert.ok(blocked(review(s+'The client has approved the dashboard.')).includes('Dashboard'))
})
test('passive optional, release-only and question clauses do not block development',()=>{
 for(const gate of ['The dashboard may be approved by the manager before work begins.','The dashboard must be approved by the manager before launch.','The dashboard must be approved by the manager before work begins?']){
  assert.ok(!blocked(review('Add a dashboard and contact form. '+gate)).includes('Dashboard'),gate)
 }
})

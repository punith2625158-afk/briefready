'use strict'
const test=require('node:test'),assert=require('node:assert/strict')
const review=require('./dist/integrated-review.js'),D=require('./dist/drafts.js')
for(const [feature,id,exclude] of [
 ['login','Login','Login is excluded'],['CSV export','Export','Exclude CSV export'],
 ['notifications','Notifications','Do not include notifications'],['payment','Payments','No payments']
])test('A dependency does not order '+feature+' or override an exclusion',()=>{
 const s='Build a dashboard. Add search. Search requires '+feature+'. '+exclude+'.',r=review(s)
 const f=r.facts.find(f=>f.id===id&&f.kind==='Excluded')
 assert(f);assert.equal(s.slice(f.at,f.at+f.quote.length),f.quote)
 assert(!r.conflicts.some(c=>c.type===id));assert(!r.graph.blockedTasks.includes(id))
 assert(r.scopeIntelligence.blockedTasks.includes('Search'));assert(r.tasks.includes('Dashboard'))
 assert(!r.tasks.includes('Search')&&!r.tasks.includes(id))
 assert(D.clientHandoff(r).split('Excluded from scope')[1].split('Resolve before proceeding')[0].includes(f.quote))
})
test('A genuine commission still conflicts with exclusion in either order',()=>{
 for(const extra of ['Add login. Exclude login.', 'Exclude login. Add login.']){
  const r=review('Build a dashboard. Add search. Search requires login. '+extra)
  assert(r.conflicts.some(c=>c.type==='Login'));assert(!r.tasks.includes('Login'));assert(!r.tasks.includes('Search'))
 }
})
test('Uncommissioned circular dependencies stay open and anchored to the exact clauses',()=>{
 const s='Build a dashboard. Export requires login. Login requires export.',r=review(s)
 for(const id of ['Login','Export']){
  assert(!r.tasks.includes(id));assert(r.scopeIntelligence.cycleNodes.includes(id))
  const f=r.facts.find(x=>x.id===id&&x.kind==='Unclear'&&x.dependency)
  assert(f);assert.equal(s.slice(f.at,f.at+f.quote.length),f.quote)
 }
})
test('Tentative reports and question-form SMS reminders remain proposals',()=>{
 for(const [id,s] of [['Report','We may need automated reports.'],['Reminders','Include reminders by SMS?']]){
  const r=review('Create a booking app. '+s);assert(r.facts.some(f=>f.id===id&&f.kind==='Unclear'));assert(!r.tasks.includes(id));assert(!r.tasks.includes('Outbound SMS'))
 }
 assert(!review('Report errors to support.').tasks.includes('Report'))
})
test('Checkout approval gates only checkout, with no implicit approval or extra implementation',()=>{
 const s='Build a store. Add filters. The checkout is permitted only after compliance approval.',r=review(s)
 assert(r.scopeIntelligence.blockedTasks.includes('Payments'));assert(r.tasks.includes('Filters'));assert(!r.tasks.includes('Payments'))
 for(const s of ['Checkout is permitted after payment.', 'Checkout is permitted only after compliance approval?', 'The checkout is permitted only after compliance approval if required.']){
  assert(!review('Build a store. '+s).scopeIntelligence.blockedTasks.includes('Payments'))
 }
})
test('Only the milestone is named when the client names no build target for approval',()=>{
 for(const target of ['website','app']){
  const r=review('Build a '+target+'. Our manager needs to approve the design before launch.')
  assert.deepEqual(r.scopeIntelligence.issues.find(i=>i.kind==='approval-pending').tasks,['Launch'])
  assert.deepEqual(r.scopeIntelligence.blockedTasks,['Launch'])
  assert(!r.readiness.items.some(i=>i.id!=='Launch'&&i.status==='blocked'))
 }
})

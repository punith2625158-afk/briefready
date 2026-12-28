'use strict'
const test=require('node:test'),assert=require('node:assert/strict')
const review=require('./dist/integrated-review')
function inspect(source){
 const r=review(source);assert(!r.limited)
 for(const issue of r.scopeIntelligence.issues)for(const e of issue.evidence)assert.equal(source.slice(e.at,e.at+e.quote.length),e.quote)
 return r
}
const blocked=r=>new Set([...r.graph.blockedTasks,...r.scopeIntelligence.blockedTasks])
test('Plural upload prerequisite cycle cannot schedule either affected task',()=>{
 const r=inspect('Create a dashboard. Add file uploads. Add search. File uploads require search. Search requires file uploads.')
 assert(blocked(r).has('File upload'));assert(blocked(r).has('Search'));assert(r.tasks.includes('Dashboard'))
 assert(!r.tasks.includes('File upload')&&!r.tasks.includes('Search'))
 assert(r.scopeIntelligence.issues.some(i=>i.kind==='dependency-cycle'))
})
test('Plural upload exclusion holds the explicitly dependent login work',()=>{
 const r=inspect('Build a website. Add login. Login requires file uploads. No file uploads.')
 assert(blocked(r).has('Login'));assert(!r.tasks.includes('Login'));assert(r.tasks.includes('Website'))
})
test('Plural upload relationship does not hold fully scoped independent work',()=>{
 const r=inspect('Add login. Add file uploads. Login requires file uploads.')
 assert(r.tasks.includes('Login')&&r.tasks.includes('File upload'));assert(!blocked(r).size)
 assert(r.scopeIntelligence.edges.some(e=>e.task==='Login'&&e.requires==='File upload'))
})
test('Explicit pre-work approval names a plural upload deliverable',()=>{
 const r=inspect('Build a dashboard. Add file uploads. The project manager must approve file uploads before work begins.')
 assert(blocked(r).has('File upload'));assert(!r.tasks.includes('File upload'));assert(r.tasks.includes('Dashboard'))
})
test('A specific officer approval gate holds only the requested task',()=>{
 const r=inspect('Build a dashboard. Add notifications. The data protection officer must approve notifications before work begins.')
 assert(blocked(r).has('Notifications'));assert(!r.tasks.includes('Notifications'));assert(r.tasks.includes('Dashboard'))
})
test('Exact recorded officer approval clears the scoped work gate',()=>{
 const s='Build a dashboard. Add notifications. The data protection officer must approve notifications before work begins. The data protection officer has approved notifications.'
 const r=inspect(s);assert(!blocked(r).has('Notifications'));assert(r.tasks.includes('Notifications'))
 assert(r.scopeIntelligence.edges.some(e=>e.task==='Notifications'&&e.relation==='approval'&&e.status==='stated'))
})
test('A different officer cannot approve the named work gate',()=>{
 const r=inspect('Build a dashboard. Add notifications. The data protection officer must approve notifications before work begins. The finance officer has approved notifications.')
 assert(blocked(r).has('Notifications'));assert(!r.tasks.includes('Notifications'))
})
test('Approval question and merely mentioned upload work cannot create a new commitment',()=>{
 for(const s of ['Build a dashboard. The safety officer might approve file uploads before work begins.','Build a dashboard. The safety officer must approve file uploads before work begins?']){
  const r=inspect(s);assert(!r.tasks.includes('File upload'));assert(!blocked(r).has('File upload'));assert(r.tasks.includes('Dashboard'))
 }
})

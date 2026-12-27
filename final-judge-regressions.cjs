const test=require('node:test'),assert=require('node:assert/strict')
const review=require('./dist/integrated-review')
test('explicit go-live approval is scoped to release, not the website build',()=>{
 const source='Build a booking website for a dental clinic. Collect name and phone. Send appointment reminders. Do not send email. The website must go live only after approval of the final copy. Budget cannot exceed ₹40,000.'
 const r=review(source)
 assert(r.tasks.includes('Website'))
 assert(r.facts.some(f=>f.id==='Website'&&f.kind==='Required'))
 assert(r.scopeIntelligence.issues.some(i=>i.kind==='approval-pending'&&i.tasks.includes('Launch')))
 assert(!r.scopeIntelligence.blockedTasks.includes('Website'))
 assert.equal(r.readiness.items.find(x=>x.id==='Website').checks.find(c=>c.id==='dependencies').state,'pass')
 assert.equal(r.readiness.items.find(x=>x.id==='Launch').status,'blocked')
 assert(!r.questions.some(q=>q.id==='Website'||q.id==='Approval dependency'))
 assert(r.facts.every(f=>source.slice(f.at,f.at+f.quote.length)===f.quote))
})
test('up to is an upper budget bound and conflicts with incompatible lower bound',()=>{
 const source='Create a website. Budget up to $5,000. Budget at least $6,000.'
 const r=review(source)
 const issue=r.scopeIntelligence.issues.find(i=>i.kind==='budget-conflict')
 assert(issue)
 assert(issue.evidence.every(e=>source.slice(e.at,e.at+e.quote.length)===e.quote))
 assert.equal(issue.evidence.length,2)
})
test('compatible or conditional budget upper bounds do not create conflicts',()=>{
 for(const text of ['Budget up to $5,000. Budget at least $4,000.','Budget up to $5,000 if the board approves. Budget at least $6,000.','Budget up to $5,000. Budget at least €6,000.'])assert(!review('Build a website. '+text).scopeIntelligence.issues.some(i=>i.kind==='budget-conflict'))
})
test('a release gate does not override genuine build prohibition',()=>{
 const r=review('Build a website. The website must go live only after approval of the final copy. Do not build the website.')
 assert(!r.tasks.includes('Website'))
 assert(r.conflicts.some(c=>c.type==='Website'))
})
test('unscoped passive collection prohibition holds a conflicting field',()=>{
 const source='Build a booking app. Names must not be collected. Collect names and email.'
 const r=review(source)
 assert.deepEqual(r.facts.filter(f=>f.id==='Contact fields'&&f.field==='name').map(f=>f.kind),['Unclear','Unclear'])
 assert(r.facts.some(f=>f.id==='Contact fields'&&f.field==='email address'&&f.kind==='Required'))
 assert(r.conflicts.some(c=>c.type==='Contact fields · name'&&c.evidence.every(e=>source.slice(e.at,e.at+e.quote.length)===e.quote)))
})
test('scoped and conditional passive language stays unresolved rather than globally excluding a field',()=>{
 for(const s of ['Student names must not be collected. Collect teacher names.','Names must not be collected unless consent is given. Collect names.'])assert(!review(s).facts.some(f=>f.id==='Contact fields'&&f.kind==='Excluded'&&f.field==='name'),s)
})

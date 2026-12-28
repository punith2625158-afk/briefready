'use strict'
const test=require('node:test'),assert=require('node:assert/strict')
const review=require('./dist/integrated-review.js'),D=require('./dist/drafts.js')
function check(s,kind,blocked=[]){
 const r=review(s),i=r.scopeIntelligence.issues.find(i=>i.kind===kind)
 assert(i,'missing '+kind)
 assert(i.evidence.length>=1)
 for(const e of i.evidence)assert.equal(s.slice(e.at,e.at+e.quote.length),e.quote)
 assert(r.questions.some(q=>q.issueId===i.id))
 for(const id of blocked){assert(r.scopeIntelligence.blockedTasks.includes(id));assert(!r.tasks.includes(id))}
 assert(D.clientHandoff(r).includes(i.title))
 return r
}
test('Phone verification conflicts with an explicit phone processing ban',()=>{
 const r=check('Build a website. Users must verify their phone number before registration. The system must never collect or process phone numbers.','verification-privacy-conflict',['Login'])
 assert(r.tasks.includes('Website'))
})
test('Denied named approval holds feature and explicit all-feature release',()=>{
 check('Enable payments only if security approval is received. Security approval was denied, but launch all features tomorrow.','conditional-approval',['Payments','Launch'])
})
test('Cross-unit upload limits use same metric and exact decimal scaling',()=>{
 check('Maximum upload size is 2 MB. Every uploaded document must be at least 3,000 KB.','upload-size-conflict',['File upload'])
})
test('An explicitly excepted cohort and its separate requirement needs a decision',()=>{
 check('All users require administrator approval except existing customers. Existing customers must also receive administrator approval.','approval-exception',['Access rules'])
})
test('Weekday-only sequence should clarify calendar dates, not assert impossibility',()=>{
 const r=check('Complete testing two days before launch. Launch on Friday. Testing cannot begin until Thursday.','testing-schedule-ambiguity')
 assert(!r.scopeIntelligence.issues.some(i=>i.kind==='testing-schedule-conflict'))
})
test('Full dated testing schedule can establish an impossible sequence',()=>{
 check('Complete testing two days before launch. Launch on 2027-01-08. Testing cannot begin until 2027-01-07.','testing-schedule-conflict',['Launch'])
})
test('Opposed stakeholder decisions cannot commission payment without review',()=>{
 check('The CEO requested payment integration. The product manager rejected it. The developer says to proceed.','stakeholder-disagreement',['Payments'])
})
test('Capacity constraints need measurable feasibility, not a fabricated impossibility',()=>{
 const r=check('The application must support 100,000 concurrent users on a server with 512 MB RAM.','capacity-validation')
 assert(!r.scopeIntelligence.issues.find(i=>i.kind==='capacity-validation').blocking)
})
test('Explicit additional work at no extra cost requires commercial scope review',()=>{
 check('Build a landing page for ₹5,000. Also include authentication, payments, analytics and lifetime maintenance at no extra cost.','commercial-scope-review')
})
test('Compatible, hypothetical and unrelated wording must not produce these holds',()=>{
 for(const [s,kind] of [
 ['Users may verify their phone number before registration. Do not collect email addresses.','verification-privacy-conflict'],
 ['Can users verify their phone number before registration? The system must never collect phone numbers.','verification-privacy-conflict'],
 ['Enable payments only if security approval is received. Security approval was received.','conditional-approval'],
 ['Maximum upload size is 2 MB. Every uploaded document must be at least 1,000 KB.','upload-size-conflict'],
 ['Maximum upload size is 2 MB. Every uploaded document must be at least 2,000 KB.','upload-size-conflict'],
 ['Maximum upload size is 2 MB. The server has at least 3,000 KB of RAM.','upload-size-conflict'],
 ['All users require administrator approval except existing customers. New customers must also receive administrator approval.','approval-exception'],
 ['Complete testing two days before launch. Launch on 2027-01-08. Testing cannot begin until 2027-01-06.','testing-schedule-conflict'],
 ['The CEO requested payment integration. The product manager rejected the dashboard.','stakeholder-disagreement'],
 ['Build a landing page. Also include authentication.','commercial-scope-review']
 ])assert(!review(s).scopeIntelligence.issues.some(i=>i.kind===kind),s)
})
test('Privacy prohibition does not invent an application and blocks dependent work',()=>{
 const r=check('Add login. Add search. Search requires login. Users must verify their phone number before registration. The system must never collect phone numbers.','verification-privacy-conflict',['Login','Search'])
 assert(!r.tasks.includes('App'))
 assert(r.readiness.items.find(i=>i.id==='Login')?.status==='blocked')
 assert(r.readiness.items.find(i=>i.id==='Search')?.status==='blocked')
 assert(review('Build an app. The system must never collect phone numbers.').tasks.includes('App'))
})
test('Ambiguous decimal versus binary shorthand requires clarification',()=>{
 check('Maximum upload size is 2 MB. Every uploaded document must be at least 2,020 KB.','upload-size-unit-ambiguity',['File upload'])
})
test('Explicit IEC bounds and exact fractional thresholds',()=>{
 check('Maximum upload size is 1.5 MiB. Every uploaded document must be at least 1536.001 KiB.','upload-size-conflict',['File upload'])
 assert(!review('Maximum upload size is 1.5 MiB. Every uploaded document must be at least 1536 KiB.').scopeIntelligence.issues.some(i=>i.kind==='upload-size-conflict'))
})
test('Separate intervening sentence prevents unsupported pronoun resolution',()=>{
 const r=review('The CEO requested payment integration. Is the dashboard ready? The product manager rejected it.')
 assert(!r.scopeIntelligence.issues.some(i=>i.kind==='stakeholder-disagreement'))
})

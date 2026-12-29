'use strict'
const test=require('node:test')
const assert=require('node:assert/strict')
const W=require('./dist/workflow.js')
const audit=input=>W.audit(W.create(input)).report
const has=(r,id,kind)=>r.facts.some(f=>f.id===id&&f.kind===kind)
test('conditional payment launch fallback is not an unconditional conflict',()=>{
 const input='Build the new Store platform with automated checkout. However, if the third-party payment gateway integration fails security review, we will launch without Payments functionality entirely.'
 const r=audit(input)
 assert.ok(r.tasks.includes('Store'))
 assert.ok(has(r,'Payment suspension','Constraint'))
 assert.ok(!r.conflicts.some(c=>c.type==='Payments'))
 assert.ok(r.scopeIntelligence.issues.some(i=>i.kind==='payment-launch-fallback'&&i.evidence.some(e=>input.slice(e.at,e.at+e.quote.length)===e.quote)))
})
test('independent payment exclusion still conflicts with requested payments',()=>{
 const r=audit('Build a Store with automated checkout. No payments.')
 assert.ok(r.conflicts.some(c=>c.type==='Payments'))
})
test('explicit security verification gate holds launch, not website implementation',()=>{
 const r=audit("The client's Marketing Director approved the new Website design. Meanwhile, the Head of Security stated no public release can occur without an independent penetration test sign-off.")
 assert.ok(r.scopeIntelligence.issues.some(i=>i.kind==='release-verification'&&i.blocking))
 assert.ok(r.scopeIntelligence.blockedTasks.includes('Launch'))
 assert.ok(!r.scopeIntelligence.blockedTasks.includes('Website'))
})
test('post-release security review is not a release blocker',()=>{
 const r=audit('Build a Website. The Head of Security stated a penetration test sign-off will occur after public release.')
 assert.ok(!r.scopeIntelligence.issues.some(i=>i.kind==='release-verification'))
})
test('passive deletion deadline is retention and chat data boundary is clarified',()=>{
 const r=audit('Build a customer Support Chat tool that records all transcripts. Simultaneously, our compliance policy mandates that user session data must be scrubbed within 24 hours of completion.')
 assert.ok(has(r,'Retention','Constraint'))
 assert.ok(r.scopeIntelligence.issues.some(i=>i.kind==='transcript-retention-review'&&!i.blocking))
 assert.ok(!r.facts.some(f=>f.id==='Timing'&&f.quote.includes('scrubbed')))
})
test('different deployment phases and measures are not treated as conflicting capacity',()=>{
 const r=audit('We need the new Dashboard to support 500 concurrent users at launch. Actually, our target peak capacity is 50 concurrent sessions during the initial pilot phase.')
 assert.ok(has(r,'Capacity','Constraint'))
 assert.ok(has(r,'Session capacity','Constraint'))
 assert.ok(!r.conflicts.some(c=>c.type==='Capacity'))
 assert.ok(!r.scopeIntelligence.issues.some(i=>i.kind==='capacity-bounds-conflict'))
})
test('gateway failure fallback does not commission payments by itself',()=>{
 const r=audit('Build a Store. If the payment gateway does not pass security review, the store will launch without payments.')
 assert.ok(!r.tasks.includes('Payments'))
 assert.ok(r.scopeIntelligence.issues.some(i=>i.kind==='payment-launch-fallback'))
})
test('separate explicit payment exclusion is not cleared by conditional fallback',()=>{
 const r=audit('Build a Store with checkout. If the payment gateway fails security review, we will launch without payments. No payments.')
 assert.ok(r.conflicts.some(c=>c.type==='Payments'))
})
test('security gate paraphrase remains release-only and hypothetical gate does not block',()=>{
 const r=audit('Build a website. The Security Lead confirmed that no launch can proceed without a security audit sign-off.')
 assert.deepEqual(r.scopeIntelligence.blockedTasks,['Launch'])
 const hypothetical=audit('Build a website. If the Head of Security stated no public release can occur without a security review sign-off.')
 assert.ok(!hypothetical.scopeIntelligence.issues.some(i=>i.kind==='release-verification'))
})
test('retention paraphrase preserves source span and does not infer indefinite retention',()=>{
 const input='Build a Chat tool that records all transcripts. Session data must be deleted within 48 hours of session completion.'
 const r=audit(input)
 const f=r.facts.find(f=>f.id==='Retention')
 assert.equal(input.slice(f.at,f.at+f.quote.length),f.quote)
 const i=r.scopeIntelligence.issues.find(i=>i.kind==='transcript-retention-review')
 assert.ok(i&&!i.blocking)
 assert.ok(i.evidence.every(e=>input.slice(e.at,e.at+e.quote.length)===e.quote))
})
test('launch users and pilot sessions are classified separately across alternate subjects',()=>{
 const r=audit('We require the new App to handle 300 concurrent users at public launch. Our target peak capacity is 20 concurrent sessions during the pilot phase.')
 assert.ok(has(r,'Capacity','Constraint')&&has(r,'Session capacity','Constraint'))
 assert.ok(r.scopeIntelligence.issues.some(i=>i.kind==='capacity-stage-review'&&!i.blocking))
})

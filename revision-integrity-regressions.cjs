'use strict'
const {test}=require('node:test')
const assert=require('node:assert/strict')
const W=require('./dist/workflow.js'), D=require('./dist/drafts.js')
const audit=s=>W.audit(s).report
const read=t=>audit(W.create(t))
const website=r=>r.acceptanceReadiness.items.find(t=>t.id==='Website')
const owner=r=>website(r).checks.find(c=>c.id==='owner').state
const inputs=(r,id='Website')=>r.readiness.find(t=>t.id===id).owners
const base='Build a website. Add a contact form.'
test('input owner applies only to the labeled task and cannot certify delivery accountability',()=>{
 const r=read(base+' Website input owner: Priya for the contact form.')
 assert.equal(inputs(r).length,1)
 assert.equal(inputs(r,'Contact form').length,0)
 assert.equal(owner(r),'open')
 assert.ok(r.acceptanceReadiness.items.every(t=>t.checks.find(c=>c.id==='owner').state==='open'))
})
test('delivery owner cannot fill input supplier, even when both are requested',()=>{
 const r=read(base+' Website owner: Neha.')
 assert.equal(owner(r),'pass')
 assert.equal(inputs(r).length,0)
 const both=read(base+' Website owner: Neha. Website input owner: Asha.')
 assert.deepEqual(inputs(both).map(e=>e.quote),['Website input owner: Asha'])
 assert.deepEqual(website(both).checks.find(c=>c.id==='owner').evidence.map(e=>e.quote),['Website owner: Neha'])
})
for(const value of ['unknown','TBD','not decided','unassigned','to be confirmed','?','maybe Alex'])test('unresolved supplier stays open • '+value,()=>{
 const r=read(base+' Website input owner: '+value+'.')
 assert.equal(inputs(r).length,0)
 assert.equal(owner(r),'open')
 assert.doesNotMatch(D.make(r)[2],/input owner Website input owner:/)
})
test('placeholder criteria stay open and cannot masquerade as settled decisions',()=>{
 const r=read(base+' Website acceptance: TBD.')
 assert.ok(r.questions.some(q=>q.id==='Acceptance'))
 assert.ok(r.gaps.includes('Acceptance'))
 assert.equal(website(r).checks.find(c=>c.id==='criteria').state,'open')
 assert.ok(!r.facts.some(f=>f.kind==='Constraint'&&f.quote.includes('TBD')))
})
test('named supplier revision retains exact source, independent criteria and undo',()=>{
 const s=W.create(base+' Website input owner: Priya. Contact form input owner: Hari. Website acceptance: each page must have a unique title.')
 const clause=W.clauses(W.effective(s)).find(x=>x.quote.includes('Priya'))
 const p=W.preview(s,'Website input owner: Manju.',{mode:'clause',clause})
 assert.deepEqual(p.diff.readiness.map(x=>x.id),['Website'])
 assert.equal(p.diff.readiness[0].before.owners[0].messageId,'original')
 assert.equal(p.diff.readiness[0].after.owners[0].messageId,'reply-1')
 const next=W.deserialize(W.serialize(W.commit(s,p)))
 assert.equal(inputs(audit(next),'Contact form')[0].messageId,'original')
 assert.match(D.make(audit(next))[2],/Manju \[reply-1:/)
 assert.deepEqual(audit(W.undo(next)),audit(s))
})
test('budget questions keep a stable topic when the contradictory wording changes',()=>{
 for(const s of ['Budget exactly ₹48,000. Overall budget must not exceed ₹42,000.','Budget exactly USD 640. Overall budget must not exceed USD 420.']){
  const r=read(base+' '+s)
  assert.equal(r.questions.filter(q=>q.id==='Budget'&&q.w>=9).length,1)
  assert.equal(r.questions.filter(q=>/total budget/i.test(q.q)).length,1)
 }
})

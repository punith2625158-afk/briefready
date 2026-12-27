'use strict'
const test=require('node:test'),assert=require('node:assert/strict')
const W=require('./dist/workflow')
const D=require('./dist/drafts')
const report=s=>W.audit(W.create(s)).report
test('incompatible cannot-exceed budget creates a true source-backed blocker',()=>{
 const s='Build a website. Budget must be at least ₹50,000. Budget cannot exceed ₹40,000. Add a contact form.'
 const r=report(s)
 const issue=r.scopeIntelligence.issues.find(x=>x.kind==='budget-conflict')
 assert.ok(issue,'Expected a budget-conflict issue for impossible bounds')
 assert.ok(issue.blocking)
 assert.ok(issue.evidence.every(x=>s.slice(x.at,x.at+x.quote.length)===x.quote))
 assert.ok(r.questions.some(q=>q.id==='Budget'&&q.w>=10))
})
test('compatible cannot-exceed budget is a maximum, not a prohibition or conflict',()=>{
 const r=report('Build a website. Budget at least ₹30,000. Budget cannot exceed ₹40,000.')
 assert.ok(r.facts.some(f=>f.id==='Budget'&&f.kind==='Constraint'&&f.mode==='maximum'))
 assert.ok(!r.scopeIntelligence.issues.some(x=>x.kind==='budget-conflict'))
 assert.ok(!r.facts.some(f=>f.id==='Budget'&&f.kind==='Excluded'))
})
test('resolved storage classifier conflict is absent from the handoff and readiness',()=>{
 const s='Build a customer portal. Customers can download only their own invoices. Admins can download all invoices. Do not store card numbers. Store transaction history.'
 const r=report(s)
 assert.ok(r.facts.some(f=>f.field==='card numbers'&&f.kind==='Excluded'))
 assert.ok(r.facts.some(f=>f.field==='transaction history'&&f.kind==='Required'))
 assert.ok(!r.conflicts.some(c=>c.type==='Store'),'False legacy Store conflict leaked through scope reconciliation')
 assert.ok(!D.make(r).join('\n').includes('affected Store'))
 assert.ok(!r.readiness.some(x=>x.id==='Store'))
})
test('same-object storage prohibition remains a genuine blocking conflict',()=>{
 const r=report('Build a customer portal. Do not store card numbers. Store card numbers.')
 assert.ok(r.scopeIntelligence.issues.some(i=>i.kind==='storage-conflict'&&i.blocking))
 assert.ok(!r.tasks.includes('Data storage'))
})
test('variant matrix: disjoint/overlapping realistic budget bounds preserve each exact source clause',()=>{
 let count=0
 for(const [currency,low,high] of [['₹','50,000','40,000'],['USD ','500','400'],['£','1,200','900'],['€','2,000','1,000']]){
  for(const cap of ['cannot exceed','can not exceed','may not exceed']){
   for(const minimum of ['at least','must be at least','shall be at least']){
    for(const conflict of [true,false]){
     const a=conflict?low:high,b=conflict?high:low
     const s='Build a website. Budget '+minimum+' '+currency+a+'. Budget '+cap+' '+currency+b+'.'
     const r=report(s)
     const issues=r.scopeIntelligence.issues.filter(i=>i.kind==='budget-conflict')
     assert.equal(issues.length>0,conflict,s)
     for(const i of issues)for(const e of i.evidence)assert.equal(s.slice(e.at,e.at+e.quote.length),e.quote,s)
     count++
    }
   }
  }
 }
 assert.equal(count,72)
})
test('distinct storage records do not leak a false commerce-store conflict, real same-object prohibitions stay blocked',()=>{
 for(const verb of ['Store','Retain','Keep','Save']){
  for(const record of ['transaction history','transaction IDs']){
   const r=report('Build a customer portal. Do not store card numbers. '+verb+' '+record+'.')
   assert.ok(!r.conflicts.some(c=>c.type==='Store'),verb+' '+record)
   assert.ok(r.tasks.includes('Data storage'),verb+' '+record)
  }
 }
 for(const verb of ['Store','Retain','Keep','Save']){
  const r=report('Build a portal. Do not store card numbers. '+verb+' card numbers.')
  assert.ok(r.scopeIntelligence.issues.some(i=>i.kind==='storage-conflict'&&i.blocking))
  assert.ok(!r.tasks.includes('Data storage'))
 }
})
test('compound view-permitted but export-denied clause respects explicit actor and exclusive grant',()=>{
 const s='Build a dashboard. Only managers may export CSV. Analysts may view data but must not export CSV. Add search.'
 const r=report(s)
 const policies=r.scopeIntelligence.scope.filter(x=>x.action==='export')
 assert.ok(policies.some(p=>p.actor==='manager'&&p.mode==='only'))
 assert.ok(policies.some(p=>p.actor==='analyst'&&p.mode==='deny'))
 assert.ok(!r.conflicts.some(c=>c.type==='Export'))
 assert.ok(!r.scopeIntelligence.issues.some(x=>x.kind.startsWith('permission-')&&x.blocking))
 assert.ok(r.tasks.includes('Export'))
 assert.ok(!r.graph.blockedTasks.includes('Export'))
 assert.notEqual(r.acceptanceReadiness.items.find(x=>x.id==='Export').status,'blocked')
})
test('compound denial and positive grant to the same role remains blocked',()=>{
 const r=report('Build a dashboard. Analysts may export CSV. Analysts may view data but must not export CSV.')
 assert.ok(r.scopeIntelligence.issues.some(x=>x.kind==='permission-conflict'&&x.blocking))
 assert.ok(!r.tasks.includes('Export'))
})
test('a website launch approval gate must not cancel website development or app scope',()=>{
 const s='Build a three-page website and a mobile app. The website needs approval before launch. The app can launch independently. Do not launch the website until copy is approved.'
 const r=report(s)
 assert.ok(r.tasks.includes('Website')&&r.tasks.includes('App'))
 assert.ok(!r.conflicts.some(c=>c.type==='Website'))
 const i=r.scopeIntelligence.issues.find(x=>x.kind==='approval-pending'&&x.tasks.includes('Website'))
 assert.ok(i?.blocking)
 assert.ok(r.scopeIntelligence.blockedTasks.includes('Launch'))
 assert.ok(!r.scopeIntelligence.blockedTasks.includes('App'))
 assert.ok(i.evidence.some(e=>e.quote==='Do not launch the website until copy is approved'))
})
test('an explicit website exclusion remains unresolved even when a release prerequisite exists',()=>{
 const r=report('Build a website. Do not build a website. Do not launch the website until copy is approved. Build a mobile app.')
 assert.ok(!r.tasks.includes('Website'))
 assert.ok(r.tasks.includes('App'))
 assert.ok(r.conflicts.some(c=>c.type==='Website')||r.facts.some(f=>f.id==='Website'&&f.conflict))
})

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

test('plain after-approval gate holds task and its dependent, not independent search',()=>{
 const src='Build a website. Add login after client approval. Client approval pending. Add CSV export. Export depends on login. Add search.'
 const r=report(src)
 assert(r.tasks.includes('Website')&&r.tasks.includes('Search'))
 assert(!r.tasks.includes('Login')&&!r.tasks.includes('Export'))
 assert(r.graph.blockedTasks.includes('Login')&&r.graph.blockedTasks.includes('Export'))
 assert(r.facts.some(f=>f.id==='Approval dependency'&&f.quote==='Add login after client approval'))
 assert(r.facts.every(f=>src.slice(f.at,f.at+f.quote.length)===f.quote))
})
test('a named approval condition is not treated as already granted',()=>{
 const r=report('Build a website. Add checkout after legal approval is granted.')
 assert(!r.tasks.includes('Payments'))
 assert(r.questions.some(q=>q.w>=9&&/approv/i.test(q.q)))
})
test('required copy arriving after launch blocks the single website and cites both dated clauses',()=>{
 for(const src of [
 'Build a website. Launch on January 5, 2027. Required copy arrives on January 7, 2027. Add a contact form.',
 'Build a website. Required website content will arrive on 7 January 2027. Launch on 5 January 2027. Add a contact form.'
 ]){
  const r=report(src),conflict=r.conflicts.find(c=>c.type==='Launch schedule')
  assert(conflict,r.questions)
  assert(conflict.evidence.length===2&&conflict.evidence.every(e=>src.slice(e.at,e.at+e.quote.length)===e.quote))
  assert(r.tasks.includes('Contact form'))
  assert(!r.tasks.includes('Website'))
  assert(!r.facts.some(f=>f.kind==='Owner'&&/arriv/i.test(f.quote)))
 }
})
test('optional copy or an earlier required delivery is not a false launch ordering conflict',()=>{
 for(const src of [
 'Build a website. Launch on January 5, 2027. Optional copy arrives on January 7, 2027.',
 'Build a website. Launch on January 5, 2027. Required copy arrives on January 3, 2027.'
 ]){
  const r=report(src)
  assert(!r.conflicts.some(c=>c.type==='Launch schedule'))
  assert(r.tasks.includes('Website'))
 }
})
test('postposed optional wording conflicts with an explicit request and propagates downstream hold',()=>{
 for(const pair of ['Add login. Login is optional.','Login is optional. Add login.']){
  const r=report('Build a website. '+pair+' Add CSV export. Export depends on login. Add search.')
  assert(!r.tasks.includes('Login')&&!r.tasks.includes('Export'))
  assert(r.tasks.includes('Website')&&r.tasks.includes('Search'))
  assert(r.conflicts.some(c=>c.type==='Optional or required'))
 }
 assert(report('Build a website. Add login. Gallery is optional.').tasks.includes('Login'))
})
test('large valid rejected-reply ledger remains restorable within the outer file limit',()=>{
 const text=Array.from({length:48},(_,i)=>'Build a '+(i+1)+'-page website '+(' for project details '.repeat(5))+'.').join(' ')
 let session=W.create(text)
 for(let i=0;i<24;i++)session=W.commit(session,W.preview(session,'Additional design context '+i+' '+(' for project details '.repeat(75))+'.',{questionId:'Pages'}),false)
 const serialized=W.serialize(session)
 assert(serialized.length>200000)
 assert.deepEqual(W.deserialize(serialized),session)
})
test('retired question from older v1 save is inert, preserves rejected evidence and round-trips',()=>{
 const prior=require('./qa/legacy-channel-session.json')
 const restored=W.deserialize(JSON.stringify(prior))
 assert.equal(restored.original,prior.original)
 assert.equal(restored.events[0].text,prior.events[0].text)
 assert.equal(restored.events[0].status,'rejected')
 assert.equal(restored.events[0].historicalDecision,'Reminder channel')
 assert.equal(restored.events[0].question,null)
 assert(!W.audit(restored).report.answers.length)
 assert.deepEqual(W.deserialize(W.serialize(restored)),restored)
 assert.match(W.history(restored),/Historical decision link/)
})
test('different specifically named reminder channels are not contradictory',()=>{
 for(const source of [
 'Build a website. Send SMS reminders. Do not send email reminders.',
 'Build a website. Send email reminders. Do not send SMS reminders.',
 'Build a website. Send WhatsApp reminders. Do not send SMS reminders.',
 'Build a website. Send reminders. Do not send SMS reminders.'
 ]){
  const r=report(source)
  assert(r.tasks.includes('Reminders'),source)
  assert(!r.conflicts.some(c=>c.type==='Reminders'),source)
  assert(r.facts.some(f=>['Excluded','Constraint'].includes(f.kind)&&f.quote.startsWith('Do not send')),source)
 }
})
test('explicit compound reminder request cannot smuggle a globally prohibited channel into tasks',()=>{
 for(const source of [
 'Build a website. Add SMS and email reminders. Do not send SMS.',
 'Build a website. Send reminders via email. No outbound email.'
 ]){
  const r=report(source)
  assert(r.tasks.includes('Website'))
  assert(!r.tasks.includes('Reminders'),source)
  assert(!r.tasks.includes('Outbound email'),source)
  assert(r.questions.some(q=>/channel|email|SMS/.test(q.q)),source)
 }
})
test('using a named channel qualifies explicit reminder answer',()=>{
 const r=report('Build a website. Send reminders using SMS.')
 assert(r.tasks.includes('Reminders'))
 assert(!r.questions.some(q=>q.id==='Reminder channel'))
})

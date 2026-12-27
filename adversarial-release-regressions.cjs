'use strict'
const {test}=require('node:test'),assert=require('node:assert/strict')
const W=require('./dist/workflow.js'),D=require('./dist/drafts.js')
function audit(text){return W.audit(W.create(text)).report}
function criterion(report,id='Dashboard'){return report.acceptanceReadiness.items.find(x=>x.id===id).checks.find(x=>x.id==='criteria')}
for(const [a,b,expected] of [
 ['display at least 200 rows','display fewer than 200 rows','blocked'],
 ['load in less than 2 seconds','load in more than 3 seconds','blocked'],
 ['load in under 2 seconds','load in at least 2 seconds','blocked'],
 ['display more than 1 row','display no more than 1 row','blocked'],
 ['display exactly 1 row','display at least 2 rows','blocked'],
 ['display no fewer than 10 rows','display no more than 10 rows','pass'],
 ['display no less than 10 rows','display no greater than 10 rows','pass'],
 ['display no less than 10 rows','display no greater than 9 rows','blocked'],
 ['display fewer than 20 rows','display at least 10 rows','pass'],
 ['load in less than 2 seconds','load in more than 1 second','pass'],
 ['display fewer than 2 rows','export at least 2 rows','pass'],
 ['display at least 200 rows on desktop','display fewer than 200 rows on mobile','pass'],
 ['display at least 10 rows','display fewer than 10 columns','pass'],
 ['display at least 10 rows','display fewer than 10 rows if filtered','pass']
])test('adversarial acceptance: '+a+' / '+b,()=>{
 const source='Build a dashboard. Dashboard acceptance: '+a+'. Dashboard acceptance: '+b+'.'
 const r=audit(source),check=criterion(r)
 assert.equal(check.state,expected)
 if(expected==='blocked'){
  assert.match(r.questions[0].id,/Acceptance limits/)
  assert.equal(check.conflictEvidence.length,2)
  for(const e of check.conflictEvidence)assert.equal(source.slice(e.at,e.at+e.quote.length),e.quote)
  assert.ok(!r.facts.some(f=>f.id==='Acceptance'&&f.kind==='Constraint'))
 }
})
test('strict limit conflict is corrected by explicit replacement and reopens on undo',()=>{
 const s=W.create('Build a dashboard. Dashboard acceptance: display at least 200 rows. Dashboard acceptance: display fewer than 200 rows.')
 const v=W.audit(s),q=v.report.questions[0]
 const clause=W.clauses(v.eff).find(c=>c.quote.includes('fewer than'))
 const next=W.commit(s,W.preview(s,'Dashboard acceptance: display fewer than 300 rows.',{mode:'clause',clause,questionId:q.id}))
 assert.equal(criterion(W.audit(next).report).state,'pass')
 assert.equal(criterion(W.audit(W.undo(next)).report).state,'blocked')
})
for(const value of ['Alice or Bob','either Alice or Bob','Alice pending approval','TBD'])test('ambiguous named delivery owner: '+value,()=>{
 const r=audit('Build a dashboard. Dashboard owner: '+value+'.')
 assert.ok(!r.facts.some(f=>f.kind==='Owner'&&f.quote.includes(value)))
 assert.equal(r.acceptanceReadiness.items[0].checks.find(c=>c.id==='owner').state,'open')
 assert.ok(r.questions.some(q=>/owner|accountable|responsib/i.test(q.q)))
})
test('explicit shared owner remains source-backed',()=>{
 const r=audit('Build a dashboard. Dashboard owner: Alice and Bob.')
 assert.ok(r.facts.some(f=>f.kind==='Owner'))
})
test('client handoff separates active requested scope, exclusions, and open decisions',()=>{
 const r=audit('Build a website. Add a contact form. No payments. Add a blog only if client approves.')
 const h=D.clientHandoff(r)
 assert.match(h,/Client confirmation requested/)
 assert.match(h,/website/i)
 assert.match(h,/contact form/i)
 assert.match(h,/Excluded from scope[\s\S]*No payments/)
 assert.match(h,/Open decisions/)
 assert.match(h,/not (?:an? )?(?:approval|approved)/i)
 assert.ok(!h.includes('Archived manual drafts')&&!h.includes('Client reply evidence'))
})
test('client handoff does not treat unresolved criteria or approval as cleared',()=>{
 const r=audit('Build a dashboard. Dashboard acceptance: display at least 200 rows. Dashboard acceptance: display fewer than 200 rows.')
 const h=D.clientHandoff(r)
 assert.match(h,/Resolve before proceeding/)
 assert.match(h,/200 rows/)
 assert.match(h,/fewer than 200 rows/)
})
test('handoff excludes rejected and undone replies, while active replacement survives',()=>{
 const s=W.create('Build a website. Add a contact form. No payments.')
 const reject=W.commit(s,W.preview(s,'Add a private rejected blog.'),false)
 const accepted=W.commit(reject,W.preview(reject,'Add a gallery.'))
 const undone=W.undo(accepted)
 const h=D.clientHandoff(W.audit(undone).report)
 assert.ok(!/private rejected blog|Add a gallery/i.test(h))
 assert.match(h,/contact form/i)
})
for(const [s,task] of [
 ['Build an app. Payment integration depends on security review. Security review is pending.','Payments'],
 ['Build a website. Add login. Login depends on security review.','Login'],
 ['Build a website. Login depends on the identity provider being ready.','Login'],
 ['Build a website. Add login. Login depends on security review. Add notifications. Notifications depend on login.','Notifications']
])test('external prerequisite remains a blocker: '+s,()=>{
 const r=audit(s)
 assert.ok(!r.tasks.includes(task))
 assert.ok(r.graph.blockedTasks.includes(task))
 assert.ok(r.questions.some(q=>q.w>=9))
 assert.ok(r.acceptanceReadiness.items.find(i=>i.id===task).checks.some(c=>c.id==='dependencies'&&c.state==='blocked'))
 assert.ok(r.dependencies.some(d=>d.task===task&&s.slice(d.at,d.at+d.prerequisite.length)===d.prerequisite))
})
for(const [status,blocked] of [
 ['Security review has passed.',false],
 ['Legal review has passed.',true],
 ['Security review is complete.',true],
 ['Security review has passed. Security review is pending.',true],
 ['Security review has passed?',true]
])test('only exact affirmative external prerequisite clears gate: '+status,()=>{
 const r=audit('Build a website. Add login. Login depends on security review. '+status)
 assert.equal(r.tasks.includes('Login'),!blocked)
 assert.ok(r.tasks.includes('Website'))
 assert.equal(r.graph.blockedTasks.includes('Login'),blocked)
})
test('external prerequisite can be resolved and reopened through client reply',()=>{
 const s=W.create('Build a website. Add login. Login depends on security review.')
 const r=W.audit(s).report
 const q=r.questions.find(q=>q.id==='Login')
 const next=W.commit(s,W.preview(s,'Security review has passed.',{questionId:q.id}))
 assert.ok(W.audit(next).report.tasks.includes('Login'))
 assert.ok(!W.audit(W.undo(next)).report.tasks.includes('Login'))
})

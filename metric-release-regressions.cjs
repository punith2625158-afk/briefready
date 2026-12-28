'use strict'
const test=require('node:test'),assert=require('node:assert/strict')
const review=require('./dist/integrated-review')
function run(s){const r=review(s);assert(!r.limited);for(const issue of r.scopeIntelligence.issues)for(const e of issue.evidence)assert.equal(s.slice(e.at,e.at+e.quote.length),e.quote);return r}
const hasMetric=r=>r.scopeIntelligence.issues.some(i=>i.kind==='metric-bounds-conflict'&&i.blocking)
const blockedLaunch=r=>r.scopeIntelligence.blockedTasks.includes('Launch')
test('D4: incompatible report row limits within one clause',()=>{
 const r=run('Build a dashboard. Reports must show at least 20 rows and at most 10 rows.')
 assert(hasMetric(r));assert(r.scopeIntelligence.blockedTasks.includes('Report'))
 assert(r.tasks.includes('Dashboard'))
 assert(!r.questions.some(q=>q.id==='Review wording · 19'))
})
test('D4: compatible, equal inclusive and different report/dashboard quantities do not conflict',()=>{
 for(const s of ['Reports must show at least 10 rows and at most 20 rows.','Reports must show at least 10 rows and at most 10 rows.','Reports must show at least 20 rows. Dashboard must display at most 10 rows.','Reports must display more than 9 rows and less than 11 rows.','Reports must show at least 20 rows and at most 10 rows?'])assert(!hasMetric(run('Build a dashboard. '+s)),s)
})
test('D4: strict integer limits can be contradictory even one row apart',()=>assert(hasMetric(run('Build a dashboard. Reports must show more than 9 rows and less than 10 rows.'))))
test('D5: incompatible response times normalized across units and clauses',()=>{
 const r=run('Build a dashboard. Dashboard response time must be below 500 ms. Dashboard response time must be at least 1 second.')
 assert(hasMetric(r));assert(r.scopeIntelligence.blockedTasks.includes('Dashboard'))
 assert(!r.tasks.includes('Dashboard'))
 assert(r.scopeIntelligence.issues.find(i=>i.kind==='metric-bounds-conflict').evidence.length===2)
})
test('D5: compatible converted bounds, scoped dimensions, hypothetical statements and strict ties',()=>{
 const prefix='Build a dashboard. Build a website. '
 for(const s of ['Dashboard response time must be at most 500 milliseconds. Dashboard response time must be at least 0.5 seconds.','Dashboard response time must be below 500 ms. Website response time must be at least 1 second.','Dashboard response time must be below 500 ms. Dashboard response time must be at least 1 second if needed.','Dashboard response time must be below 500 ms. Dashboard response time must be at least 1 second?'])assert(!hasMetric(run(prefix+s)),s)
 assert(hasMetric(run(prefix+'Dashboard response time must be below 500 ms. Dashboard response time must be at least 0.5 seconds.')))
})
test('D9: explicit pending launch approval is distinct from approved design',()=>{
 const r=run('Build a website. Design is approved but launch approval is still pending. Add a gallery.')
 assert(blockedLaunch(r));assert(r.tasks.includes('Website')&&r.tasks.includes('Gallery'));assert(!r.scopeIntelligence.blockedTasks.includes('Website'))
 const i=r.scopeIntelligence.issues.find(i=>i.kind==='approval-pending'&&i.tasks.includes('Launch'))
 assert(i.evidence.some(e=>e.quote==='launch approval is still pending'))
 assert(i.evidence.every(e=>!e.quote.includes('Design is approved')))
})
test('D9: release status only, not design or tentative questions',()=>{
 for(const s of ['Design approval is pending.','Launch approval is pending?','Launch approval is granted.','Launch approval is pending if the client needs a launch.','Launch approval is granted but design is pending.'])assert(!blockedLaunch(run('Build a website. '+s)),s)
 assert(blockedLaunch(run('Build a website. Launch approval has not yet been granted.')))
})
test('D9: explicit reviewed update clears only the pending status; undo restores it',()=>{
 const W=require('./dist/workflow')
 const s=W.create('Build a website. Design is approved but launch approval is still pending. Add a gallery.')
 assert(blockedLaunch(W.audit(s).report))
 const p=W.preview(s,'Launch approval has now been granted.',{mode:'append'})
 const accepted=W.commit(s,p)
 const after=W.audit(accepted).report
 assert(!blockedLaunch(after));assert(after.tasks.includes('Website')&&after.tasks.includes('Gallery'))
 assert(blockedLaunch(W.audit(W.undo(accepted)).report))
 const uncertain=W.audit(W.commit(s,W.preview(s,'Launch approval might now be granted.',{mode:'append'}))).report
 assert(blockedLaunch(uncertain))
})

'use strict'
const test=require('node:test'), assert=require('node:assert/strict')
const W=require('./dist/workflow.js'),D=require('./dist/drafts.js')
function audit(s){
 const r=W.audit(W.create(s)).report
 for(const i of r.scopeIntelligence.issues)for(const e of i.evidence)assert.equal(s.slice(e.at,e.at+e.quote.length),e.quote)
 return r
}
const dashboard='Build a dashboard. ',order='Add CSV export. ',ban='Personal data must not be exported.',link='Customer emails are personal data.',csv='Provide a CSV export of customer emails.'
const approval='Export is allowed only if legal and security approve.',legal='Legal has approved export.',security='Security has approved export.'
for(const lines of [[ban,link,csv],[csv,link,ban],[link,csv,ban]])test('Indirect export restriction / '+lines[0],()=>{
 const r=audit(dashboard+lines.join(' ')),issue=r.scopeIntelligence.issues.find(i=>i.kind==='classified-export')
 assert(issue);assert.equal(issue.evidence.length,3)
 assert(!r.tasks.includes('Export'));assert(r.tasks.includes('Dashboard'))
 const [,brief,check]=D.makeCompact(r)
 for(const e of issue.evidence)assert(brief.includes(e.quote))
 assert(!check.split('\n').some(x=>x.startsWith('[ ]')&&/export/i.test(x)))
})
for(const other of ['Customer emails are personal data?','Customer phone numbers are personal data.','Customer emails may contain personal data.'])test('No inferred classification from '+other,()=>{
 assert(!audit(dashboard+[ban,other,csv].join(' ')).scopeIntelligence.issues.some(i=>i.kind==='classified-export'))
})
for(const [retained,removed,blocked] of [['2 weeks','240 hours',true],['2 weeks','336 hours',false],['49 hours','2 days',true],['1 day','25 hours',false],['72 hours','2 days?',false]]){
 test('Retention '+retained+' vs '+removed,()=>{
  const r=audit(dashboard+'Retain personal data for '+retained+'. Delete personal data after '+removed+'.')
  assert.equal(r.scopeIntelligence.issues.some(i=>i.kind==='retention-conflict'),blocked)
 })
}
for(const [extra,hold] of [['',true],[legal,true],[security,true],[legal+' '+security,false],[legal+' '+security+' Security has withdrawn approval for export.',true],[legal+' Sales has approved export.',true],[legal+' Security has approved export?',true]])test('Two required approvals / '+extra,()=>{
 const r=audit(dashboard+order+approval+' '+extra)
 assert.equal(r.scopeIntelligence.blockedTasks.includes('Export'),hold);assert.equal(r.tasks.includes('Export'),!hold)
 assert(r.tasks.includes('Dashboard'))
})
for(const [who,hold] of [['Sales',true],['Legal',false]])test('Only the nominated team can approve / '+who,()=>{
 const r=audit(dashboard+order+'Only the legal team can approve export. The '+who+' team has approved export.')
 assert.equal(r.scopeIntelligence.blockedTasks.includes('Export'),hold)
 assert.equal(r.tasks.includes('Export'),!hold)
})
test('An authority statement alone never commissions an export',()=>assert(!audit(dashboard+'Only the legal team can approve export.').tasks.includes('Export')))
for(const [date,days,miss] of [['February 29, 2028',2,true],['February 28, 2028',2,false],['February 29, 2028',1,false],['February 30, 2028',2,false]])test('Calendar buffer / '+date+' / '+days,()=>{
 const s='Build a website. Launch on 2028-03-01. Launch requires approved copy from Mira. Mira will deliver approved copy '+date+'. Approved copy is required at least '+days+' days before launch.'
 const r=audit(s),i=r.scopeIntelligence.issues.find(x=>x.kind==='lead-time-conflict')
 assert.equal(Boolean(i),miss);if(miss)assert.equal(i.evidence.length,4)
 assert(r.tasks.includes('Website'));assert(r.scopeIntelligence.blockedTasks.includes('Launch'))
})
for(const [min,max,blocked] of [['1 GB','900 MB',true],['1 GB','1000 MB',false],['1 GiB','1000 MiB',true],['1 GB','1 GiB',false],['1 GB','900 Mb',false]])test('Size bounds '+min+' / '+max,()=>{
 const r=audit(dashboard+'Dashboard acceptance: process at least '+min+'. Dashboard acceptance: process at most '+max+'.')
 assert.equal(r.acceptanceReadiness.items.find(i=>i.id==='Dashboard').checks.find(c=>c.id==='criteria').state==='blocked',blocked)
})
for(const [allow,hold] of [['Customer emails',false],['Customer names',true]])test('Only an explicit matching exception applies / '+allow,()=>{
 const r=audit(dashboard+'Personal data must not be exported except '+allow+'. '+link+' '+csv)
 assert.equal(r.scopeIntelligence.blockedTasks.includes('Export'),hold)
 assert.equal(r.tasks.includes('Export'),!hold)
})
test('A CSV exception does not repeal a second blanket restriction',()=>{
 const r=audit(dashboard+'Personal data must not be exported except customer emails. '+ban+' '+link+' '+csv)
 assert(!r.tasks.includes('Export'))
})
test('Approval from the correct party clears the hold only after an accepted reply. Undo restores it',()=>{
 const original=dashboard+order+approval+' '+legal
 const session=W.create(original),preview=W.preview(session,security,{mode:'append'})
 assert(!W.audit(session).report.tasks.includes('Export'))
 const approved=W.commit(session,preview)
 assert(W.audit(approved).report.tasks.includes('Export'))
 assert(!W.audit(approved).report.questions.some(q=>q.q.includes('exact scope or exception')))
 assert(!W.audit(W.undo(approved)).report.tasks.includes('Export'))
 assert.equal(approved.original,original)
})

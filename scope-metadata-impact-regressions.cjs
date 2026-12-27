'use strict'
const test=require('node:test'),assert=require('node:assert/strict')
const review=require('./dist/integrated-review.js'),Lifecycle=require('./dist/requirement-state.js')
function compare(source,candidate){
 const a=review(source),b=review(candidate)
 const prior=Lifecycle.project(a,source),next=Lifecycle.project(b,candidate)
 const original=JSON.stringify([a,b,prior,next])
 const result=Lifecycle.compareSnapshots(prior,next,a,b)
 assert.equal(JSON.stringify([a,b,prior,next]),original,'hypothetical comparison must never mutate either report or snapshot')
 assert.deepEqual(result,Lifecycle.compareSnapshots(prior,next,a,b))
 for(const [report,text] of [[a,source],[b,candidate]])for(const f of report.facts)assert.equal(text.slice(f.at,f.at+f.quote.length),f.quote)
 return result
}
const web='Build a three-page website. Add Search. Search depends on Website. Add notifications. Notifications depend on Search. Build a dashboard. Add export. Export depends on Dashboard.'
test('scoped page-count change shows explicit transitive impact, not unrelated work',()=>{
 const c=compare(web,web.replace('three-page','five-page'))
 assert.deepEqual(c.affected.map(x=>x.task).sort(),['Notifications','Search'])
 assert.deepEqual(c.affected.find(x=>x.task==='Notifications').path,['Website','Search','Notifications'])
 const x=c.changes.find(x=>x.label==='Pages · Website')
 assert.ok(x.beforeValues.some(s=>s.includes('three-page')))
 assert.ok(x.afterValues.some(s=>s.includes('five-page')))
 assert.equal(x.before,'EVIDENCE PRESENT')
 assert.equal(x.after,'EVIDENCE PRESENT')
})
test('changed dashboard acceptance affects only that deliverable downstream',()=>{
 const s='Build a website. Website acceptance: show 10 pages. Add Search. Search depends on Website. Build a dashboard. Dashboard acceptance: display 10 rows. Add export. Export depends on Dashboard.'
 const c=compare(s,s.replace('display 10 rows','display 20 rows'))
 assert.deepEqual(c.affected.map(x=>x.task),['Export'])
 const x=c.changes.find(x=>x.label==='Acceptance · Dashboard')
 assert.ok(x)
 assert.deepEqual(x.beforeValues,['Constraint: Dashboard acceptance: display 10 rows'])
 assert.deepEqual(x.afterValues,['Constraint: Dashboard acceptance: display 20 rows'])
 assert.ok(!c.changes.some(x=>x.label==='Acceptance · Website'))
})
test('changed assigned owner affects only its previously linked dependent',()=>{
 const s='Build a website. Website owner: Alice. Add Search. Search depends on Website. Build a dashboard. Dashboard owner: Mia. Add export. Export depends on Dashboard.'
 const c=compare(s,s.replace('Alice','Bob'))
 assert.deepEqual(c.affected.map(x=>x.task),['Search'])
 const x=c.changes.find(x=>x.label==='Responsibility · Website')
 assert.ok(x)
 assert.equal(x.before,'EVIDENCE PRESENT')
 assert.equal(x.after,'EVIDENCE PRESENT')
 assert.ok(!c.changes.some(x=>x.label==='Responsibility · Dashboard'))
})
test('removed scoped evidence is visible and uses old explicit dependency paths',()=>{
 const c=compare(web,web.replace('three-page ','').replace('Search depends on Website. ',''))
 assert.ok(c.affected.some(x=>x.task==='Notifications'&&x.path.join('/')==='Website/Search/Notifications'))
 const x=c.changes.find(x=>x.label==='Pages · Website')
 assert.equal(x.before,'EVIDENCE PRESENT')
 assert.equal(x.after,'NOT DETECTED')
 assert.ok(c.removed.includes('Search requires Website'))
})
test('added scoped evidence is not mislabeled as absent and uses new explicit paths',()=>{
 const c=compare(web.replace('three-page ',''),web)
 const x=c.changes.find(x=>x.label==='Pages · Website')
 assert.equal(x.before,'NOT DETECTED')
 assert.equal(x.after,'EVIDENCE PRESENT')
 assert.deepEqual(c.affected.map(x=>x.task).sort(),['Notifications','Search'])
})
test('unscoped commercial amount does not infer dependencies',()=>{
 const s=web+' Budget is 5000 USD.'
 const c=compare(s,s.replace('5000','7000'))
 assert.deepEqual(c.affected,[])
 assert.ok(c.changes.some(x=>x.label==='Budget'&&x.valueChanged))
})
test('scope change without explicit graph links makes no downstream claim',()=>{
 const c=compare('Build a three-page website. Add search.','Build a five-page website. Add search.')
 assert.deepEqual(c.affected,[])
})
test('unchanged scope reports no artificial changes or impacts',()=>{
 const c=compare(web,web)
 assert.deepEqual(c.changes,[])
 assert.deepEqual(c.affected,[])
})
test('direct excluded prerequisite still propagates normally',()=>{
 const s='Build a website. Add login. Add notifications. Notifications depend on login.'
 const c=compare(s,s.replace('Add login.','No login.'))
 assert.ok(c.affected.some(x=>x.task==='Notifications'&&x.path.join('/')==='Login/Notifications'))
 assert.equal(c.changes.find(x=>x.label==='Login').after,'EXCLUDED')
})

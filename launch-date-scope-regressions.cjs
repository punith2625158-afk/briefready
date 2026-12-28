'use strict'
const test=require('node:test'),assert=require('node:assert/strict')
const review=require('./dist/integrated-review'), W=require('./dist/workflow')
const pair='Launch date is 2027-01-10. Launch date is 2027-01-20.'
function run(s){const r=review(s);assert(!r.limited);for(const i of r.scopeIntelligence.issues)for(const e of i.evidence)assert.equal(s.slice(e.at,e.at+e.quote.length),e.quote);return r}
for(const [s,task] of [['Build a website.','Website'],['Build an app.','App'],['Build an online store.','Store']])test('Conflicting final dates block release, not '+task,()=>{
 const r=run(s+' '+pair);assert(r.tasks.includes(task));assert(r.scopeIntelligence.blockedTasks.includes('Launch'));assert(!r.scopeIntelligence.blockedTasks.includes(task));assert.equal(r.readiness.items.find(i=>i.id==='Launch').status,'blocked');assert.notEqual(r.readiness.items.find(i=>i.id===task).status,'blocked');assert.equal(r.questions.filter(q=>q.id==='Launch date').length,1);assert(r.scopeIntelligence.issues.some(i=>i.kind==='schedule-conflict'&&i.evidence.length===2))
})
test('Equivalent dates, unrelated deadlines and conditional dates do not invent a conflict',()=>{
 for(const end of ['Launch on 10 January 2027.','Build deadline is 2027-01-20.','Launch date is 2027-01-20 if legal agrees.']){const r=run('Build a website. Launch date is 2027-01-10. '+end);assert(!r.scopeIntelligence.blockedTasks.includes('Launch'));assert(r.tasks.includes('Website'))}
})
test('Other real build conflicts and user holds remain untouched',()=>{
 const r=run('Build a website. Do not build a website. '+pair);assert(!r.tasks.includes('Website'));assert(r.scopeIntelligence.blockedTasks.includes('Launch'));assert.equal(r.readiness.items.find(i=>i.id==='Website').status,'blocked');assert(!review('Build a website. '+pair,new Set(['Website'])).tasks.includes('Website'))
})
test('Date conflict remains individually visible alongside an approval gate',()=>{
 const r=run('Build a website. '+pair+' The client must approve the copy before launch.');assert(r.tasks.includes('Website'));assert(r.scopeIntelligence.issues.some(i=>i.kind==='schedule-conflict'&&i.title==='Conflicting launch dates'));assert(r.scopeIntelligence.issues.some(i=>i.kind==='approval-pending'))
})
test('No independently requested build is invented from conflicting dates',()=>{const r=run(pair);assert(!r.tasks.includes('Website')&&!r.tasks.includes('App'));assert(r.scopeIntelligence.blockedTasks.includes('Launch'))})
test('Reviewed replacement resolves the date blocker; undo restores it without changing original request',()=>{
 const s=W.create('Build a website. '+pair), a=W.audit(s), clause=W.clauses(a.eff).find(c=>c.quote.includes('2027-01-20'))
 assert(clause);const p=W.preview(s,'Launch date is 2027-01-10.',{mode:'clause',clause,questionId:'Launch date'})
 assert(p.before.scopeIntelligence.blockedTasks.includes('Launch'));assert(!p.after.scopeIntelligence.blockedTasks.includes('Launch'));assert(p.before.tasks.includes('Website')&&p.after.tasks.includes('Website'))
 const committed=W.commit(s,p);assert.equal(committed.original,s.original);assert(!W.audit(committed).report.scopeIntelligence.blockedTasks.includes('Launch'));assert(W.audit(W.undo(committed)).report.scopeIntelligence.blockedTasks.includes('Launch'))
})

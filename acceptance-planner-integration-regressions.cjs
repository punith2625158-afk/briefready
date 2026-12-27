'use strict'
const {test}=require('node:test'),assert=require('node:assert/strict')
const W=require('./dist/workflow.js'),P=require('./dist/acceptance-planner.js')
for(const [phrase,expected] of [["exactly 2.5 rows","clarify"],["at least 20.2 users","clarify"],["exactly 20.0 rows","ready"],["at least 20 rows","ready"],["at least 100 requests per second","clarify"],["within 2.5 seconds","ready"]])test('Planner count/rate precision: '+phrase,()=>{
 const s='Build a dashboard. Dashboard acceptance: display '+phrase+'.'
 const a=W.audit(W.create(s)),t=P.plan(a.eff.text,a.report.acceptanceReadiness)[0].checks[0]
 assert.equal(t.status,expected)
 assert.equal(a.eff.text.slice(t.source.at,t.source.at+t.source.quote.length),t.source.quote)
 if(expected==='clarify'){assert.deepEqual(P.boundaryCases(t),[]);assert.equal(P.evaluate(t,'20'),null)}
 else assert.ok(P.boundaryCases(t).length>0)
 if(/2\.5 rows|20\.2 users/.test(phrase))assert.ok(t.missing.some(x=>/whole.number/.test(x)))
})
test('Opposed acceptance wording blocks every proposed test and restores after undo',()=>{
 const s=W.create('Add a gallery. Gallery acceptance: display a confirmation message. Gallery acceptance: never display a confirmation message.')
 const a=W.audit(s),q=a.report.questions.find(x=>x.decision?.task==='Gallery')
 assert.ok(q)
 assert.ok(P.plan(a.eff.text,a.report.acceptanceReadiness)[0].checks.every(t=>t.status==='clarify'))
 const clause=W.clauses(a.eff).find(e=>e.quote.includes('never display'))
 const p=W.preview(s,'Gallery acceptance: display a confirmation message.',{mode:'clause',clause,questionId:q.id})
 const accepted=W.commit(s,p),b=W.audit(accepted)
 assert.ok(P.plan(b.eff.text,b.report.acceptanceReadiness)[0].checks.every(t=>t.status==='manual'))
 const c=W.audit(W.undo(accepted))
 assert.ok(P.plan(c.eff.text,c.report.acceptanceReadiness)[0].checks.every(t=>t.status==='clarify'))
})

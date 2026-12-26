'use strict'
const {test}=require('node:test')
const assert=require('node:assert/strict')
const W=require('./dist/workflow.js')
const D=require('./dist/drafts.js')
test('convergence preserves adaptive metadata and adds exact conflict/readiness evidence to canonical workflow',()=>{
 const text='Build a five-page website. Launch on February 11, 2027. Launch requires approved photographs from Asha. Asha will deliver the approved photographs February 15, 2027.'
 const session=W.create(text),r=W.audit(session).report
 assert.ok(r.scopeIntelligence.issues.some(i=>i.blocking&&i.evidence.some(e=>e.quote.includes('February 11'))&&i.evidence.some(e=>e.quote.includes('February 15'))))
 assert.ok(r.acceptanceReadiness.items.some(i=>i.status==='blocked'))
 assert.ok(Array.isArray(r.readiness),'legacy readiness rows remain compatible')
 assert.ok(r.questions.some(q=>q.w>=9&&Array.isArray(q.covers)&&Number.isFinite(q.priorityScore)))
 for(const f of r.facts)assert.equal(text.slice(f.at,f.at+f.quote.length),f.quote)
 assert.match(D.make(r)[1],/blocking scope issues/i)
 assert.match(D.make(r)[1],/blocked deliverable checks/i)
})
test('unrecognized low-risk reply remains recorded but does not falsely settle the original question',()=>{
 let s=W.create('Build a website. Add a contact form.')
 const q=W.audit(s).report.questions.find(q=>q.id==='Content owner')
 assert(q)
 s=W.commit(s,W.preview(s,'Yes.',{questionId:q.id}))
 const r=W.audit(s).report
 assert.ok(r.questions.some(x=>x.id===q.id),'unrecognized answer cannot hide an unresolved topic')
 assert.ok(r.answers.some(a=>a.id===q.id&&!a.recognized)||r.staleAnswers.some(a=>a.id===q.id))
 assert.ok(r.gaps.includes(q.id))
})
test('main state-machine rejects altered preview payloads and repeat commit of the same preview',()=>{
 const s=W.create('Build a three-page website. No payments.')
 const p=W.preview(s,'Make it five pages.',{mode:'pages'})
 p.event.text='Add payments.'
 assert.throws(()=>W.commit(s,p),/invalid|altered|out of date/i)
 const clean=W.preview(s,'Make it five pages.',{mode:'pages'})
 const next=W.commit(s,clean)
 assert.match(D.make(W.audit(next).report)[2],/five pages/)
 assert.throws(()=>W.commit(s,clean),/invalid|out of date/i)
 assert.throws(()=>W.commit(next,clean),/out of date/i)
})
test('pre-convergence editable schema version 1 history replays without changes',()=>{
 const fixture=require('./qa/convergence-saved-v1.json')
 const restored=W.deserialize(JSON.stringify(fixture))
 assert.deepEqual(restored,fixture)
 const effective=W.audit(restored).report
 assert.match(D.make(effective)[2],/five pages/)
 assert.equal(restored.events.at(-1).status,'rejected')
 assert.equal(restored.events.at(-2).status,'undone')
})

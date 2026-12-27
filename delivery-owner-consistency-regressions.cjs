'use strict'
const {test}=require('node:test'),assert=require('node:assert/strict')
const W=require('./dist/workflow.js')
const cases=[
 {
  "source": "Add a map. Map owner: Alice. Bob owns map delivery. Map acceptance: displays a confirmation message.",
  "state": "open",
  "quotes": [
   "Map owner: Alice",
   "Bob owns map delivery"
  ],
  "decision": true
 },
 {
  "source": "Add a map. Alice owns map delivery. Bob is responsible for map delivery. Map acceptance: displays a confirmation message.",
  "state": "open",
  "quotes": [
   "Alice owns map delivery",
   "Bob is responsible for map delivery"
  ],
  "decision": true
 },
 {
  "source": "Add a map. Map owner: Alice. Map owner: Alice or Bob. Map acceptance: displays a confirmation message.",
  "state": "open",
  "quotes": [
   "Map owner: Alice",
   "Map owner: Alice or Bob"
  ],
  "decision": true
 },
 {
  "source": "Add a map. Map owner: Alice. Map owner: TBD. Map acceptance: displays a confirmation message.",
  "state": "open",
  "quotes": [
   "Map owner: Alice",
   "Map owner: TBD"
  ],
  "decision": true
 },
 {
  "source": "Add a map. Map owner: Alice. Alice is responsible for map delivery. Map acceptance: displays a confirmation message.",
  "state": "pass",
  "decision": false
 },
 {
  "source": "Add a map. Map owner: Alice and Bob. Map acceptance: displays a confirmation message.",
  "state": "pass",
  "decision": false
 },
 {
  "source": "Add a map. Map owner: Alice. Alice owns map delivery. Bob owns gallery delivery. Map acceptance: displays a confirmation message.",
  "state": "pass",
  "decision": false
 },
 {
  "source": "Add a map. Map owner: Alice. Map input owner: Bob. Map acceptance: displays a confirmation message.",
  "state": "pass",
  "decision": false
 },
 {
  "source": "Add a map. Map owner: Alice or Bob. Map acceptance: displays a confirmation message.",
  "state": "open",
  "decision": false
 }
]
function mapOwner(report){return report.acceptanceReadiness.items.find(i=>i.id==='Map').checks.find(c=>c.id==='owner')}
for(const c of cases)test('delivery owner consistency: '+c.source,()=>{
 const report=W.audit(W.create(c.source)).report
 const owner=mapOwner(report)
 assert.equal(owner.state,c.state)
 const question=report.questions.find(q=>q.decision?.task==='Map'&&q.decision?.check==='owner')
 assert.equal(!!question,c.decision)
 if(c.decision){
  assert.equal(report.questions[0].id,question.id)
  assert.notEqual(report.acceptanceReadiness.items.find(i=>i.id==='Map').status,'ready-to-review')
  for(const quote of c.quotes){
   assert.ok(owner.evidence.some(e=>e.quote===quote&&c.source.slice(e.at,e.at+quote.length)===quote))
   assert.ok(question.decision.evidence.some(e=>e.quote===quote&&c.source.slice(e.at,e.at+e.quote.length)===quote))
   assert.ok(report.facts.filter(f=>f.quote===quote).every(f=>f.kind!=='Owner'))
  }
  assert.equal(report.questions.some(q=>(q.id==='Responsibility'||q.id.startsWith('Review wording · '))&&c.quotes.some(quote=>q.q==='Could you clarify “'+quote+'”?')),false)
 }
})
test('replace conflicting owner with reviewed evidence; undo restores the contradiction',()=>{
 const original='Add a map. Map owner: Alice. Bob owns map delivery. Map acceptance: displays a confirmation message.'
 const s=W.create(original),before=W.audit(s)
 assert.equal(mapOwner(before.report).state,'open')
 const clause=W.clauses(before.eff).find(e=>e.quote==='Bob owns map delivery.')
 assert.ok(clause)
 const p=W.preview(s,'Alice owns map delivery',{mode:'clause',clause,questionId:'Map · Delivery owner'})
 assert.equal(mapOwner(p.after).state,'pass')
 const accepted=W.commit(s,p)
 assert.equal(mapOwner(W.audit(accepted).report).state,'pass')
 assert.equal(accepted.original,original)
 assert.equal(mapOwner(W.audit(W.undo(accepted)).report).state,'open')
})

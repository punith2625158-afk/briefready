'use strict'
const test=require('node:test'),assert=require('node:assert/strict'),assess=require('./dist/readiness.js')
for(const [a,b,expected] of [
 ['at least 10 pages','at most 5 pages','blocked'],
 ['at least 5 pages','at most 10 pages','pass'],
 ['exactly 5 pages','at least 6 pages','blocked'],
 ['at most 5 pages','at least 5 pages','pass'],
 ['exactly 5 pages','exactly 3 pages','blocked'],
 ['at least 10 pages','at most 5 rows','pass']
])test('acceptance bounds: '+a+' / '+b,()=>{
 const lines=['Build a website','Website acceptance: include '+a,'Website acceptance: include '+b]
 const source=lines.join('\n')
 const facts=lines.map((quote,i)=>({id:i?'Acceptance':'Website',kind:i?'Constraint':'Required',quote,at:source.indexOf(quote)}))
 const item=assess(source,{tasks:['Website'],facts}).items[0]
 assert.equal(item.checks.find(x=>x.id==='criteria').state,expected)
})
const review=require('./dist/integrated-review.js'),planner=require('./dist/acceptance-planner.js')
function inspect(...limits){
 const s='Build a dashboard. '+limits.map(x=>'Dashboard acceptance: '+x+'.').join(' ')
 const r=review(s),d=r.readiness.items.find(i=>i.id==='Dashboard')
 return {s,r,criteria:d.checks.find(c=>c.id==='criteria'),checks:planner.plan(s,r.readiness).find(i=>i.deliverable==='Dashboard').checks}
}
for(const [phrase,symbol,expected] of [
 ['no less than','>=',[false,true,true]],['no fewer than','>=',[false,true,true]],['no greater than','<=',[true,true,false]],
 ['no more than','<=',[true,true,false]],['fewer than','<',[true,false,false]],['greater than','>',[false,false,true]]
])test('Planner respects '+phrase+' at and around the boundary',()=>{
 const {checks:[c]}=inspect('display '+phrase+' 30 rows')
 assert.equal(c.status,'ready');assert.equal(c.bound.operator,symbol)
 assert.deepEqual(['29','30','31'].map(x=>planner.evaluate(c,x)),expected)
})
for(const [a,b,conflict] of [
 ['display more than 19 rows','display fewer than 20 rows',true],
 ['display more than 19 rows','display at most 20 rows',false],
 ['respond within 1 second','respond at least 1001 ms',true],
 ['respond within 1.001 seconds','respond at least 1001 milliseconds',false],
 ['respond in under 1 minute','respond in at least 60 seconds',true],
 ['respond in under 1 minute','respond in at least 59.999999999 seconds',false],
 ['display exactly 999999999999.000000001 seconds','display exactly 999999999999 seconds',true],
 ['display at most 2 rows','display at least 3 columns',false],
 ['display more than 10 rows on desktop','display at most 5 rows on mobile',false]
])test(a+' / '+b,()=>{
 const {s,r,criteria,checks}=inspect(a,b)
 assert.equal(criteria.state,conflict?'blocked':'pass')
 if(conflict){
  assert(checks.every(c=>c.status==='clarify'))
  const q=r.questions.find(q=>q.decision?.check==='criteria')
  assert(q);assert.equal(q.decision.evidence.length,2)
  for(const e of q.decision.evidence)assert.equal(s.slice(e.at,e.at+e.quote.length),e.quote)
 }
})

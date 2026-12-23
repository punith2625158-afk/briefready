const {test}=require('node:test'),assert=require('node:assert/strict')
const review=require('./dist/review'),Lifecycle=require('./dist/requirement-state')
test('cross-clause dependency projects as BLOCKED with exact evidence',()=>{
 const source='Build a website. Add checkout. Checkout only after legal approval.'
 const reqs=Lifecycle.project(review(source),source),payments=reqs.find(r=>r.label==='Payments')
 assert.equal(payments.state,'BLOCKED');assert.equal(payments.blockers[0].evidence.quote,'Checkout only after legal approval')
 assert.equal(source.slice(payments.blockers[0].evidence.sourceStart,payments.blockers[0].evidence.sourceEnd),payments.blockers[0].evidence.quote)
})
test('stable requirement identity is deterministic',()=>{
 const source='Build a website. Add checkout.'
 const a=Lifecycle.project(review(source),source),b=Lifecycle.project(review(source),source)
 assert.deepEqual(a.map(x=>x.id),b.map(x=>x.id))
})
test('READY cannot be silently asserted',()=>{
 const req={id:'x',label:'Website',state:'CONFIRMED',evidence:[],blockers:[],history:[]}
 assert.throws(()=>Lifecycle.transition(req,'READY',{evidence:[{quote:'Approved',sourceStart:0,sourceEnd:8}],reason:'Client approved'}),/human confirmation/)
 const ready=Lifecycle.transition(req,'READY',{evidence:[{quote:'Approved',sourceStart:0,sourceEnd:8}],reason:'Client approved',confirmedByHuman:true})
 assert.equal(ready.state,'READY');assert.equal(ready.history.length,1);assert.equal(ready.history[0].from,'CONFIRMED')
})
test('state machine rejects impossible jumps and evidence-free changes',()=>{
 const req={id:'x',label:'Payments',state:'BLOCKED',evidence:[],blockers:[{type:'DEPENDENCY'}],history:[]}
 assert.throws(()=>Lifecycle.transition(req,'READY',{evidence:[{quote:'ok',sourceStart:0,sourceEnd:2}],reason:'ok',confirmedByHuman:true}),/Illegal/)
 assert.throws(()=>Lifecycle.transition(req,'PROPOSED',{evidence:[],reason:'new answer'}),/requires evidence/)
})
test('new client evidence is appended, not destructive',()=>{
 const req={id:'x',label:'Payments',state:'BLOCKED',evidence:[{quote:'Checkout only after legal approval',sourceStart:10,sourceEnd:44}],blockers:[{}],history:[]}
 const next=Lifecycle.transition(req,'PROPOSED',{evidence:[{quote:'Legal approved checkout',sourceStart:45,sourceEnd:68}],reason:'New client evidence proposes resolution'})
 assert.equal(next.evidence.length,2);assert.equal(req.evidence.length,1);assert.equal(next.history[0].from,'BLOCKED');assert.equal(next.history[0].to,'PROPOSED')
})
test('contradictory facts block confirmation and blockers are immutable',()=>{
 const source='Add checkout. Never add checkout.'
 const [r]=Lifecycle.project({facts:[{id:'Payments',kind:'Required',at:0,quote:'Add checkout'},{id:'Payments',kind:'Excluded',at:14,quote:'Never add checkout'}]},source)
 assert.equal(r.state,'BLOCKED')
 assert.ok(r.blockers.some(b=>b.type==='CONTRADICTION'))
 assert.ok(Object.isFrozen(r.blockers[0]))
})
test('every dependency is retained and exact',()=>{
 const source='Checkout. Legal approval. Budget approval.'
 const [r]=Lifecycle.project({facts:[{id:'Payments',kind:'Required',at:0,quote:'Checkout'}],dependencies:[{task:'Payments',at:10,prerequisite:'Legal approval'},{task:'Payments',at:26,prerequisite:'Budget approval'}]},source)
 assert.equal(r.state,'BLOCKED');assert.equal(r.blockers.length,2)
})
test('READY fails closed when blockers remain or confirmation is not Boolean true',()=>{
 const req={state:'CONFIRMED',evidence:[],blockers:[{}],history:[]}
 const options={evidence:[{quote:'Approved',sourceStart:0,sourceEnd:8}],reason:'Approved',confirmedByHuman:true}
 assert.throws(()=>Lifecycle.transition(req,'READY',options),/blockers/)
 assert.throws(()=>Lifecycle.transition({...req,blockers:[]},'READY',{...options,confirmedByHuman:'true'}),/human confirmation/)
})
test('all established scenarios produce source-grounded lifecycle projections',()=>{
 for(const [,source] of require('./qa/scenarios.json')){
  const result=review(source)
  if(result.limited)continue
  for(const r of Lifecycle.project(result,source))for(const e of r.evidence)assert.equal(source.slice(e.sourceStart,e.sourceEnd),e.quote)
 }
})
test('inline approval prerequisite is BLOCKED in the browser projection',()=>{
 const source='Build a website. Add checkout pending legal approval.'
 const row=Lifecycle.project(review(source),source).find(r=>r.label==='Payments')
 assert.equal(row.state,'BLOCKED')
 assert.ok(row.blockers.some(b=>b.type==='APPROVAL'))
})

test('transition rejects malformed evidence spans',()=>{
 const req={state:'CONFIRMED',evidence:[],blockers:[],history:[]}
 for(const e of [
  {quote:'Approved',sourceStart:0,sourceEnd:7},
  {quote:'Approved',sourceStart:-1,sourceEnd:7},
  {quote:'Approved',sourceStart:0},
  {quote:123,sourceStart:0,sourceEnd:3},
  {quote:' ',sourceStart:0,sourceEnd:1},
  {quote:'Approved',sourceStart:0.5,sourceEnd:8.5}
 ])assert.throws(()=>Lifecycle.transition(req,'READY',{evidence:[e],reason:'Approval',confirmedByHuman:true}),/Invalid transition evidence/)
 const e={quote:'Approved',sourceStart:10,sourceEnd:18}
 assert.equal(Lifecycle.transition(req,'READY',{evidence:[e],reason:'Approval',confirmedByHuman:true}).state,'READY')
})

test('counterfactual comparison is deterministic, nonmutating and tracks indirect impact',()=>{
 const original='Add payments. Add booking. Add notifications. No payments. Booking depends on payments. Notifications depend on booking.'
 const candidate=original.replace('No payments. ','')
 const a=review(original),b=review(candidate),before=Lifecycle.project(a,original),after=Lifecycle.project(b,candidate)
 const snapshot=JSON.stringify([a,b,before,after])
 const delta=Lifecycle.compareSnapshots(before,after,a,b)
 assert.ok(delta.affected.some(x=>x.task==='Notifications'&&x.path.join('/')==='Payments/Booking/Notifications'))
 assert.deepEqual(delta,Lifecycle.compareSnapshots(before,after,a,b))
 assert.equal(JSON.stringify([a,b,before,after]),snapshot)
})
test('counterfactual comparison detects added and removed explicit edges',()=>{
 const a={graph:{edges:[{task:'B',requires:'A'}]},questions:[{q:'Old decision?'}]}
 const b={graph:{edges:[{task:'C',requires:'B'}]},questions:[{q:'New decision?'}]}
 const delta=Lifecycle.compareSnapshots([],[],a,b)
 assert.deepEqual(delta.added,['C requires B'])
 assert.deepEqual(delta.removed,['B requires A'])
 assert.deepEqual(delta.newQuestions,['New decision?'])
})
test('source-bound transition rejects fabricated quotations',()=>{
 const req={state:'PROPOSED',evidence:[],blockers:[],history:[]}
 assert.throws(()=>Lifecycle.transition(req,'CONFIRMED',{source:'Rejected',evidence:[{quote:'Approved',sourceStart:0,sourceEnd:8}],reason:'Client response'}),/does not match source/)
})

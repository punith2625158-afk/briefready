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

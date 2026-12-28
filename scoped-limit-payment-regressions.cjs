const {test}=require('node:test');
const assert=require('node:assert/strict');
const W=require('./dist/workflow.js');
test("contradictory page bounds",()=>{ const source="Build a website with at least 6 pages and at most 4 pages."; const r=W.audit(W.create(source)).report; assert.ok((r=>r.conflicts.some(c=>c.type==="Page counts")&&!r.tasks.includes("Website"))(r)); for(const f of r.facts) if(f.evidence)assert.equal(source.slice(f.evidence.start,f.evidence.end),f.evidence.quote); });
test("compatible page bounds",()=>{ const source="Build a website with at least 4 pages and at most 6 pages."; const r=W.audit(W.create(source)).report; assert.ok((r=>!r.conflicts.some(c=>c.type==="Page counts")&&r.tasks.includes("Website")&&r.facts.some(f=>f.id==="Pages"&&f.quantity?.operator==="at least"&&f.quantity?.value===4)&&r.facts.some(f=>f.id==="Pages"&&f.quantity?.operator==="at most"&&f.quantity?.value===6))(r)); for(const f of r.facts) if(f.evidence)assert.equal(source.slice(f.evidence.start,f.evidence.end),f.evidence.quote); });
test("optional payments",()=>{ const source="Build a website. Payment integration is optional and should not be included in the quote."; const r=W.audit(W.create(source)).report; assert.ok((r=>!r.tasks.includes("Payments")&&r.facts.some(f=>f.id==="Payments"&&f.kind==="Unclear"))(r)); for(const f of r.facts) if(f.evidence)assert.equal(source.slice(f.evidence.start,f.evidence.end),f.evidence.quote); });
test("excluded feature versus requested",()=>{ const source="Build an app. The payment feature is not part of this project. Add a payment feature."; const r=W.audit(W.create(source)).report; assert.ok((r=>r.conflicts.some(c=>c.type==="Payments")&&!r.tasks.includes("Payments"))(r)); for(const f of r.facts) if(f.evidence)assert.equal(source.slice(f.evidence.start,f.evidence.end),f.evidence.quote); });
test("explicit payment integration",()=>{ const source="Build a website. Payment integration is required."; const r=W.audit(W.create(source)).report; assert.ok((r=>r.tasks.includes("Payments"))(r)); for(const f of r.facts) if(f.evidence)assert.equal(source.slice(f.evidence.start,f.evidence.end),f.evidence.quote); });
test('negated comparative operators retain both distinct source quantities',()=>{const r=W.audit(W.create('Build a website with no more than 4 pages and no fewer than 6 pages.')).report;assert.ok(r.conflicts.some(c=>c.type==='Page counts'));assert.ok(!r.tasks.includes('Website'))});
test('explicit exact count conflicts with a coordinated impossible upper limit',()=>{const r=W.audit(W.create('Build a website with exactly 6 pages and at most 4 pages.')).report;assert.ok(r.conflicts.some(c=>c.type==='Page counts'));assert.ok(!r.tasks.includes('Website'))});
for(const low of ['at least','minimum','no fewer than'])for(const high of ['at most','maximum','no more than'])for(const [a,b] of [[4,6],[6,4],[5,5]])for(const reverse of [false,true]){
 const parts=[low+' '+a+' pages',high+' '+b+' pages']
 if(reverse)parts.reverse()
 const source='Build a website with '+parts.join(' and ')+'.'
 test('interval: '+parts.join(' / '),()=>{
  const r=W.audit(W.create(source)).report
  assert.equal(r.conflicts.some(c=>c.type==='Page counts'),a>b)
  assert.equal(r.tasks.includes('Website'),a<=b)
  for(const f of r.facts.filter(f=>f.id==='Pages'))assert.equal(source.slice(f.evidence.start,f.evidence.end),f.evidence.quote)
  if(a<=b)assert.deepEqual(r.facts.filter(f=>f.id==='Pages').map(f=>[f.quantity.operator,f.quantity.value]).sort(),[['at least',a],['at most',b]])
 })
}
test('a strict integer interval converts correctly',()=>{const r=W.audit(W.create('Build a website with more than 4 pages and fewer than 6 pages.')).report;assert.deepEqual(r.facts.filter(f=>f.id==='Pages').map(f=>f.quantity),[{value:5,operator:'at least'},{value:5,operator:'at most'}])})
test('unassigned quantities across two deliverables remain a clarification',()=>{const r=W.audit(W.create('Build a three-page website and a mobile app with at least five pages.')).report;assert.ok(r.questions.some(q=>q.q.includes('unassigned page counts')));assert.ok(!r.conflicts.some(c=>c.type==='Page counts'))})
test('uncertain compound quantity is not a confirmed limit',()=>{const r=W.audit(W.create('Build a website with at least 8 pages and at most 4 pages if approved.')).report;assert.ok(r.facts.filter(f=>f.id==='Pages').every(f=>!f.quantity));assert.ok(!r.conflicts.some(c=>c.type==='Page counts'))})

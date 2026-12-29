'use strict'
const test=require('node:test')
const assert=require('node:assert/strict')
const {run,validate}=require('./qa/n8n-adversarial.cjs')
const make=(checks=[{type:'task_present',task:'App'},{type:'task_absent',task:'Payments'}])=>({
 id:'case1',input:'Build an app. No payments.',expected_behavior:'App required, payments excluded.',forbidden_commitment:'Payments',evidence:[{at:14,quote:'No payments'}],checks})
const batch=(...cases)=>JSON.stringify({cases})
test('executes the actual workflow and distinguishes candidate matches from ground truth',()=>{
 const r=run(batch(make()))
 assert.equal(r.cases,1);assert.equal(r.discrepancies,0);assert.equal(r.invariantFailures,0)
 assert.deepEqual(r.results[0].tasks,['App'])
})
test('mismatched model label becomes a review candidate, not confirmed defect',()=>{
 const r=run(batch(make([{type:'task_present',task:'Payments'}])))
 assert.equal(r.discrepancies,1);assert.equal(r.invariantFailures,0)
 assert.equal(r.results[0].classification,'candidate_discrepancy_review_required')
})
test('checks actual source-backed fact classification',()=>{
 const r=run(batch(make([{type:'fact_kind',task:'Payments',kind:'Excluded',quote:'payments'}])))
 assert.equal(r.discrepancies,0)
})
test('rejects incorrect exact offsets, unknown operators, oversized and duplicate batches',()=>{
 assert.throws(()=>validate(batch({...make(),evidence:[{at:0,quote:'No payments'}]})))
 assert.throws(()=>validate(batch(make([{type:'eval',task:'App'}]))))
 assert.throws(()=>validate(batch(make(),{...make(),id:'case2'})))
 assert.throws(()=>validate('x'.repeat(30001)))
 assert.throws(()=>validate(batch()))
})
test('Gemini-discovered explicit exclusion is retained as a diagnostic until qualified',()=>{
 const input='We expect the mobile application redesign to include complete native iOS and Android implementations with offline-first synchronization, noting that legacy database migration and third-party CRM integrations are strictly out of scope.'
 const r=run(batch({...make(),input,evidence:[{at:input.indexOf('database migration'),quote:'database migration'}],checks:[{type:'task_absent',task:'Data migration'}]}))
 assert.equal(r.invariantFailures,0);assert.equal(r.results[0].checks.length,1)
})
test('an exact long evidence span can contain the engine token without a false mismatch',()=>{
 const input='Build an app with two-factor authentication.'
 const r=run(batch({...make(),input,evidence:[{at:input.indexOf('two-factor authentication'),quote:'two-factor authentication'}],
 checks:[{type:'fact_kind',task:'Login',kind:'Required',quote:'two-factor authentication'}]}))
 assert.equal(r.discrepancies,0)
 assert.equal(r.invariantFailures,0)
 assert.ok(r.results[0].evidenceReferences>=r.results[0].facts.length)
})
test('evidence containment cannot match the same short string elsewhere in source',()=>{
 const {containsEvidence}=require('./qa/n8n-adversarial.cjs')
 const source='Do not add chat. Use chat history.'
 assert.equal(containsEvidence(source,{at:11,quote:'chat'},'chat history'),false)
 assert.equal(containsEvidence(source,{at:21,quote:'chat'},'chat history'),true)
})
test('candidate identifier must be a string',()=>{
 assert.throws(()=>validate(batch({...make(),id:123})))
})
test('checks references from scope and acceptance as well as facts',()=>{
 const {evidenceReferences}=require('./qa/n8n-adversarial.cjs')
 const refs=evidenceReferences({facts:[{at:0,quote:'a'}],scopeIntelligence:{issues:[{evidence:[{at:1,quote:'b'}]}]},acceptanceReadiness:{items:[{checks:[{id:'scope',evidence:[{at:2,quote:'c'}]}]}]}})
 assert.deepEqual(refs.map(e=>e.section),['facts','scope issues','acceptance scope'])
})
test('a missing task is insufficient evidence of a blocked dependency',()=>{
 const input='Add checkout. Checkout requires login, but login must not be included.'
 const row={...make([{type:'task_blocked',task:'Payments'},{type:'task_absent',task:'Login'},{type:'fact_kind',task:'Login',kind:'Excluded',quote:'login must not be included'}]),input,evidence:[{at:0,quote:input}]}
 assert.equal(run(batch(row)).discrepancies,0)
 assert.equal(run(batch(make([{type:'task_blocked',task:'Payments'}]))).discrepancies,1)
})
test('a mismatch makes the dispatched job fail without claiming a verified bug',()=>{
 const {spawnSync}=require('node:child_process')
 const child=spawnSync(process.execPath,['qa/n8n-adversarial.cjs'],{encoding:'utf8',env:{...process.env,BRIEFREADY_BATCH:batch(make([{type:'task_present',task:'Payments'}]))}})
 assert.equal(child.status,1)
 assert.match(child.stdout,/candidate_discrepancy_review_required/)
})

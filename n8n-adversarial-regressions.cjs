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

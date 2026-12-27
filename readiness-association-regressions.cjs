'use strict'
const test=require('node:test')
const assert=require('node:assert/strict')
const review=require('./dist/integrated-review')
const check=(r,id,checkId)=>r.readiness.items.find(x=>x.id===id).checks.find(x=>x.id===checkId)
test('Generic acceptance label followed by explicit dashboard subject does not certify source website',()=>{
 const s='Build a website and dashboard. Acceptance criteria: the dashboard displays exactly 12 rows copied from the website. Alice owns the website. Bob owns the dashboard.'
 const r=review(s)
 assert.equal(check(r,'Dashboard','criteria').state,'pass')
 assert.equal(check(r,'Website','criteria').state,'open')
 assert.equal(check(r,'Website','testability').state,'open')
})
test('Named alias acceptance label maps brochure pages to Design rather than Website',()=>{
 const s='Build a website and brochure. Website acceptance criteria: exactly 4 pages. Brochure acceptance criteria: contains exactly 2 pages. Alice owns the website. Bob owns the brochure.'
 const r=review(s)
 assert.deepEqual(check(r,'Design','criteria').evidence.map(e=>e.quote),['Brochure acceptance criteria: contains exactly 2 pages'])
 assert.deepEqual(check(r,'Website','criteria').evidence.map(e=>e.quote),['Website acceptance criteria: exactly 4 pages'])
})
test('conditional ownership cannot satisfy accountability',()=>{
 for(const owner of ['Alice owns the website if approved','Alice owns the website subject to approval','Either Alice or Bob owns the website','Alice might own the website']){
  const r=review('Build a website. Website acceptance criteria: exactly 4 pages. '+owner+'.')
  assert.equal(check(r,'Website','owner').state,'open',owner)
 }
})
test('approval-only role does not certify delivery ownership',()=>{
 const r=review('Build a website. Alice owns the website approval.')
 assert.equal(check(r,'Website','owner').state,'open')
})
test('inspection counts are not acceptance pass conditions',()=>{
 for(const criterion of ['test 4 pages','review exactly 4 pages','inspect 4 pages','check exactly 4 pages']){
  const r=review('Build a website. Website acceptance criteria: '+criterion+'.')
  assert.equal(check(r,'Website','criteria').state,'pass',criterion)
  assert.equal(check(r,'Website','testability').state,'open',criterion)
 }
})
test('criteria contingent on approval remain unresolved',()=>{
 for(const criterion of ['displays exactly 4 pages if approved','4 pages subject to approval','displays exactly 4 pages pending approval']){
  const r=review('Build a website. Website acceptance criteria: '+criterion+'.')
  assert.equal(check(r,'Website','criteria').state,'open',criterion)
  assert.equal(check(r,'Website','testability').state,'open',criterion)
 }
})
test('positive named alias criteria and unconditional owners remain valid with exact evidence',()=>{
 const s='Build a website and brochure. Website acceptance criteria: exactly 4 pages. Brochure acceptance criteria: contains exactly 2 pages. Alice owns the website. Bob owns the brochure.'
 const r=review(s)
 for(const id of ['Design','Website']){
  assert.equal(check(r,id,'criteria').state,'pass')
  assert.equal(check(r,id,'testability').state,'pass')
  assert.equal(check(r,id,'owner').state,'pass')
  for(const c of r.readiness.items.find(x=>x.id===id).checks)for(const e of c.evidence)assert.equal(s.slice(e.at,e.at+e.quote.length),e.quote)
 }
})

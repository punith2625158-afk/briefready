'use strict'
const {test}=require('node:test')
const assert=require('node:assert/strict')
const C=require('./dist/clarification.js')
const inspect=require('./dist/integrated-review.js')
const Drafts=require('./dist/drafts.js')
const source='Build a three-page website. Add a contact form. Launch date must be January 4, 2027. Launch requires approved page copy from Priya. Priya will deliver approved page copy January 8, 2027.'
const reply='Build a five-page website. Launch date must be January 10, 2027. Each page must have a unique title.'
test('preview compares actual generated checklist items and explicit page/date constraints without mutating current scope',()=>{
 const current=C.create(source)
 const clauses=C.clauses(current)
 const candidate=C.preview(current,{question:'Scope and schedule',reply,supersede:[clauses[0],clauses[2]]})
 const before=inspect(current.effective), after=inspect(candidate.state.effective)
 const beforeCopy=JSON.stringify(before),afterCopy=JSON.stringify(after)
 const diff=Drafts.previewDelta(before,after)
 assert.deepEqual(diff.current,['[ ] Build the website (three pages)','[ ] Implement the contact form'])
 assert.deepEqual(diff.proposed,['[ ] Implement the contact form','[ ] Build the website (five pages)'])
 assert.deepEqual(diff.added,['[ ] Build the website (five pages)'])
 assert.deepEqual(diff.removed,['[ ] Build the website (three pages)'])
 assert.deepEqual(diff.unchanged,['[ ] Implement the contact form'])
 for(const [label,oldQuote,newQuote] of [['Pages','three-page','five-page'],['Launch date','Launch date must be January 4, 2027','Launch date must be January 10, 2027']]){
  const changed=diff.constraints.find(c=>c.label===label)
  assert.ok(changed)
  assert.ok(changed.before.some(e=>e.quote===oldQuote&&source.slice(e.at,e.at+e.quote.length)===e.quote))
  assert.ok(changed.after.some(e=>e.quote===newQuote&&candidate.state.effective.slice(e.at,e.at+e.quote.length)===e.quote))
 }
 assert.equal(JSON.stringify(before),beforeCopy);assert.equal(JSON.stringify(after),afterCopy)
 assert.equal(current.effective,source)
})
test('constraint-only change is visible when the generated checklist remains identical',()=>{
 const before=inspect('Build a website. Launch date must be January 4, 2027.')
 const after=inspect('Build a website. Launch date must be January 10, 2027.')
 const diff=Drafts.previewDelta(before,after)
 assert.deepEqual(diff.added,[]);assert.deepEqual(diff.removed,[])
 assert.deepEqual(diff.unchanged,['[ ] Build the website'])
 assert.ok(diff.constraints.some(x=>x.label==='Launch date'))
})
test('explicit approved-copy responsibility is exact input evidence and not a delivery-accountability pass',()=>{
 const r=inspect(source), inputs=r.readiness.inputResponsibilities
 assert.ok(inputs.entries.some(e=>e.quote==='Priya will deliver approved page copy January 8, 2027'&&source.slice(e.at,e.at+e.quote.length)===e.quote))
 assert.equal(inputs.state,'partial')
 const site=r.readiness.items.find(i=>i.id==='Website')
 assert.equal(site.checks.find(c=>c.id==='owner').state,'open')
 assert.match(Drafts.make(r)[1],/Input responsibility/)
 assert.match(Drafts.make(r)[1],/Priya will deliver approved page copy January 8, 2027/)
})
test('missing input owner is explicit and an uncertain supplier is never promoted',()=>{
 for(const text of ['Build a website.','Build a website. Maybe Priya will provide page copy.']){
  const inputs=inspect(text).readiness.inputResponsibilities
  assert.equal(inputs.state,'missing')
  assert.deepEqual(inputs.entries,[])
 }
 const r=inspect('Build a website. We will provide all website copy and images.')
 assert.ok(r.readiness.inputResponsibilities.entries.length>0)
 assert.equal(r.readiness.items.find(i=>i.id==='Website').checks.find(c=>c.id==='owner').state,'open')
})

const test=require('node:test')
const assert=require('node:assert/strict')
const review=require('./dist/review')
function check(source,page,approval){
 const r=review(source)
 assert.ok(r.tasks.includes('Custom page'))
 assert.ok(r.facts.some(f=>f.id==='Custom page'&&f.kind==='Required'&&f.quote===page))
 assert.ok(r.facts.some(f=>f.id==='Approval'&&f.kind==='Constraint'&&f.quote===approval))
 assert.ok(!r.tasks.includes('Website'),'an existing host site is not a new deliverable')
 assert.ok(!r.gaps.includes('Deliverable'))
 for(const f of r.facts)assert.equal(source.slice(f.at,f.at+f.quote.length),f.quote)
 return r
}
test('quote-intake page and installer approval are grounded; payment stays excluded',()=>{
 const r=check('Build a quote request page for solar installation. We will supply pricing and photos. The installer must approve quotes before they reach the customer. Do not accept payments.','quote request page','The installer must approve quotes before they reach the customer')
 assert.ok(!r.tasks.includes('Payments'))
})
test('museum page and coordinator approval',()=>check('Create an accessibility statement page for the museum. The accessibility coordinator must approve the text before publication.','accessibility statement page','The accessibility coordinator must approve the text before publication'))
test('add a scholarship page on an existing website with sign-off',()=>check('Add a scholarship eligibility page to our existing site. Before the page goes live, the financial-aid lead must sign off.','scholarship eligibility page','Before the page goes live, the financial-aid lead must sign off'))
test('existing page and no approval do not create new scope',()=>{
 const r=review('Our returns policy page already exists. Do not create a replacement page. No manager approval is required for copy edits.')
 assert.equal(r.tasks.length,0)
 assert.ok(!r.facts.some(f=>f.id==='Approval'&&f.kind==='Constraint'))
})
test('conditional or alternative page is not confirmed',()=>{
 for(const source of ['Build a donor portal page if the director agrees.','Build a returns policy page or a shipping policy page.','Build a report request page only if the client approves.']){
  const r=review(source)
  assert.ok(!r.facts.some(f=>f.id==='Custom page'&&f.kind==='Required'))
 }
})
test('do not duplicate established page categories',()=>{
 for(const source of ['Build a landing page.','Build a booking page.','Add a blog page.'])assert.ok(!review(source).tasks.includes('Custom page'))
})
test('a required page and passive approval still have exact source evidence',()=>{
 check('A migration status page is required. The draft must be approved by the release coordinator before publication.','migration status page','The draft must be approved by the release coordinator before publication')
})
test('we need a named page without commissioning a new site',()=>{
 const s='We need a volunteer eligibility page on our existing site.'
 const r=review(s)
 assert.ok(r.facts.some(f=>f.id==='Custom page'&&f.kind==='Required'&&f.quote==='volunteer eligibility page'))
 assert.ok(!r.tasks.includes('Website'))
})
test('negative and conditional passive statements never become confirmed',()=>{
 for(const s of ['A migration status page is not required.','A migration status page is required if we get budget.','The page may be approved by the curator.','The draft must not be approved by the coordinator.']){
  const r=review(s)
  assert.ok(!r.facts.some(f=>f.id==='Custom page'&&f.kind==='Required'||f.id==='Approval'&&f.kind==='Constraint'))
 }
})
test('a by-date is not treated as a named approver',()=>{
 assert.ok(!review('The draft must be approved by Friday.').facts.some(f=>f.id==='Approval'&&f.kind==='Constraint'))
})

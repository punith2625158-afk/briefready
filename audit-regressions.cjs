const test=require('node:test'), assert=require('node:assert/strict'), review=require('./dist/review')
const clinic='Build a mobile-friendly appointment page for our clinic. Collect name and email. Send reminders, but never send email.'
test('contact fields are not permission to send email',()=>{
 const r=review(clinic)
 assert(r.facts.some(x=>x.id==='Contact fields'&&x.kind==='Required'&&x.quote==='Collect name and email'))
 assert(r.facts.some(x=>x.id==='Outbound email'&&x.kind==='Excluded'))
 assert(!r.tasks.includes('Outbound email'))
 assert(r.gaps.includes('Reminder channel'))
 assert(r.questions[0].q.includes('channel'))
 assert(!JSON.stringify(r).includes('SMS'))
 for(const x of r.facts)assert.equal(clinic.slice(x.at,x.at+x.quote.length),x.quote)
})
test('explicit channel is not missing',()=>assert(!review('Send reminders via WhatsApp.').gaps.includes('Reminder channel')))
test('optional reminders are not a release task',()=>assert(!review('Maybe send reminders.').tasks.includes('Reminders')))
test('disallowed reminders stay excluded',()=>assert(review('Do not send reminders.').facts.some(x=>x.id==='Reminders'&&x.kind==='Excluded')))
test('conflicting outbound email is not a release task',()=>assert(!review('Send confirmation emails. Never send email.').tasks.includes('Outbound email')))
test('equivalent questions appear only once',()=>{const qs=review('Use a website, or build an app if necessary.').questions;assert.equal(qs.length,new Set(qs.map(q=>q.q)).size)})
test('negated alternatives remain explicit exclusions',()=>{const r=review('Build a website. No login or payments.');for(const k of ['Login','Payments'])assert(r.facts.some(f=>f.id===k&&f.kind==='Excluded'));assert(!r.tasks.includes('Login')&&!r.tasks.includes('Payments'))})
test('positive alternatives are not confirmed before selection',()=>{const r=review('Build either a website or an app.');assert.ok(!r.tasks.includes('Website')&&!r.tasks.includes('App'))})
test('contradicted reminder channel stays out of confirmed work',()=>{
 const input='Build an appointment page. Send reminders via email. Do not send email.'
 const r=review(input)
 assert.ok(!r.tasks.includes('Reminders'))
 assert.ok(!r.tasks.includes('Outbound email'))
 assert.ok(r.gaps.includes('Reminder channel'))
 assert.match(r.questions[0].q,/Which channel is permitted/)
 for(const q of ['Send reminders via email','Do not send email'])
  assert.ok(r.facts.some(f=>f.kind==='Unclear'&&f.quote===q&&input.slice(f.at,f.at+f.quote.length)===q))
})
test('independent reminder task survives, but the contradictory channel does not',()=>{
 const r=review('Send reminders. Send reminders by email. Never send email.')
 assert.ok(r.tasks.includes('Reminders'))
 assert.ok(r.gaps.includes('Reminder channel'))
 assert.deepEqual(r.facts.filter(f=>f.id==='Reminders'&&f.kind==='Required').map(f=>f.quote),['Send reminders'])
})
test('an explicitly allowed alternate channel remains confirmed',()=>{
 const r=review('Send reminders via WhatsApp. Never send email.')
 assert.ok(r.tasks.includes('Reminders'))
 assert.ok(!r.gaps.includes('Reminder channel'))
})
test('email reminders remain confirmed when there is no prohibition',()=>{
 const r=review('Send reminders by email.')
 assert.ok(r.tasks.includes('Reminders'))
 assert.ok(!r.gaps.includes('Reminder channel'))
})

test('external API exclusions constrain integrations without blocking the app',()=>{
 const input='Build an app. Use no external APIs. Integrate Stripe.'
 const r=review(input)
 assert.deepEqual(r.tasks,['App'])
 assert(r.facts.some(f=>f.id==='External APIs'&&f.kind==='Excluded'&&f.quote==='Use no external APIs'))
 assert(r.facts.some(f=>f.id==='Payments'&&f.kind==='Unclear'&&f.quote==='Integrate Stripe'))
 assert(r.questions.some(q=>q.id==='Payments'&&/without external APIs/.test(q.q)))
 for(const f of r.facts)assert.equal(input.slice(f.at,f.at+f.quote.length),f.quote)
})

test('API exclusion does not erase an independent checkout task or assume provider integration when optional',()=>{
 for(const text of ['Build an app. Do not use external APIs. Integrate Stripe. Add checkout.','Build an app. No external APIs. Add checkout.']){
  const r=review(text)
  assert(r.tasks.includes('App')&&r.tasks.includes('Payments'))
  assert(!r.facts.some(f=>f.kind==='Required'&&/Integrate Stripe/i.test(f.quote)))
 }
 assert(review('Build an app. Integrate Stripe.').tasks.includes('Payments'))
 assert(!review('Build an app. Use no external APIs. Maybe integrate Stripe.').tasks.includes('Payments'))
 assert(!review('Build an app. Add checkout. No payments.').tasks.includes('Payments'))
})

test('scoped names storage is a data requirement rather than an e-commerce store',()=>{
 const input='Build a dashboard. Do not store student names. Store teacher names.'
 const r=review(input)
 assert(r.tasks.includes('Dashboard')&&r.tasks.includes('Data storage'))
 assert(!r.facts.some(f=>f.id==='Store'))
 assert(r.facts.some(f=>f.id==='Data storage'&&f.field==='student names'&&f.kind==='Excluded'&&f.quote==='Do not store student names'))
 assert(r.facts.some(f=>f.id==='Data storage'&&f.field==='teacher names'&&f.kind==='Required'&&f.quote==='Store teacher names'))
 for(const f of r.facts)assert.equal(input.slice(f.at,f.at+f.quote.length),f.quote)
})

test('same-field and global storage restrictions block only storage, not an independent store',()=>{
 const same=review('Build a dashboard. Store student names. Do not store student names. Store teacher names.')
 assert(same.tasks.includes('Dashboard')&&same.tasks.includes('Data storage'))
 assert(same.facts.some(f=>f.id==='Data storage'&&f.field==='student names'&&f.kind==='Unclear'&&f.conflict))
 assert(same.facts.some(f=>f.id==='Data storage'&&f.field==='teacher names'&&f.kind==='Required'))
 assert(same.questions.some(q=>q.q.includes('Should these names be stored?')))
 const global=review('Build an online store. Do not store any data. Store teacher names.')
 assert(global.tasks.includes('Store')&&!global.tasks.includes('Data storage'))
 assert(global.facts.some(f=>f.id==='Data storage'&&f.kind==='Excluded'&&!f.field))
 assert(global.questions.some(q=>q.q.includes('teacher names')))
 assert(!review('No store. Build an online store.').tasks.includes('Store'))
 assert(review('Build an online store. Do not store student names.').tasks.includes('Store'))
})

test('exclusive export grants preserve full evidence and ask about role membership',()=>{
 const source='Build a dashboard. Only administrators can export CSV. Managers can export CSV.'
 const r=review(source)
 assert.deepEqual(r.tasks,['Dashboard'])
 for(const q of ['Only administrators can export CSV','Managers can export CSV']){
  const f=r.facts.find(f=>f.id==='Export'&&f.kind==='Unclear'&&f.quote===q)
  assert(f)
  assert.equal(source.slice(f.at,f.at+f.quote.length),q)
 }
 assert(r.questions.some(q=>q.id==='Export'&&q.q.includes('included in the restricted role')))
})

test('exclusive export scope clarifies same format but preserves distinct formats and aliases',()=>{
 const r=review('Only administrators can export CSV. Managers can export CSV. Viewers can export PDF.')
 assert(r.tasks.includes('Export'))
 assert(r.facts.some(f=>f.id==='Export'&&f.kind==='Required'&&f.quote==='Viewers can export PDF'))
 assert(!review('Only administrators can export CSV. Managers can export PDF.').facts.some(f=>f.id==='Export'&&f.kind==='Unclear'))
 assert(!review('Only administrators can export CSV. Admins can export CSV.').facts.some(f=>f.id==='Export'&&f.kind==='Unclear'))
 assert(review('Only managers may export CSV. Viewers cannot export CSV.').tasks.includes('Export'))
 assert(!review('Only managers may export CSV. Managers cannot export CSV.').tasks.includes('Export'))
 assert(!review('Only administrators can export CSV. No export.').tasks.includes('Export'))
})

const test=require('node:test'),assert=require('node:assert/strict')
const review=require('./dist/integrated-review')
function checked(source){
 const r=review(source)
 assert(r.facts.every(f=>source.slice(f.at,f.at+f.quote.length)===f.quote))
 assert(r.conflicts.every(i=>i.evidence.every(e=>source.slice(e.at,e.at+e.quote.length)===e.quote)))
 assert(r.scopeIntelligence.issues.every(i=>i.evidence.every(e=>source.slice(e.at,e.at+e.quote.length)===e.quote)))
 return r
}
test('prohibiting appointment reminder email does not prohibit booking itself',()=>{
 const r=checked('Build a booking website. Do not send appointment reminders by email. Send SMS reminders.')
 assert(r.tasks.includes('Booking')&&r.tasks.includes('Website')&&r.tasks.includes('Reminders'))
 assert(!r.graph.blockedTasks.includes('Booking'))
 assert(r.facts.some(f=>f.id==='Outbound email'&&f.kind==='Excluded'))
 assert(!r.conflicts.some(c=>c.type==='Booking'))
})
test('prohibiting SMS booking reminders leaves email reminders and booking actionable',()=>{
 const r=checked('Build a booking website. Do not send booking reminders via SMS. Send email reminders.')
 assert(r.tasks.includes('Booking')&&r.tasks.includes('Reminders')&&r.tasks.includes('Outbound email'))
 assert(!r.graph.blockedTasks.includes('Booking'))
})
test('a direct same-channel conflict remains unresolved without blocking booking',()=>{
 for(const s of [
  'Build a booking website. Send appointment reminders by email. Do not send appointment reminders by email.',
  'Build a booking website. Send booking reminders by SMS. Do not send SMS.'
 ]){
  const r=checked(s)
  assert(r.tasks.includes('Booking')&&!r.graph.blockedTasks.includes('Booking'))
  assert(!r.tasks.includes('Reminders'))
  assert(r.conflicts.some(c=>c.type==='Outbound email'||c.type==='SMS reminder channel'))
 }
})
test('role-scoped reminder wording retains its exact evidence without banning booking',()=>{
 const source='Build a booking website. Staff must not send appointment reminders by email. Patients can book appointments.'
 const r=checked(source)
 assert(r.tasks.includes('Booking'))
 assert(r.facts.some(f=>f.id==='Outbound email'&&f.quote==='Staff must not send appointment reminders by email'))
 assert(r.facts.some(f=>f.id==='Booking'&&f.kind==='Required'))
})
test('standalone booking prohibition remains a real conflict',()=>{
 for(const s of [
  'Build a booking website. Do not allow bookings.',
  'Build a booking website. Do not send appointment reminders by email. Do not allow bookings.'
 ]){
  const r=checked(s)
  assert(!r.tasks.includes('Booking'))
  assert(r.graph.blockedTasks.includes('Booking'))
  assert(r.conflicts.some(c=>c.type==='Booking'&&c.evidence.some(e=>e.quote==='Do not allow bookings')))
 }
})
test('channel-specific reminder wording alone does not invent a booking feature',()=>{
 const r=checked('Build a website. Send appointment reminders by email.')
 assert(r.tasks.includes('Reminders')&&r.tasks.includes('Outbound email'))
 assert(!r.tasks.includes('Booking'))
})
test('order-history storage prohibition does not negate ecommerce storefront',()=>{
 for(const suffix of ['Do not store order histories.','Do not store order history. Store order identifiers.']){
  const r=checked('Build an online store. '+suffix)
  assert(r.tasks.includes('Store'))
  assert(!r.graph.blockedTasks.includes('Store'))
  assert(r.facts.some(f=>f.id==='Data storage'&&f.field==='order history'&&f.kind==='Excluded'))
  assert(!r.conflicts.some(c=>c.type==='Store'))
 }
})
test('explicit storefront prohibition remains a real conflict despite separate storage constraints',()=>{
 const r=checked('Build an online store. Do not store order histories. Do not build the online store.')
 assert(!r.tasks.includes('Store'))
 assert(r.graph.blockedTasks.includes('Store'))
 assert(r.conflicts.some(c=>c.type==='Store'&&c.evidence.some(e=>e.quote==='Do not build the online store')))
 assert(r.facts.some(f=>f.id==='Data storage'&&f.field==='order history'&&f.kind==='Excluded'))
})
test('same-object storage contradiction is held without creating a commerce task',()=>{
 const r=checked('Build a website. Store order history. Do not store order history.')
 assert(r.scopeIntelligence.issues.some(i=>i.kind==='storage-conflict'&&i.evidence.length===2))
 assert(!r.tasks.includes('Store')&&!r.tasks.includes('Data storage'))
 assert(r.tasks.includes('Website'))
})

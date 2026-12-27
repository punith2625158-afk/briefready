const test=require('node:test'),assert=require('node:assert/strict')
const review=require('./dist/integrated-review')
const run=s=>{const r=review(s);assert(r.facts.every(f=>s.slice(f.at,f.at+f.quote.length)===f.quote));assert(r.conflicts.every(c=>c.evidence.every(e=>s.slice(e.at,e.at+e.quote.length)===e.quote)));return r}
test('explicit optional filter and booking feature wrappers remain unconfirmed',()=>{
 for(const [phrase,id] of [['The filter feature is optional','Filters'],['A booking feature is optional','Booking'],['The search feature will be optional','Search']]){
  const r=run('Build a website. '+phrase+'.')
  assert(!r.tasks.includes(id),id+' is incorrectly confirmed');assert(r.tasks.includes('Website'));assert(r.facts.some(f=>f.id===id&&f.kind==='Unclear'&&f.quote===phrase))
 }
})
test('standalone coordinated optional features are all unconfirmed',()=>{
 for(const [p,ids] of [['Search and filters are optional',['Search','Filters']],['Search, filters and chat are optional',['Search','Filters','Chat']]]){
  const r=run('Build a website. '+p+'.');for(const id of ids){assert(!r.tasks.includes(id),id+' is optional');assert(r.facts.some(f=>f.id===id&&f.kind==='Unclear'&&f.quote===p))};assert(r.tasks.includes('Website'))
 }
})
test('a contradictory explicit request and optional list hold only matched feature',()=>{
 for(const p of ['Add search. Search and filters are optional.','Search and filters are optional. Add search.']){
  const r=run('Build a website. '+p);assert(!r.tasks.includes('Search'));assert(!r.tasks.includes('Filters'));assert(r.tasks.includes('Website'));assert(r.conflicts.some(c=>c.type==='Optional or required'&&c.affected.includes('Search')))
 }
})
test('optional suffix does not negate independent required feature',()=>{
 const r=run('Build a website. Add search. The filter feature is optional.')
 assert(r.tasks.includes('Search')&&r.tasks.includes('Website'));assert(!r.tasks.includes('Filters'))
})
test('required list and standalone feature prohibition retain polarity',()=>{
 let r=run('Build a website. Search and filters are required.');assert(r.tasks.includes('Search')&&r.tasks.includes('Filters'))
 r=run('Build a website. The booking feature must not be enabled.');assert(!r.tasks.includes('Booking'));assert(r.facts.some(f=>f.id==='Booking'&&f.kind==='Excluded'))
})
test('booking system already deployed is context, not newly commissioned work',()=>{
 const r=run('Build an app. The booking system is already deployed. Add notifications.')
 assert(r.tasks.includes('App')&&r.tasks.includes('Notifications'));assert(!r.tasks.includes('Booking'));assert(r.facts.some(f=>f.id==='Existing work'&&f.quote==='The booking system is already deployed'))
})
test('channel-unspecified appointment reminders do not commission booking',()=>{
 const r=run('Build a clinic dashboard. Add appointment reminders.')
 assert(r.tasks.includes('Dashboard')&&r.tasks.includes('Reminders'));assert(!r.tasks.includes('Booking'))
})
test('reminder qualification does not lose an independently requested booking feature',()=>{
 const r=run('Build a booking website. Add appointment reminders.')
 assert(r.tasks.includes('Website')&&r.tasks.includes('Booking')&&r.tasks.includes('Reminders'))
})

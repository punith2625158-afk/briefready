const test=require('node:test'),assert=require('node:assert/strict')
const review=require('./dist/integrated-review')
function checked(source){
 const r=review(source)
 assert(r.facts.every(f=>source.slice(f.at,f.at+f.quote.length)===f.quote))
 assert(r.scopeIntelligence.issues.every(i=>i.evidence.every(e=>source.slice(e.at,e.at+e.quote.length)===e.quote)))
 return r
}
test('clinic launch approval is a release blocker with a specific question, not a build hold',()=>{
 const s='Build an appointment booking website for a physiotherapy practice. Collect name and phone. Send appointment reminders via SMS. Do not send email. Launch must wait until the clinic approves the content. Budget up to ₹45,000.'
 const r=checked(s)
 assert(r.scopeIntelligence.issues.some(i=>i.kind==='approval-pending'&&i.blocking&&i.tasks.includes('Launch')&&i.evidence.some(e=>e.quote==='Launch must wait until the clinic approves the content')))
 assert(r.scopeIntelligence.blockedTasks.includes('Launch'))
 assert(!r.scopeIntelligence.blockedTasks.includes('Website'))
 assert(r.tasks.includes('Website')&&r.tasks.includes('Booking')&&r.tasks.includes('Reminders'))
 assert(r.readiness.items.some(i=>i.id==='Launch'&&i.status==='blocked'))
 assert(r.readiness.items.find(i=>i.id==='Website').checks.find(c=>c.id==='dependencies').state==='pass')
 assert(r.questions.some(q=>q.q.includes('by the clinic')&&q.q.includes('before launch')))
 assert(!r.questions.some(q=>q.id==='Budget'))
})
test('generic launch approval preserves independent app and website work',()=>{
 const r=checked('Build a website and an app. Launch must wait until Priya approves final copy.')
 assert(r.scopeIntelligence.blockedTasks.includes('Launch'))
 assert(!r.scopeIntelligence.blockedTasks.includes('Website')&&!r.scopeIntelligence.blockedTasks.includes('App'))
 assert(r.tasks.includes('Website')&&r.tasks.includes('App'))
 assert(r.questions.some(q=>q.q.includes('by Priya')))
})
test('questioned and tentative launch language is not an established approval gate',()=>{
 for(const text of [
  'Launch must wait until the clinic approves the content?',
  'Launch must wait until the clinic approves the content ?',
  'Launch must wait until the clinic approves the content if needed.',
  'Launch may wait until clinic approves content.'
 ]){
  const r=checked('Build a website. '+text)
  assert(!r.scopeIntelligence.issues.some(i=>i.kind==='approval-pending'))
  assert(!r.scopeIntelligence.blockedTasks.includes('Launch'))
 }
})
test('generic launch gate does not override a real website prohibition',()=>{
 const r=checked('Build a website. Launch must wait until the clinic approves content. Do not build website.')
 assert(r.scopeIntelligence.blockedTasks.includes('Launch'))
 assert(!r.tasks.includes('Website'))
 assert(r.conflicts.some(c=>c.type==='Website'))
})
test('an explicit budget maximum no longer gets a redundant clarification',()=>{
 for(const text of ['Budget up to ₹45,000.','Budget up to $5,000. Budget at least $4,000.']){
  const r=checked('Build a website. '+text)
  assert(r.facts.some(f=>f.id==='Budget'&&f.kind==='Constraint'&&f.mode==='maximum'))
  assert(!r.questions.some(q=>q.id==='Budget'))
 }
})
test('mixed ambiguous budget wording is still clarified using the unresolved wording',()=>{
 const r=checked('Build website. Budget up to ₹45,000. Budget up to ₹20,000 if approved.')
 assert(r.facts.some(f=>f.id==='Budget'&&f.kind==='Unclear'&&f.quote==='Budget up to ₹20,000 if approved'))
 assert(r.questions.some(q=>q.id==='Budget'&&q.q.includes('₹20,000 if approved')))
 assert(r.facts.some(f=>f.id==='Budget'&&f.kind==='Constraint'&&f.amount===45000))
})
test('incompatible bounds and mixed currencies retain their clarification questions',()=>{
 for(const [text,kind] of [
  ['Budget up to ₹45,000. Budget at least ₹50,000.','budget-conflict'],
  ['Budget up to ₹45,000. Budget at least $400.','budget-currency-uncertain']
 ]){
  const r=checked('Build a website. '+text)
  assert(r.scopeIntelligence.issues.some(i=>i.kind===kind))
  assert(r.questions.some(q=>q.q.includes(kind==='budget-conflict'?'compatible limits':'currency is authoritative')))
 }
})
test('a questioned budget maximum is not confirmed as a constraint',()=>{
 for(const suffix of ['?',' ?']){
  const r=checked('Build website. Budget up to ₹45,000'+suffix)
  assert(r.facts.some(f=>f.id==='Budget'&&f.kind==='Unclear'))
  assert(!r.facts.some(f=>f.id==='Budget'&&f.kind==='Constraint'))
  assert(r.questions.some(q=>q.id==='Budget'))
 }
})

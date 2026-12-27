const test=require('node:test'),assert=require('node:assert/strict')
const review=require('./dist/integrated-review')
function analyze(source){
 const r=review(source)
 assert(r.facts.every(f=>source.slice(f.at,f.at+f.quote.length)===f.quote),'source evidence')
 return r
}
test('optional payment processing does not become a confirmed task',()=>{
 for(const phrase of ['Payment processing is optional','Payment processing will be optional']){
  const r=analyze('Build a ticketing website. '+phrase+'.')
  assert(r.facts.some(f=>f.id==='Payments'&&f.kind==='Unclear'&&f.quote===phrase))
  assert(!r.tasks.includes('Payments'))
  assert(r.tasks.includes('Website'))
 }
})
test('an explicitly requested payment-processing feature stays actionable',()=>{
 const r=analyze('Build a website. Payment processing is required.')
 assert(r.facts.some(f=>f.id==='Payments'&&f.kind==='Required'&&f.quote.toLowerCase()==='payment processing'))
 assert(r.tasks.includes('Payments'))
 assert(r.tasks.includes('Website'))
})
test('payment processing passive prohibition remains excluded',()=>{
 const r=analyze('Build a website. Payment processing must not be enabled.')
 assert(r.facts.some(f=>f.id==='Payments'&&f.kind==='Excluded'))
 assert(!r.tasks.includes('Payments'))
})
test('the same payment-processing feature cannot be both required and optional',()=>{
 for(const clauses of [
  'Add payment processing. Payment processing is optional.',
  'Payment processing is optional. Add payment processing.',
  'Add payment processing. Payment processing will be optional.',
  'Payment processing will be optional. Add payment processing.'
 ]){
  const r=analyze('Build a website. '+clauses)
  assert(r.conflicts.some(c=>c.type==='Optional or required'&&c.evidence.length===2))
  assert(!r.tasks.includes('Payments'))
  assert(r.tasks.includes('Website'))
 }
})
test('optional child processing does not remove the parent website',()=>{
 const r=analyze('Build a website with payment processing. Payment processing is optional.')
 assert(r.conflicts.some(c=>c.type==='Optional or required'))
 assert(!r.tasks.includes('Payments'))
 assert(r.tasks.includes('Website'))
})
test('payment facts still coexist with independent features',()=>{
 const r=analyze('Build a website. Add payment processing and a contact form. No login.')
 assert(r.tasks.includes('Payments'))
 assert(r.tasks.includes('Contact form'))
 assert(r.tasks.includes('Website'))
 assert(!r.tasks.includes('Login'))
})

test('payment gateway is a complete feature, including optional and excluded wording',()=>{
 const original='Build a website. Payment gateway is optional.'
 const r=analyze(original)
 assert(r.facts.some(f=>f.id==='Payments'&&f.kind==='Unclear'&&f.quote==='Payment gateway is optional'))
 assert(!r.tasks.includes('Payments'))
 assert(r.tasks.includes('Website'))
 const excluded=analyze('Build a website. Payment gateway must not be enabled.')
 assert(excluded.facts.some(f=>f.id==='Payments'&&f.kind==='Excluded'))
 assert(!excluded.tasks.includes('Payments'))
})
test('payment gateway requested and marked optional creates a conflict in either order',()=>{
 for(const clauses of ['Add payment gateway. Payment gateway is optional.','Payment gateway will be optional. Add payment gateway.']){
  const r=analyze('Build a website. '+clauses)
  assert(r.conflicts.some(c=>c.type==='Optional or required'&&c.evidence.length===2))
  assert(!r.tasks.includes('Payments'))
  assert(r.tasks.includes('Website'))
 }
})

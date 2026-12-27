const test=require('node:test'),assert=require('node:assert/strict')
const review=require('./dist/integrated-review')
function checked(source){
 const r=review(source)
 assert(r.facts.every(f=>source.slice(f.at,f.at+f.quote.length)===f.quote))
 assert(r.scopeIntelligence.issues.every(i=>i.evidence.every(e=>source.slice(e.at,e.at+e.quote.length)===e.quote)))
 return r
}
test('optional chat feature stays outside confirmed work',()=>{
 for(const phrase of ['A chat feature is optional','A live chat feature will be optional']){
  const r=checked('Build a website. '+phrase+'.')
  assert(r.facts.some(f=>f.id==='Chat'&&f.kind==='Unclear'&&f.quote===phrase))
  assert(!r.tasks.includes('Chat'))
  assert(r.tasks.includes('Website'))
  assert(r.questions.some(q=>q.id==='Chat'))
 }
})
test('an explicit chat-feature request and optional wording conflict in either order',()=>{
 for(const phrase of ['Add chat feature. Chat feature is optional.','Chat feature is optional. Add chat feature.']){
  const r=checked('Build a website. '+phrase)
  assert(r.conflicts.some(c=>c.type==='Optional or required'&&c.evidence.length===2))
  assert(!r.tasks.includes('Chat'))
  assert(r.tasks.includes('Website'))
 }
})
test('required, prohibited and conditional chat-feature language preserves polarity',()=>{
 const positive=checked('Build a website. Chat feature is required.')
 assert(positive.tasks.includes('Chat')&&positive.tasks.includes('Website'))
 assert(positive.facts.some(f=>f.id==='Chat'&&f.kind==='Required'&&f.quote==='Chat feature'))
 const negative=checked('Build a website. Chat feature must not be enabled.')
 assert(negative.facts.some(f=>f.id==='Chat'&&f.kind==='Excluded'))
 assert(!negative.tasks.includes('Chat')&&negative.tasks.includes('Website'))
 const conditional=checked('Build a website with chat feature if approved.')
 assert(conditional.facts.some(f=>f.id==='Chat'&&f.kind==='Unclear'))
 assert(!conditional.tasks.includes('Chat')&&conditional.tasks.includes('Website'))
})
test('store order history is data storage, never a new commerce deliverable',()=>{
 const r=checked('Build a website. Store order history.')
 assert(r.facts.some(f=>f.id==='Data storage'&&f.field==='order history'&&f.kind==='Required'&&f.quote==='Store order history'))
 assert(r.tasks.includes('Data storage'))
 assert(!r.tasks.includes('Store'))
})
test('explicit commerce and storage of order history remain independent of card exclusions',()=>{
 const r=checked('Build an ecommerce website. Store order history. Never store credit card numbers.')
 assert(r.tasks.includes('Store')&&r.tasks.includes('Website'))
 assert(r.facts.some(f=>f.id==='Data storage'&&f.field==='order history'&&f.kind==='Required'))
 assert(r.facts.some(f=>f.id==='Data storage'&&f.field==='card numbers'&&f.kind==='Excluded'))
 assert(!r.scopeIntelligence.issues.some(i=>i.kind==='storage-conflict'))
})
test('order-history storage conflict is held without hiding independent deliverables',()=>{
 const r=checked('Build a website. Store order history. Do not store order history.')
 assert(r.scopeIntelligence.issues.some(i=>i.kind==='storage-conflict'&&i.evidence.length===2))
 assert(!r.tasks.includes('Data storage')&&!r.tasks.includes('Store'))
 assert(r.tasks.includes('Website'))
})
test('order history exclusion does not prohibit distinct order identifiers',()=>{
 const r=checked('Build a website. Do not store order history. Store order identifiers.')
 assert(r.facts.some(f=>f.id==='Data storage'&&f.field==='order history'&&f.kind==='Excluded'))
 assert(r.facts.some(f=>f.id==='Data storage'&&f.field==='order identifiers'&&f.kind==='Required'))
 assert(!r.scopeIntelligence.issues.some(i=>i.kind==='storage-conflict'))
})
test('questioned or conditional order history is not confirmed as storage or commerce work',()=>{
 for(const phrase of ['Store order history?','Store order history if approved.','Retain order history for 30 days?']){
  const r=checked('Build a website. '+phrase)
  assert(!r.tasks.includes('Data storage')&&!r.tasks.includes('Store'))
  assert(!r.facts.some(f=>(f.id==='Data storage'||f.id==='Retention')&&f.field==='order history'&&f.kind!=='Unclear'))
 }
})
test('explicit retention and earlier deletion of order history are incompatible',()=>{
 const r=checked('Build a website. Retain order history for 30 days. Delete order history after 10 days.')
 assert(r.scopeIntelligence.issues.some(i=>i.kind==='retention-conflict'&&i.evidence.length===2))
 assert(r.tasks.includes('Website'))
})

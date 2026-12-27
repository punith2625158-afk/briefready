const test=require('node:test')
const assert=require('node:assert/strict')
const review=require('./dist/integrated-review')
const cases=[
 ['A blog is a possibility','Blog'],
 ['Search is under consideration','Search'],
 ["We haven't decided whether to include payment processing",'Payments'],
 ["We don't know whether to include a booking feature",'Booking'],
 ['The client has not approved adding live chat','Chat'],
 ['Add search once the client approves','Search'],
 ['A gallery remains under consideration','Gallery'],
 ['The team has not yet decided whether to add filters','Filters'],
 ['We do not know whether to include login','Login'],
 ['We haven’t decided whether to add file upload','File upload'],
 ['Include a blog once written approval is received','Blog']
]
for(const [phrase,id] of cases)test('Unsettled: '+phrase,()=>{
 const source='Build a website. '+phrase+'.'
 const result=review(source)
 assert(result.tasks.includes('Website'))
 assert(!result.tasks.includes(id),'Unapproved feature must not become a task')
 assert(result.facts.some(f=>f.id===id&&f.kind==='Unclear'&&f.quote===phrase),'Preserve exact uncertain evidence')
 assert(!result.facts.some(f=>f.id===id&&(f.kind==='Required'||f.kind==='Excluded')))
 assert(result.questions.some(q=>q.id===id||q.q.includes(id.toLowerCase())||q.q.includes(phrase)))
 for(const f of result.facts)assert.equal(source.slice(f.at,f.at+f.quote.length),f.quote)
})
for(const [phrase,id,kind] of [
 ['Add a blog','Blog','Required'],['No blog','Blog','Excluded'],
 ['Search is required','Search','Required'],
 ['The booking feature must not be enabled','Booking','Excluded'],
 ['Add search. Search should be fast','Search','Required'],
 ['Add a search feature once a day','Search','Required'],
 ['Include filters. Search is under consideration','Filters','Required'],
 ['Add search and also add filters','Filters','Required']
])test('Unchanged polarity: '+phrase,()=>{
 const source='Build a website. '+phrase+'.'
 const result=review(source)
 assert(result.tasks.includes('Website'))
 assert(result.facts.some(f=>f.id===id&&f.kind===kind))
 assert.equal(result.tasks.includes(id),kind==='Required')
 for(const f of result.facts)assert.equal(source.slice(f.at,f.at+f.quote.length),f.quote)
})
test('Explicitly tentative feature listing is unconfirmed',()=>{
 const s='Build a website. Product reviews are tentative.'
 const r=review(s)
 assert(r.tasks.includes('Website')&&!r.tasks.includes('Reviews'))
 assert(r.facts.some(f=>f.kind==='Unclear'&&f.id==='Reviews'&&f.quote==='Product reviews are tentative'))
})
test('Explicit project exclusion does not commission the excluded feature',()=>{
 const s='Build a website. The map is not part of this project.'
 const r=review(s)
 assert(r.tasks.includes('Website')&&!r.tasks.includes('Map'))
 assert(r.facts.some(f=>f.kind==='Excluded'&&f.id==='Map'&&f.quote==='The map is not part of this project'))
})
test('Approval-only condition asks about the unresolved decision, not known owner',()=>{
 const r=review('Build a website. Add search once the client approves.')
 assert(r.questions.some(q=>q.id==='Search'&&/approval/.test(q.q)&&/granted/.test(q.q)))
})

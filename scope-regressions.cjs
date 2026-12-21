const {test}=require('node:test')
const assert=require('node:assert/strict')
const review=require('./dist/review')
const drafts=require('./dist/drafts')
const rows=require('./qa/scope-cases.json')
const kind={'+':'Required','-':'Excluded','?':'Unclear','=':'Constraint','@':'Owner'}
for(const [group,source,checks] of rows)test(group+': '+source,()=>{
 const result=review(source)
 for(const c of checks){
  const [name,field]=c.slice(1).split(':')
  const match=()=>result.facts.some(f=>f.id===name&&(!field||f.field===field)&&f.kind===kind[c[0]])
  if(c[0]==='!')assert(result.gaps.includes(name),c)
  else if(c[0]==='~')assert(!(name==='task'?result.tasks.includes(field):name==='confirmed'?result.facts.some(f=>f.id===field&&f.kind!=='Unclear'):result.gaps.includes(name)),c)
  else assert(match(),c)
 }
 for(const f of result.facts)assert.equal(source.slice(f.at,f.at+f.quote.length),f.quote)
 for(const id of result.tasks)assert(result.facts.some(f=>f.id===id&&f.kind==='Required'))
})
test('a staged launch is a release decision rather than an invented contradiction',()=>{
 const r=review('Build a five-page website. Launch three first.')
 assert(r.questions[0].q.includes('first delivery'))
 assert(!drafts.make(r)[2].includes('[ ] Build the website (five pages)'))
})
test('preserve distinct requirements outside feature vocabulary, including individual holds',()=>{
 const s='Build a mobile app. Customers must be able to change their phone number. Staff must manage expense requests.'
 const r=review(s)
 const f=r.facts.filter(x=>x.id==='User action')
 assert.equal(f.length,2)
 const checklist=drafts.make(r)[2]
 assert(checklist.includes('change their phone number'))
 assert(checklist.includes('manage expense requests'))
 const held=review(s,new Set(['User action · Action 1']))
 assert(!held.facts.some(x=>x.id==='User action'&&x.field==='Action 1'&&x.kind==='Required'))
 assert(held.facts.some(x=>x.id==='User action'&&x.field==='Action 2'&&x.kind==='Required'))
})
test('independent vague terms keep separate clarification questions',()=>{
 const r=review('A modern website. Keep it secure and simple.')
 for(const word of ['modern','secure','simple']) assert(r.questions.some(q=>q.q.includes('“'+word+'”')))
})

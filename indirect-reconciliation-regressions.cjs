const test=require('node:test'),assert=require('node:assert/strict')
const review=require('./dist/integrated-review')
const run=s=>{const r=review(s);for(const f of r.facts)assert.equal(s.slice(f.at,f.at+f.quote.length),f.quote);for(const c of r.conflicts)for(const e of c.evidence)assert.equal(s.slice(e.at,e.at+e.quote.length),e.quote);return r}
for(const s of ['Build a website. Add search. Search is under consideration.','Build a website. Search is under consideration. Add search.','Build a website with search. Search is under consideration.','Build a website. Add search. Search is under consideration. Notifications depend on search. Add notifications.'])test('Unsettled same feature: '+s,()=>{
 const r=run(s);assert(r.tasks.includes('Website'));assert(!r.tasks.includes('Search'))
 assert(r.conflicts.some(c=>c.affected.includes('Search')&&c.evidence.length===2))
 assert(r.questions.some(q=>q.id==='Search'&&/required.*undecided/i.test(q.q)))
 if(s.includes('Notifications depend on search'))assert(!r.tasks.includes('Notifications'))
})
for(const s of ['Build a website. The client has not decided about search.','Build a website. We haven’t yet decided about a blog.'])test('Undecided about: '+s,()=>{
 const id=s.includes('search')?'Search':'Blog';const r=run(s);assert(r.tasks.includes('Website'));assert(!r.tasks.includes(id));assert(r.facts.some(f=>f.id===id&&f.kind==='Unclear'));assert(!r.facts.some(f=>f.id===id&&f.kind==='Excluded'))
})
for(const [s,task,kind] of [
 ['Build a website. Add search. Filters are under consideration.','Search','Required'],
 ['Build a website. Add search. No filters.','Filters','Excluded'],
 ['Build a website. Add a blog. Search is under consideration.','Blog','Required'],
 ['Build a website. Add search once the client approves.','Search','Unclear'],
 ['Build a website. Add search once a day.','Search','Required'],
 ['Build a website. Add search. The client has approved adding search.','Search','Required']
])test('Unchanged explicit semantics: '+s,()=>{const r=run(s);assert(r.tasks.includes('Website'));assert(r.facts.some(f=>f.id===task&&f.kind===kind));assert.equal(r.tasks.includes(task),kind==='Required')})

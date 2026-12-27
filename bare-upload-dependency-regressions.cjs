const test=require('node:test'),assert=require('node:assert/strict')
const review=require('./dist/integrated-review')
const run=s=>{const r=review(s);assert(!r.limited);for(const f of r.facts)assert.equal(s.slice(f.at,f.at+f.quote.length),f.quote);for(const i of r.inference||[])for(const e of i.evidence)assert.equal(s.slice(e.at,e.at+e.quote.length),e.quote);return r}
const blocked=(r,id)=>assert(r.readiness.items.find(i=>i.label===id)?.checks.some(c=>c.id==='dependencies'&&c.state==='blocked'),id+' readiness must show the blocker')
for(const s of [
 'Add login. Add file uploads. Login depends on uploads. Uploads depend on login.',
 'Add login. Add uploads. Uploads depend on login. Login depends on uploads.',
 'Add login. Add file upload. Login depends on file upload. File upload depends on login.'
])test('Exact upload cycle: '+s,()=>{
 const r=run(s);assert.deepEqual(r.graph.cycleNodes,['File upload','Login']);assert.deepEqual(r.graph.blockedTasks,['File upload','Login']);assert.equal(r.graph.edges.length,2);assert(!r.tasks.includes('Login')&&!r.tasks.includes('File upload'));blocked(r,'Login');blocked(r,'File upload')
 assert(r.questions.some(q=>q.q.includes('circular dependency')))
})
for(const s of [
 'Add login. Login depends on uploads. No uploads.',
 'Add login. Login depends on uploads. Do not support uploads.',
 'Add login. Login depends on file uploads. No file uploads.',
 'Add login. Login depends on file upload. No file upload.'
])test('Exact excluded upload prerequisite: '+s,()=>{
 const r=run(s);assert(!r.tasks.includes('Login')&&!r.tasks.includes('File upload'));assert(r.graph.blockedTasks.includes('Login'));assert(r.facts.some(f=>f.id==='File upload'&&f.kind==='Excluded'));blocked(r,'Login');assert(r.questions.some(q=>/excluded work/.test(q.q)))
})
test('Blocked prerequisite propagates through an explicit transitive path',()=>{
 const r=run('Add login. Add notifications. Login depends on uploads. Notifications depend on login. No uploads.')
 assert(!r.tasks.includes('Login')&&!r.tasks.includes('Notifications'));for(const id of ['Login','Notifications']){assert(r.graph.blockedTasks.includes(id));blocked(r,id)}
})
test('Explicit positive upload relationship is not a false blocker',()=>{
 const r=run('Add login. Add uploads. Uploads depend on login.')
 assert(r.tasks.includes('Login')&&r.tasks.includes('File upload'));assert(!r.graph.blockedTasks.length);assert.deepEqual(r.graph.edges,[{task:'File upload',requires:'Login'}])
})
test('A mention and an uncertain question do not commission an uploads feature',()=>{
 for(const s of ['Build a website. Existing uploads are handled elsewhere.','Build a website. Show uploads count in reports.','Build a website. Add uploads?']){
  const r=run(s);assert(r.tasks.includes('Website'));assert(!r.tasks.includes('File upload'));assert(!r.graph.edges.length)
 }
})
test('Prerequisite-only upload wording does not commission upload work',()=>{
 const r=run('Add login. Login depends on uploads.')
 assert(!r.tasks.includes('File upload'));assert(r.graph.blockedTasks.includes('Login'))
})

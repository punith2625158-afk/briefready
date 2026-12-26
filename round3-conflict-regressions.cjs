'use strict'
const {test}=require('node:test')
const assert=require('node:assert/strict')
const review=require('./dist/review'), W=require('./dist/workflow'), D=require('./dist/drafts')
const check=(s,r)=>{for(const f of r.facts)assert.equal(s.slice(f.at,f.at+f.quote.length),f.quote);for(const c of r.conflicts||[])for(const e of c.evidence)assert.equal(s.slice(e.at,e.at+e.quote.length),e.quote)}
test('one website page-count conflict pauses it, preserves full clauses and independent contact form',()=>{
 const s='Build a three-page website. Add a contact form. Make the site five pages.'
 const r=review(s);check(s,r)
 assert.deepEqual(r.tasks,['Contact form'])
 const c=r.conflicts.find(c=>c.type==='Page counts')
 assert.deepEqual(c.affected,['Website'])
 assert.deepEqual(c.evidence.map(e=>e.quote),['Build a three-page website','Make the site five pages'])
 assert(r.graph.blockedTasks.includes('Website'))
 assert(!D.make(r)[2].split('\n').some(l=>l.startsWith('[ ]')&&/website/i.test(l)))
})
test('separate project scopes and compatible bounds remain available',()=>{
 for(const s of ['Build a three-page website. Design a five-page brochure.','Build a three-page website. At most five pages.','Build a five-page website. At least three pages.']){
  const r=review(s);check(s,r);assert(r.tasks.includes('Website'));assert(!r.conflicts.some(c=>c.type==='Page counts'))
 }
 const r=review('Design a three-page brochure. Build a five-page website.')
 assert.match(D.make(r)[2],/website \(five pages\)/)
 assert(!D.make(r)[2].includes('website (three pages)'))
})
test('incompatible bounds hold only the named deliverable',()=>{
 const s='Build a website. At least five pages. At most three pages. Add a gallery.'
 const r=review(s);check(s,r);assert(!r.tasks.includes('Website'));assert(r.tasks.includes('Gallery'))
})
test('explicit launch dates conflict; prerequisites for launch keep exact source clauses',()=>{
 for(const s of ['Build a website. Launch on 10 January 2027. Launch on 25 January 2027. Add a gallery.','Build a website. Final launch is 2027-05-06. Client will provide required copy on 2027-05-08. Add a gallery.']){
  const r=review(s);check(s,r);assert(!r.tasks.includes('Website'));assert(r.tasks.includes('Gallery'));assert(r.conflicts.some(c=>c.evidence.length===2))
 }
 assert(review('Build a website. Launch on 10 January 2027. Launch date is 2027-01-10.').tasks.includes('Website'))
})
test('explicit dependencies do not create tasks from mentions in either order',()=>{
 for(const s of ['Build a dashboard. Export depends on login. Maybe add login.','Maybe add login. Export depends on login. Build a dashboard.','Build a dashboard. Add export. Export depends on login.','Build a dashboard. Add export. Export depends on login. No login.']){
  const r=review(s);check(s,r);assert.deepEqual(r.tasks,['Dashboard'])
  assert(r.graph.blockedTasks.includes('Export'))
  assert(r.dependencies.some(d=>d.task==='Export'))
 }
 for(const s of ['Build a dashboard. Add export. Export depends on login. Login already exists.','Login already exists. Build a dashboard. Add export. Export depends on login.']){
  const r=review(s);check(s,r);assert(r.tasks.includes('Export'));assert(!r.tasks.includes('Login'))
 }
 assert(review('Build a dashboard. Add export. Export depends on login. Add login.').tasks.includes('Export'))
})
test('role and format restrictions are scoped; aliases still conflict',()=>{
 for(const s of ['Managers can export CSV. Interns cannot export CSV.','Managers can export CSV. Managers cannot export PDF.','Allow admins to export PDF. Do not allow admins to export CSV.']){
  const r=review(s);check(s,r);assert(r.tasks.includes('Export'));assert(!r.conflicts.some(c=>c.type==='Export'))
 }
 for(const s of ['Managers can export CSV. Managers cannot export CSV.','Managers can export Excel. Managers cannot export XLSX.']){
  const r=review(s);check(s,r);assert(!r.tasks.includes('Export'));assert(r.conflicts.some(c=>c.type==='Export'))
 }
})
test('reply resolves a page-count conflict and undo restores the exact hold',()=>{
 const s=W.create('Build a three-page website. Add a contact form. Make the site five pages.')
 const p=W.preview(s,'Make the website six pages.',{mode:'pages'})
 assert(!p.before.tasks.includes('Website'));assert(p.after.tasks.includes('Website'))
 assert.deepEqual(p.diff.added,['Website']);assert(p.after.tasks.includes('Contact form'))
 const accepted=W.commit(s,p)
 assert.equal(accepted.original,s.original)
 assert(W.audit(accepted).report.tasks.includes('Website'))
 assert(!W.audit(W.undo(accepted)).report.tasks.includes('Website'))
})
test('field-level conflict does not demote unrelated field or independent task',()=>{
 const r=review('Build a website. Collect name and email. Never collect email.')
 assert(r.tasks.includes('Website'))
 assert(r.facts.some(f=>f.field==='name'&&f.kind==='Required'))
 assert(r.facts.some(f=>f.field==='email address'&&f.conflict))
})
test('Round 2 audit exact permission wording includes role and report format',()=>{
 const prefix='Build a dashboard. Managers can export CSV reports. '
 for(const deny of ['Interns cannot export CSV reports.','Managers cannot export PDF reports.']){
  const r=review(prefix+deny);check(prefix+deny,r);assert(r.tasks.includes('Export'))
  assert(r.facts.some(f=>f.id==='Export'&&f.kind==='Required'&&f.quote==='Managers can export CSV reports'))
 }
 const deny='Managers cannot export CSV reports.'
 const r=review(prefix+deny);assert(r.conflicts[0].evidence.every(e=>/Managers (can|cannot) export CSV reports/.test(e.quote)));assert(!r.tasks.includes('Export'))
})
test('Round 2 audit exact available and explicitly commissioned login cases',()=>{
 const r=review('Build a dashboard. Export depends on login. Login is already available.')
 assert.deepEqual(r.tasks,['Dashboard','Export'])
 assert(r.facts.some(f=>f.id==='Existing work'&&f.quote==='Login is already available'))
 assert.deepEqual(review('Build a dashboard. Add login. Export depends on login.').tasks,['Dashboard','Login','Export'])
 for(const s of ['Build a dashboard. Export depends on login. Maybe add login.','Build a dashboard. Maybe add login. Export depends on login.']){
  const r=review(s);assert.deepEqual(r.tasks,['Dashboard']);assert(r.graph.blockedTasks.includes('Export'));assert(r.graph.blockedTasks.includes('Login'))
 }
})
test('Round 2 audit different deliverable quantities remain explicit in handoff',()=>{
 for(const s of ['Build a 3-page website. The mobile app has 5 pages.','Build a 3-page website. Also deliver a 5-page brochure.']){
  const r=review(s);assert.equal(r.conflicts.length,0)
  const draft=D.make(r)[2];assert.match(draft,/website \(3 pages\)/);assert.match(draft,/(?:app|brochure) \(5 pages\)/i)
 }
})
test('negative wording on maximum is a compatible bound, not a forbidden quantity',()=>{
 const r=review('Build a website. Include 3 pages. Do not include more than 5 pages.')
 assert(r.tasks.includes('Website'));assert(r.facts.some(f=>f.id==='Pages'&&f.quantity?.operator==='at most'&&f.quantity.value===5))
 const clash=review('Build a website. Include 7 pages. Do not include more than 5 pages.')
 assert(!clash.tasks.includes('Website'));assert(clash.conflicts.some(c=>c.type==='Page counts'))
})

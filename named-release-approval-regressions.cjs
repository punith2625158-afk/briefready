'use strict'
const test=require('node:test'),assert=require('node:assert/strict')
const review=require('./dist/integrated-review')
function run(source){
 const r=review(source);assert(!r.limited)
 for(const i of r.scopeIntelligence.issues)for(const e of i.evidence)assert.equal(source.slice(e.at,e.at+e.quote.length),e.quote)
 return r
}
const launch=r=>r.scopeIntelligence.blockedTasks.includes('Launch')
for(const [s,independent] of [
 ['Build a website. Add a gallery. Our project manager needs to approve the design before launch.','Gallery'],
 ['Build an app. Add notifications. The compliance officer must approve the product images before release.','Notifications'],
 ['Build a website. Add a contact form. The school director shall approve the content before going live.','Contact form']
])test('Active named release approval: '+s,()=>{
 const r=run(s);assert(launch(r));assert(r.tasks.includes(independent));assert(!r.scopeIntelligence.blockedTasks.includes(independent))
 assert(r.scopeIntelligence.issues.some(i=>i.kind==='approval-pending'&&i.tasks.includes('Launch')))
})
test('Only exact actor and asset approval can clear an active launch prerequisite',()=>{
 const gate='Build a website. Add a gallery. The project manager must approve the design before launch. '
 const accepted=run(gate+'The project manager has approved the design.')
 assert(!launch(accepted));assert(accepted.scopeIntelligence.edges.some(e=>e.task==='Launch'&&e.status==='stated'))
 for(const update of ['The client has approved the design.','The project manager has approved the content.','The project manager has not approved the design.','The project manager has approved the design. The project manager has revoked approval of the design.']){
  assert(launch(run(gate+update)),update)
 }
})
test('Nonmandatory, question, compound actors and post-release approval are not launch prerequisites',()=>{
 for(const gate of ['The manager may approve the design before launch.','The manager must approve the design before launch?','Either the manager or director must approve the design before launch.','The manager must approve the design after launch.']){
   const r=run('Build a website. Add a gallery. '+gate);assert(!launch(r),gate);assert(r.tasks.includes('Website')&&r.tasks.includes('Gallery'))
 }
})
test('Release gate without independent project scope does not commission build work',()=>{
 const r=run('The project manager must approve the design before launch.')
 assert(!r.tasks.includes('Website')&&!r.tasks.includes('Design'))
})

test('Reviewed exact client approval clears launch only, and undo reopens it',()=>{
 const W=require('./dist/workflow.js')
 const s=W.create('Build a website. Add a gallery. The project manager must approve the design before launch.')
 assert(launch(W.audit(s).report))
 const preview=W.preview(s,'The project manager has approved the design.',{mode:'append'})
 const accepted=W.commit(s,preview),b=W.audit(accepted)
 assert(!launch(b.report));assert(b.report.tasks.includes('Gallery'))
 assert(launch(W.audit(W.undo(accepted)).report))
})

test('Post-release obligation cannot erase a different pre-release gate',()=>{
 const r=run('Build a website. Add a gallery. The project manager must approve the design before launch. The school director must approve the content after launch.')
 assert(launch(r));assert(r.tasks.includes('Gallery'))
 assert(r.scopeIntelligence.issues.filter(i=>i.kind==='approval-pending').every(i=>!i.evidence.some(e=>e.quote.includes('after launch'))))
})

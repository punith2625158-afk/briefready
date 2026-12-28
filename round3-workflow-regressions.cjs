'use strict'
const {test}=require('node:test')
const assert=require('node:assert/strict')
const W=require('./dist/workflow')
const D=require('./dist/drafts')
const state=s=>W.audit(s).report
const orig='Build a three-page website. Add a contact form. No payments.'
test('reply preview is immutable and changes only page count after acceptance',()=>{
 const s=W.create(orig),p=W.preview(s,'Make it five pages.',{mode:'pages'})
 assert.equal(s.events.length,0)
 assert.match(D.make(p.before)[2],/three pages/)
 assert.match(D.make(p.after)[2],/five pages/)
 assert(p.after.tasks.includes('Contact form'));assert(!p.after.tasks.includes('Payments'))
 const next=W.commit(s,p)
 assert.equal(next.original,orig)
 assert.equal(next.events[0].replace[0].quote,'three-page')
 assert(state(next).facts.some(f=>f.id==='Pages'&&f.evidence.messageId==='reply-1'))
 for(const f of state(next).facts){
  const m=f.evidence.messageId==='original'?orig:next.events[0].text
  assert.equal(m.slice(f.evidence.start,f.evidence.end),f.evidence.quote)
 }
})
test('reject, accept, duplication, stale preview and undo',()=>{
 let s=W.create(orig),p=W.preview(s,'Make it five pages.',{mode:'pages'})
 s=W.commit(s,p,false)
 assert.equal(s.events[0].status,'rejected')
 assert.match(D.make(state(s))[2],/three pages/)
 assert.throws(()=>W.commit(s,p),/out of date/)
 s=W.commit(s,W.preview(s,'Make it five pages.',{mode:'pages'}))
 assert.throws(()=>W.preview(s,'Make it five pages.'),/already/)
 assert.match(D.make(state(s))[2],/five pages/)
 s=W.undo(s);assert.equal(s.events[1].status,'undone')
 assert.match(D.make(state(s))[2],/three pages/)
 assert.equal(W.deserialize(W.serialize(s)).version,s.version)
})
test('multiple accepted revisions and undo replay retain all source messages',()=>{
 let s=W.create(orig)
 for(const text of ['Make it five pages.','Make it seven pages.','Make it nine pages.'])s=W.commit(s,W.preview(s,text,{mode:'pages'}))
 s=W.undo(W.undo(s))
 assert.match(D.make(state(s))[2],/five pages/)
 const restored=W.deserialize(W.serialize(s))
 assert.deepEqual(restored,s)
 const next=W.commit(restored,W.preview(restored,'Make it six pages.',{mode:'pages'}))
 assert.match(D.make(state(next))[2],/six pages/)
 assert.deepEqual(W.deserialize(W.serialize(next)),next)
})
test('ambiguous page scope is refused; a selected clause supports arbitrary revision',()=>{
 let s=W.create('Build a three-page website. Design a two-page brochure. Add login.')
 assert.throws(()=>W.preview(s,'Make it five pages.',{mode:'pages'}),/Several deliverables/)
 const clause=W.clauses(W.effective(s)).find(x=>x.quote.includes('three-page'))
 s=W.commit(s,W.preview(s,'Build a five-page website.',{mode:'clause',clause}))
 assert(state(s).tasks.includes('Website'))
 assert(state(s).tasks.includes('Design'))
 assert(state(s).tasks.includes('Login'))
 assert(s.events[0].replace[0].quote.includes('three-page'))
})
test('malformed input and tampered history rejected',()=>{
 assert.throws(()=>W.create('   '))
 assert.throws(()=>W.preview(W.create(orig),'x'.repeat(3001)))
 const a=W.create(orig),s=W.commit(a,W.preview(a,'Make it five pages.',{mode:'pages'}))
 const data=JSON.parse(W.serialize(s));data.events[0].replace[0].start++
 assert.throws(()=>W.deserialize(JSON.stringify(data)),/Replacement/)
 assert.throws(()=>W.deserialize('{"schema":2}'),/Invalid/)
})
test('question ranking calculates marginal coverage, effort and deterministic ties',()=>{
 const q=[{id:'A',q:'Which criteria and how?',w:5},{id:'B',q:'Which date?',w:5},{id:'C',q:'What channel?',w:5}]
 const report={facts:[],graph:{edges:[{task:'B',requires:'A'},{task:'C',requires:'A'}],impact:[{prerequisite:'A',affected:[{task:'B'},{task:'C'}]}]}}
 const r=W.rankQuestions(q,report).eligible
 assert.equal(r[0].id,'A')
 assert.equal(r[0].covers.length,3);assert.equal(r[0].effort,2);assert.equal(r[0].priorityScore,1.5)
 assert.equal(r[1].priorityScore,0)
 assert.deepEqual(W.rankQuestions(q,report).eligible,r)
})
test('accepted answer removes an eligible question while undo restores it',()=>{
 let s=W.create('Build a website. Add a contact form.')
 const question=state(s).questions.find(q=>q.id==='Content owner')
 assert(question)
 let p=W.preview(s,'We will supply the copy and images.',{questionId:question.id})
 assert(state(s).questions.some(q=>q.id===question.id))
 s=W.commit(s,p)
 assert(!state(s).questions.some(q=>q.id===question.id))
 assert(state(s).answers.some(a=>a.id===question.id))
 assert(state(W.undo(s)).questions.some(q=>q.id===question.id))
})
test('readiness flags missing owner and acceptance rather than inventing them',()=>{
 const r=state(W.create('Build a website. Add login.'))
 assert(r.readiness.some(x=>x.id==='Website'&&!x.owners.length&&!x.criteria.length))
 assert(r.readiness.some(x=>x.id==='Login'&&!x.owners.length&&!x.criteria.length))
 assert.match(D.make(r)[2],/input owner to confirm; acceptance to confirm/)
})
test('hypothetical same-state quantity change exposes scoped values',()=>{
 const L=require('./dist/requirement-state.js'),r=require('./dist/review.js')
 const before='Build a three-page website.',after='Build a five-page website.'
 const a=r(before),b=r(after),diff=L.compareSnapshots(L.project(a,before),L.project(b,after),a,b)
 assert(diff.changes.some(c=>c.label==='Pages · Website'&&c.valueChanged&&c.beforeValues.join().includes('3')&&c.afterValues.join().includes('5')))
})
test('owner and acceptance metadata are source-bound and do not commission new tasks',()=>{
 let s=W.create('Build a website. Add login.')
 const text='Website input owner: marketing team. Website acceptance: gallery loads. Login input owner: security team. Login acceptance: valid accounts sign in.'
 s=W.commit(s,W.preview(s,text))
 const r=state(s);assert.deepEqual(r.tasks,['Website','Login']);assert(r.readiness.every(t=>t.owners.length===1&&t.criteria.length===1))
 assert(r.readiness.every(t=>t.owners[0].messageId==='reply-1'&&t.criteria[0].messageId==='reply-1'))
 assert.match(D.make(r)[2],/marketing team.*reply-1/)
 assert(state(W.undo(s)).readiness.every(t=>!t.owners.length&&!t.criteria.length))
})

test('live audit: direct channel reply settles the decision and undo restores it',()=>{
 const original='Build a simple appointment page. Collect name and email. Send reminders, but never send email.'
 for(const reply of ['Send SMS reminders.','Send WhatsApp reminders.','Send text message reminders.','Send push notification reminders.','Send reminders via SMS.']){
  let s=W.create(original)
  const p=W.preview(s,reply,{questionId:'Reminder channel'})
  assert(!p.after.questions.some(q=>q.id==='Reminder channel'),reply)
  assert(p.after.facts.some(f=>f.id==='Reminders'&&f.kind==='Required'&&f.evidence.messageId==='reply-1'),reply)
  s=W.commit(s,p)
  assert(state(s).answers.some(a=>a.id==='Reminder channel'))
  assert(state(s).facts.some(f=>f.id==='Outbound email'&&f.kind==='Excluded'))
  assert(state(W.undo(s)).questions.some(q=>q.id==='Reminder channel'))
 }
})
test('live audit: prohibited email reminder phrasing cannot activate the affected task',()=>{
 for(const reply of ['Send email reminders.','Send reminders via email.','Send reminders over email.']){
  const r=require('./dist/review')('Build a website. '+reply+' Never send email.')
  assert(!r.tasks.includes('Reminders'),reply)
  assert(r.tasks.includes('Website'))
  assert(r.questions.some(q=>q.id==='Reminder channel'))
 }
})
test('live audit: optional or prohibited channels do not resolve the decision',()=>{
 for(const reply of ['Maybe send SMS reminders.','Send SMS reminders or email reminders.','Do not send SMS reminders.']){
  const r=require('./dist/review')('Send reminders. '+reply)
  assert(!r.tasks.includes('Reminders')||r.questions.some(q=>q.id==='Reminder channel'),reply)
 }
})

test('restore preflights detailed drafts before replacing active workspace',()=>{
 const app=require('node:fs').readFileSync(require('node:path').join(__dirname,'dist/app.js'),'utf8')
 const restore=app.slice(app.indexOf("$('load-session').onchange=async"))
 const prepare=restore.indexOf('detail:Drafts.make(restored.report)')
 const replace=restore.indexOf('clearComposer();acceptanceRecords=records')
 assert(prepare>=0&&replace>prepare,'detailed draft generation must precede workspace mutation')
 assert.match(app,/nextDetail=prepared\?\.detail\|\|Drafts\.make\(next\)/)
})

'use strict'
// Independent acceptance criteria for the merged canonical workflow. Run with:
// BRIEFREADY_REPO=/path/to/candidate node --test convergence-workflow-regressions.cjs
// This tests the actual workflow and accepted-state behavior, not direct parser-only outputs.
const test=require('node:test')
const assert=require('node:assert/strict')
const path=require('node:path')
const repo=process.env.BRIEFREADY_REPO||process.cwd()
const W=require(path.join(repo,'dist/workflow.js'))
const audit=s=>W.audit(s)
const PAGE='Build a three-page website. Build a five-page website. Add a contact form.'
const HERO='Build a three-page website. Launch date must be January 4, 2027. Launch requires approved page copy from Priya. Priya will deliver approved page copy January 8, 2027.'
const states=s=>s.events.map(e=>[e.id,e.status])
const getq=(r,predicate)=>{const q=r.questions.find(predicate);assert.ok(q,'Expected clarification question not found');return q}
function pagePreview(s){
 const q=getq(audit(s).report,q=>q.w>=9&&/page|count/i.test(q.q))
 return W.preview(s,'Make it five pages.',{mode:'pages',questionId:q.id})
}
function sourceExact(s){
 const a=audit(s)
 const messages=new Map([['original',s.original],...s.events.filter(e=>e.status==='accepted').map(e=>[e.id,e.text])])
 function checked(e){
  assert.ok(e&&messages.has(e.messageId),'Evidence must point to an active message')
  assert.equal(messages.get(e.messageId).slice(e.start,e.end),e.quote)
 }
 for(const f of a.report.facts)checked(f.evidence||W.locate(a.eff,f.at,f.quote))
 for(const i of a.report.conflicts||[])for(const e of i.evidence)checked(e.evidence||W.locate(a.eff,e.at,e.quote))
 for(const i of a.report.scopeIntelligence?.issues||[])for(const e of i.evidence){
  assert.equal(a.eff.text.slice(e.at,e.at+e.quote.length),e.quote)
  checked(e.evidence||W.locate(a.eff,e.at,e.quote))
 }
 return a
}
function coverage(report){
 // Preserve the richer explainable assessment alongside the legacy owner/criterion rows,
 // regardless of where the integrated adapter names its coverage object.
 const c=Object.values(report).find(v=>v&&Array.isArray(v.items)&&v.summary&&Object.hasOwn(v.summary,'passed'))
 assert.ok(c,'Explainable per-deliverable coverage object must be retained through workflow.audit')
 return c
}
function exactCoverage(s){
 const a=sourceExact(s), c=coverage(a.report)
 for(const item of c.items)for(const chk of item.checks||[])for(const e of chk.evidence||[]){
  assert.equal(a.eff.text.slice(e.at,e.at+e.quote.length),e.quote)
  const origin=W.locate(a.eff,e.at,e.quote)
  assert.ok(origin,'Readiness evidence must map to an active source')
 }
 return {a,c}
}
test('page-count conflict, preview, reject, accept, duplicate, stale, undo and exact ledger',()=>{
 const s0=W.create(PAGE),r0=sourceExact(s0).report
 assert.ok(!r0.tasks.includes('Website')&&r0.tasks.includes('Contact form'))
 const p1=pagePreview(s0)
 assert.equal(s0.original,PAGE);assert.equal(s0.events.length,0)
 assert.ok(p1.diff.added.includes('Website'))
 const rejected=W.commit(s0,p1,false)
 assert.deepEqual(audit(rejected).report.tasks,r0.tasks)
 assert.deepEqual(states(rejected),[['reply-1','rejected']])
 const p2=pagePreview(rejected), accepted=W.commit(rejected,p2,true)
 const r2=sourceExact(accepted).report
 assert.ok(r2.tasks.includes('Website')&&r2.tasks.includes('Contact form'))
 assert.equal(accepted.original,PAGE)
 assert.throws(()=>W.preview(accepted,' MAKE IT FIVE PAGES. ',{mode:'append'}),/already/i)
 assert.throws(()=>W.commit(accepted,p2,true),/out of date|stale/i)
 const undone=W.undo(accepted)
 assert.deepEqual(audit(undone).report.tasks,r0.tasks)
 assert.deepEqual(states(undone),[['reply-1','rejected'],['reply-2','undone']])
 assert.match(W.history(undone),/REJECTED/)
 assert.match(W.history(undone),/UNDONE/)
 assert.equal(undone.original,PAGE)
})
test('review JSON replay roundtrips rejected/accepted/undone histories and rejects malformed offsets',()=>{
 const s0=W.create(PAGE),r=W.commit(s0,pagePreview(s0),false),accepted=W.commit(r,pagePreview(r),true),undone=W.undo(accepted)
 const s=W.commit(undone,pagePreview(undone),true),serialized=W.serialize(s)
 const restored=W.deserialize(serialized)
 assert.deepEqual(restored,s)
 assert.equal(W.effective(restored).text,W.effective(s).text)
 assert.deepEqual(audit(restored).report.tasks,audit(s).report.tasks)
 sourceExact(restored)
 const changed=JSON.parse(serialized);changed.events[1].replace[0].start++
 assert.throws(()=>W.deserialize(JSON.stringify(changed)),/replacement|evidence|source clause/i)
 const bad=JSON.parse(serialized);bad.events[0].id='reply-99'
 assert.throws(()=>W.deserialize(JSON.stringify(bad)),/identity|revision/i)
 const version=JSON.parse(serialized);version.version++
 assert.throws(()=>W.deserialize(JSON.stringify(version)),/version|revision/i)
})
test('adaptive ordering retains safety first and marginal decision coverage per effort',()=>{
 const qs=[{id:'Blocking budget',q:'Which budget applies?',w:11,reason:'Conflicting budgets'},
  {id:'Parent',q:'Which version applies?',w:6,reason:'Review scope'},
  {id:'A',q:'What should be shown?',w:6,reason:'Open'},
  {id:'B',q:'Who owns the task?',w:6,reason:'Open'}]
 const report={facts:[],graph:{edges:[],blockedTasks:[],impact:[{prerequisite:'Parent',affected:[{task:'A'},{task:'B'}]}]}}
 const ranked=W.rankQuestions(qs,report).eligible
 assert.equal(ranked[0].id,'Blocking budget')
 assert.equal(ranked[1].id,'Parent')
 assert.equal(ranked[1].priorityScore,ranked[1].marginal.length/ranked[1].effort)
 assert.deepEqual(new Set(ranked[1].marginal),new Set(['Parent','A','B']))
 const reduced=W.rankQuestions(qs.filter(q=>q.id!=='A'),report).eligible
 assert.deepEqual(new Set(reduced[1].marginal),new Set(['Parent','B']))
 assert.equal(reduced[1].priorityScore,2)
})
test('unrecognized reply must not masquerade as a validated deadline decision',()=>{
 const s0=W.create('Build a website.')
 const q=getq(audit(s0).report,q=>/target delivery date/i.test(q.q))
 const accepted=W.commit(s0,W.preview(s0,'Yes.',{mode:'append',questionId:q.id}),true)
 const r=sourceExact(accepted).report
 const record=r.answers?.find(x=>x.id===q.id)
 assert.ok(!record||record.recognized!==true)
 assert.ok(r.questions.some(x=>x.id===q.id)||r.gaps.includes('Deadline')||r.staleAnswers?.some(x=>x.id===q.id),'Unvalidated reply must stay explicitly unresolved')
})
test('named content arrives late; page and deadline replies preserve original, unblock timing only, acceptance remains honest',()=>{
 const s0=W.create(HERO),initial=exactCoverage(s0),originalReport=initial.a.report
 assert.ok(originalReport.scopeIntelligence?.issues?.some(i=>i.kind==='schedule-conflict'&&i.blocking)||originalReport.conflicts?.some(i=>i.evidence?.some(e=>e.quote.includes('January 4'))&&i.evidence?.some(e=>e.quote.includes('January 8'))))
 const page=W.commit(s0,W.preview(s0,'Make it five pages.',{mode:'pages'}),true)
 const selected=W.clauses(W.effective(page)).find(c=>c.quote.includes('Launch date must be January 4, 2027'))
 assert.ok(selected)
 const moved=W.commit(page,W.preview(page,'Launch date must be January 10, 2027.',{mode:'clause',clause:selected}),true)
 const final=W.commit(moved,W.preview(moved,'Each page must have a unique title.',{mode:'append'}),true)
 const {a,c}=exactCoverage(final)
 assert.equal(final.original,HERO)
 assert.ok(a.eff.text.includes('January 10, 2027'))
 assert.ok(!a.eff.text.includes('January 4, 2027'))
 assert.ok(!a.report.scopeIntelligence?.issues?.some(i=>i.kind==='schedule-conflict'))
 assert.ok(a.report.scopeIntelligence?.issues?.some(i=>i.kind==='approval-pending'&&i.blocking),'Do not assume actual delivery/approval when date merely changes')
 assert.ok(c.items.some(i=>i.label==='Launch'&&i.status==='blocked'))
 assert.ok(c.items.some(i=>i.criteria?.some(cr=>cr.quote.includes('unique title')&&cr.testable)))
 assert.ok(c.summary.passed>=initial.c.summary.passed)
 assert.ok(W.history(final).includes('January 10, 2027'))
 assert.ok(W.history(final).includes('January 4, 2027'))
 const roundtrip=W.deserialize(W.serialize(final))
 assert.deepEqual(roundtrip,final)
 sourceExact(roundtrip)
})


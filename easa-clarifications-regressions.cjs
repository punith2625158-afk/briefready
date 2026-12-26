'use strict'
const test=require('node:test'),assert=require('node:assert/strict')
const {project,decision,mode}=require('./dist/clarifications')
const {make}=require('./dist/drafts')
const {analyze}=require('./dist/easa-impact')
const {replay}=require('./dist/easa-twin')
const source='Build a dashboard. Export depends on login. Maybe add login.'
const review=(entries=[],holds=[])=>project(source,new Set(holds),entries)
const initial=review()
const question=(r,id)=>r.questions.find(q=>q.id===id)
const login=action=>decision(initial,question(initial,'Login'),action,'Client selected phase one')
test('include releases export and preserves the original quote',()=>{
 const d=login('Include'),r=review([d])
 assert.deepEqual(r.tasks,['Dashboard','Login','Export'])
 assert.match(make(r)[2],/\[ \] Support Export/)
 assert.match(make(r)[1],/Maybe add login/)
 assert.equal(question(r,'Login'),undefined)
 assert.deepEqual(review(),initial)
})
test('deferral removes the prerequisite and leaves dependents blocked',()=>{
 const r=review([login('Defer')])
 assert.deepEqual(r.tasks,['Dashboard'])
 assert.ok(r.graph.blockedTasks.includes('Export'))
 assert.doesNotMatch(make(r)[2],/\[ \] (?:Support Export|Implement login)/)
})
test('hold overrides inclusion and resume recomputes downstream scope',()=>{
 const d=login('Include')
 assert.deepEqual(review([d],['Login']).tasks,['Dashboard'])
 assert.ok(review([d]).tasks.includes('Export'))
})
test('acceptance updates readiness, checklist and question list together',()=>{
 const q=question(initial,'Acceptance')
 for(const value of [' ','TBD','two\nlines','x'.repeat(301)])assert.throws(()=>decision(initial,q,'Confirm',value))
 const d=decision(initial,q,'Confirm','Render within 2 seconds')
 const r=review([d])
 assert.ok(!r.readiness.reasons.includes('Acceptance criteria missing'))
 assert.ok(!r.gaps.includes(q.id))
 assert.match(make(r)[2],/Render within 2 seconds/)
 assert.ok(!make(r)[3].includes(q.q))
 assert.ok(review([d],['Dashboard','Login']).answers[0].inactive)
})
test('conditional, conflicting and approval decisions can only receive notes',()=>{
 for(const [s,id] of [['Build a dashboard. Maybe add chat if legal approves.','Chat'],['Build a website. Include login. No login.','Login'],['Build a website. Add checkout pending legal approval.','Payments']]){
  const r=project(s,new Set(),[]),q=question(r,id)
  assert.equal(mode(r,q),'note')
  assert.throws(()=>decision(r,q,'Include','yes'))
  const next=project(s,new Set(),[decision(r,q,'Note','Ask again')])
  assert.deepEqual(next.tasks,r.tasks)
  assert.deepEqual(next.questions,r.questions)
 }
})
test('supported cycles and their descendants cannot run',()=>{
 const result=analyze(['a','b','c','d'].map(id=>({id,value:'SUPPORTED'})),[['a','b'],['b','a'],['c','a']].map(([task,requires])=>({task,requires,type:'REQUIRES'})))
 assert.deepEqual(result.map(x=>x.prerequisitesSatisfied),[false,false,false,true])
})
test('replay accepts normalized optional fields in recorded assertions',()=>{
 const assertion={id:'a',actor:'team',action:'deliver',object:'login',polarity:'SUPPORT',modality:'UNCONDITIONAL',sourceId:'s',start:0,end:5,quote:'login'}
 const run=events=>replay([],{s:'login'},[],events)
 const first=run([{id:'d',type:'ASSERT',reason:'approved',confirmedByHuman:true,assertion}])
 assert.deepEqual(run(first.history),first)
})

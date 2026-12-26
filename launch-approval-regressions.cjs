const assert=require('node:assert/strict')
const test=require('node:test')
const review=require('./dist/review')
const pair=(a,b)=>review('Build a website. '+a+'. '+b+'.')
const m=s=>'Launch date must be '+s
function assertNoLaunchConflict(r){assert(!r.questions.some(q=>q.id==='Launch date'&&/differ/.test(q.q)))}
test('different absolute launch dates each preserve exact source and ask once',()=>{
 const source='Build a website. Launch date must be May 6. Launch date must be May 23.'
 const r=review(source)
 const f=r.facts.filter(x=>x.id==='Launch date')
 assert.deepEqual(f.map(x=>[x.kind,x.conflict,x.quote]),[['Unclear',true,m('May 6')],['Unclear',true,m('May 23')]])
 for(const x of f)assert.equal(source.slice(x.at,x.at+x.quote.length),x.quote)
 assert.equal(r.questions.filter(q=>q.id==='Launch date').length,1)
 assert.deepEqual(r.tasks,[])
 assert(r.graph.blockedTasks.includes('Website'))
})
test('same date variants, separate milestones, phases, conditionals and durations do not conflict',()=>{
 for(const [a,b] of [[m('May 6'),'Launch date is 6th of May'],[m('May 6, 2027'),'Launch date is 2027-05-06'],[m('May 6'),'Build deadline is May 23'],[m('May 6'),'Phase 2 launch date is May 23'],[m('May 6'),'Launch date must be May 23 if legal agrees'],[m('May 6'),'Do not launch before May 23'],[m('May 6'),'Retain data for 30 days'],[m('May 6'),'Launch in 23 days'],[m('May 6'),'Launch date is 5/23/27']])assertNoLaunchConflict(pair(a,b))
})
test('a named approval is an exact constraint without commissioning its object or repeating approver',()=>{
 const source='Build a website. The compliance lead needs to approve the form before launch.'
 const r=review(source)
 const f=r.facts.find(x=>x.id==='Approval'&&x.kind==='Constraint')
 assert(f)
 assert.equal(f.quote,'The compliance lead needs to approve the form before launch')
 assert.equal(source.slice(f.at,f.at+f.quote.length),f.quote)
 assert.deepEqual(r.tasks,['Website'])
 assert(!r.questions.some(x=>/who .*approv/i.test(x.q)))
})

test('set-for phrasing uses the actual date, not a partial token',()=>{
 const same=review('Build a website. The launch date is set for May 6. Launch date will be 6 May.');
 assert.ok(!same.questions.some(q=>q.id==='Launch date'));
 const conflict=review('Build a website. The launch date is set for May 6. Launch date will be May 23.');
 assert.equal(conflict.facts.filter(f=>f.id==='Launch date'&&f.conflict).length,2);
 assert.ok(conflict.questions.some(q=>q.id==='Launch date'));
})

test('required copy scheduled after launch raises a source-linked launch blocker',()=>{
 const source='Build a website. Final launch is 2027-05-06. Our marketing team will supply required website copy on 2027-05-08.'
 const r=review(source)
 const quotes=r.facts.filter(f=>f.id==='Launch schedule'&&f.conflict)
 assert.deepEqual(quotes.map(f=>f.quote),['Final launch is 2027-05-06','Our marketing team will supply required website copy on 2027-05-08'])
 assert(quotes.every(f=>source.slice(f.at,f.at+f.quote.length)===f.quote))
 assert.equal(r.questions[0].id,'Launch schedule')
 assert(!r.tasks.includes('Website'))
 assert(r.graph.blockedTasks.includes('Website'))
 assert(!r.gaps.includes('Content owner'))
 assert.match(require('./dist/drafts').make(r)[1],/Blocked by critical decisions/)
})
test('required copy arriving before launch or on the same day does not invent a conflict',()=>{
 for(const date of ['2027-05-05','2027-05-06']){
  const r=review('Build a website. Final launch is 2027-05-06. Client will provide required copy on '+date+'.')
  assert(!r.questions.some(q=>q.id==='Launch schedule'))
  assert(!r.gaps.includes('Content owner'))
 }
})
test('optional, unrelated, tentative and incomparably dated work does not create a launch conflict',()=>{
 for(const source of [
  'Build a website. Final launch is 2027-05-06. We will provide optional website copy on 2027-05-08.',
  'Build a website. Final launch is 2027-05-06. We will deliver the required monthly report on 2027-05-08.',
  'Build a website. Final launch is 2027-05-06. We may deliver required website copy on 2027-05-08.',
  'Build a website. Launch date is May 6. We will deliver required website copy on 2027-05-08.',
  'Build a website. Final launch is 2027-05-06. We will provide required website copy by 2027-05-08.',
  'Build a website. Final launch is 2027-05-06. Launch date is 2027-05-09. We will deliver required website copy on 2027-05-08.'
 ])assert(!review(source).questions.some(q=>q.id==='Launch schedule'),source)
})

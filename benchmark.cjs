const assert=require('node:assert/strict'), {test}=require('node:test'), review=require('./dist/review')

test('explicitly different export roles are compatible and quotes stay complete',()=>{
 const source='Build a dashboard. It must export CSV for managers, but viewers must not be allowed to export.'
 const r=review(source)
 assert(r.tasks.includes('Export'))
 assert(!r.questions.some(q=>q.q.includes('conflicts on export')))
 assert(r.facts.some(f=>f.id==='Export'&&f.kind==='Required'&&f.quote==='It must export CSV for managers'))
 assert(r.facts.some(f=>f.id==='Export'&&f.kind==='Constraint'&&f.quote==='viewers must not be allowed to export'))
 for(const f of r.facts)assert.equal(source.slice(f.at,f.at+f.quote.length),f.quote)
})
test('only-manager export and explicit viewer denial preserve the task',()=>{
 const r=review('Build a dashboard. Only managers may export CSV. Viewers cannot export CSV.')
 assert(r.tasks.includes('Export'))
 assert(r.facts.some(f=>f.kind==='Required'&&f.quote==='Only managers may export CSV'))
})
for(const [label,source] of [
 ['same-role','Managers can export CSV. Managers cannot export CSV.'],
 ['global denial','Managers can export CSV. Do not allow export.'],
 ['ambiguous group','Managers can export CSV. Other users cannot export CSV.'],
 ['generic export','Add export. Viewers cannot export CSV.']
])test('do not guess roles for '+label,()=>{
 const r=review('Build a dashboard. '+source)
 assert(!r.tasks.includes('Export'))
 assert(r.tasks.includes('Dashboard'))
 assert(r.questions.some(q=>q.q.includes('conflicts on export')))
})

for(const [source,websiteActive,hasDependency] of [
 [
  "Build a website. Build a dashboard. Website depends on dashboard.",
  true,
  true
 ],
 [
  "Build a website. The website depends on a dashboard.",
  false,
  true
 ],
 [
  "Build a website. Build a dashboard. Website depends on dashboard. Do not build the dashboard.",
  false,
  true
 ],
 [
  "Build a website. Build a dashboard. Website does not depend on dashboard.",
  true,
  false
 ]
]){
 test('exact task dependency evidence: '+source,()=>{
  const result=review(source)
  assert.equal(result.tasks.includes('Website'),websiteActive)
  assert.equal(result.facts.some(f=>f.id==='Task dependency'&&f.kind==='Constraint'&&source.slice(f.at,f.at+f.quote.length)===f.quote),hasDependency)
  assert.ok(!result.questions.some(q=>q.q.includes('Could you clarify “Website depends on dashboard”')))
 })
}

for(const source of ["Add booking. Add notifications. Notifications depend on booking. No booking.","Add booking. Add notifications. Notifications depend on booking. Booking depends on notifications."]){
 test('accept plural dependency wording: '+source,()=>{
  const result=review(source)
  assert.equal(result.tasks.includes('Notifications'),false)
  assert.ok(result.facts.some(f=>f.id==='Task dependency'&&f.kind==='Constraint'&&/^Notifications depend on booking/i.test(f.quote)&&source.slice(f.at,f.at+f.quote.length)===f.quote))
 })
}

const rows=[
 ['Build a five-page website. Do not add payments.', ['Website'], ['Payments']],
 ['Add a contact form that collects name and email. Never send email.', ['Contact form','Contact fields'], ['Outbound email']],
 ['Build an appointment page. Send reminders, but do not use email.', ['Booking','Reminders'], ['Outbound email'], [], 'Reminder channel'],
 ['A blog would be nice if we have time. Build a landing page first.', ['Website'], [], ['Blog']],
 ['We already have a website. Add a search bar.', ['Search'], [], ['Website']],
 ['Build a three-page site. Make the site five pages.', [], [], ['Pages','Website']],
 ['Make a responsive website. We will provide the logo.', ['Website'], [], ['Design']],
 ['Create a booking app for Android. No checkout. Budget ₹50,000.', ['Booking','App'], ['Payments']],
 ['Build a dashboard with search and CSV export. Search is required.', ['Dashboard','Search','Export']],
 ['Build a website. No login or payments.', ['Website'], ['Login','Payments']],
 ['Make it premium and quick.', [], [], [], 'Deliverable'],
 ['Build a website with Home, About and Pricing pages. We supply all page copy.', ['Website'], [], [], null, ['Page names','Content owner']],
]
const transforms=[s=>s,s=>s.toUpperCase(),s=>s.toLowerCase(),s=>'  '+s+'  ',s=>'📋 '+s,s=>s.replace(/\. /g,'.\n')]
for(const [i,[source,required,excluded=[],notTasks=[],gap,notGaps=[]]] of rows.entries()){
 for(const [j,transform] of transforms.entries())test(`reviewed fixture ${i+1}, presentation ${j+1}`,()=>{
  const s=transform(source), r=review(s)
  for(const task of required)assert.ok(r.tasks.includes(task),JSON.stringify(r))
  for(const name of excluded){assert.ok(r.facts.some(f=>f.id===name&&f.kind==='Excluded'),JSON.stringify(r));assert.ok(!r.tasks.includes(name))}
  for(const name of notTasks)assert.ok(!r.tasks.includes(name))
  if(gap)assert.ok(r.gaps.includes(gap))
  for(const name of notGaps)assert.ok(!r.gaps.includes(name))
  assert.equal(r.tasks.length,new Set(r.tasks).size)
  assert.equal(r.questions.length,new Set(r.questions.map(x=>x.q)).size)
  for(const f of r.facts)assert.equal(s.slice(f.at,f.at+f.quote.length),f.quote)
 })
}
test('do not re-ask specified booking hours or confirmer',()=>assert(!review('Build an appointment site. Clients can book 9 am to 5 pm; our receptionist confirms each booking.').gaps.includes('Booking flow')))
test('reject overlength analysis while accepting the documented bound',()=>{assert.throws(()=>review('x'.repeat(8001)),RangeError);assert.ok(review('Website. '.padEnd(8000)).tasks.includes('Website'))})
test('empty input produces no confirmed task',()=>assert.deepEqual(review('').tasks,[]))

test('dependency safety benchmark: 120 controlled scenarios',()=>{
 const features=[['booking','Booking'],['notifications','Notifications'],['search','Search'],['blog','Blog'],['payments','Payments'],['wishlist','Wishlist']]
 let checked=0
 for(const [a,A] of features)for(const [b,B] of features){
  if(A===B)continue
  for(const mode of ['blocked','independent','cycle','ready']){
   const source='Add '+a+'. Add '+b+'. '+(mode==='blocked'?'No '+a+'. '+b+' depends on '+a+'.':mode==='independent'?'No '+a+'.':mode==='cycle'?a+' depends on '+b+'. '+b+' depends on '+a+'.':b+' depends on '+a+'.')
   const result=review(source)
   assert.equal(result.tasks.includes(A),mode==='ready',source+' / '+A)
   assert.equal(result.tasks.includes(B),mode==='ready'||mode==='independent',source+' / '+B)
   for(const f of result.facts)assert.equal(source.slice(f.at,f.at+f.quote.length),f.quote)
   checked++
  }
 }
 assert.equal(checked,120)
})

test('cycle isolation and downstream safety',()=>{
 const source='Add booking. Add notifications. Add search. Add blog. Booking depends on notifications. Notifications depends on booking. Search depends on booking.'
 const result=review(source)
 for(const id of ['Booking','Notifications','Search'])assert.ok(!result.tasks.includes(id),id+' must be blocked')
 assert.ok(result.tasks.includes('Blog'),'Independent blog must remain ready')
 assert.ok(result.questions.some(q=>/circular dependency/i.test(q.q)))
 for(const f of result.facts)assert.equal(source.slice(f.at,f.at+f.quote.length),f.quote)
})

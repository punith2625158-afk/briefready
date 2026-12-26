const {test}=require('node:test'),assert=require('node:assert/strict'), review=require('./dist/review')
const fixtures=[
 ['Build a website.', ['Website']],
 ['Add a dashboard with search.', ['Dashboard','Search']],
 ['Build an Android booking app.', ['Booking','App']],
 ['Collect name and email. Never send email.', ['Contact fields'],['Outbound email']],
 ['Build an appointment page. Send reminders, but never send email.', ['Booking','Reminders'],['Outbound email'],[],['Reminder channel']],
 ['Build a website. No login or payments.', ['Website'],['Login','Payments']],
 ['Build a landing page. Maybe add a blog.', ['Website'],[],['Blog']],
 ['Build a three-page site. Make the site six pages.', [],[],['Pages','Website']],
 ['Build a portfolio site. We will supply the logo.', ['Website'],[],['Design']],
 ['Build a website. Deadline is in two weeks.', ['Website'],[],[],[],['Deadline']],
 ['Build a website. Please make it premium.', ['Website'],[],[],[],[],['Quality']],
 ['Add a contact form. Budget ₹25,000.', ['Contact form'],[],[],[],[],['Budget']],
 ['Build a database migration utility.', ['Data migration']],
 ['Set up a data pipeline.', ['Data pipeline']],
 ['Add a blog. Do not add a map.', ['Blog'],['Map']],
 ['Add a login. Add a login.', ['Login']],
 ['We already use a website. Add search.', ['Search'],[],['Website']],
 ['Build a dashboard. Export is not required.', ['Dashboard'],['Export']],
 ['Add Stripe checkout. No login.', ['Payments'],['Login']],
 ['Build either a website or an app.', [],[],['Website','App'],['Deliverable']]
]
const prefixes=['','Client note:\n','Project request:\n','Draft from client:\n','🗒️ Request:\n']
const variants=[
 s=>s,s=>s.toUpperCase(),s=>s.toLowerCase(),s=>'  '+s,s=>s+'  ',
 s=>s.replace(/\. /g,'.\n'),s=>s.replace(/\. /g,'.\r\n'),s=>s.replace(/\. /g,'.   '),
 s=>'\n'+s+'\n',s=>s.replace(/ /g,' ').replace(/\.$/,'!')
]
for(let i=0;i<fixtures.length;i++)for(let p=0;p<prefixes.length;p++)for(let v=0;v<variants.length;v++){
 const [base,req,excluded=[],notTasks=[],gaps=[],notGaps=[],findings=[]]=fixtures[i]
 test(`audit ${i+1}/${p+1}/${v+1}`,()=>{
  const source=prefixes[p]+variants[v](base),r=review(source)
  for(const x of req)assert.ok(r.tasks.includes(x),`Expected required: ${x}`)
  for(const x of excluded){assert.ok(r.facts.some(f=>f.id===x&&f.kind==='Excluded'),`Expected excluded: ${x}`);assert.ok(!r.tasks.includes(x))}
  for(const x of notTasks)assert.ok(!r.tasks.includes(x),`Unexpected confirmed task: ${x}`)
  for(const x of gaps)assert.ok(r.gaps.includes(x),`Expected missing: ${x}`)
  for(const x of notGaps)assert.ok(!r.gaps.includes(x),`Unexpected missing: ${x}`)
  for(const x of findings)assert.ok(r.facts.some(f=>f.id===x),`Expected finding: ${x}`)
  assert.equal(r.tasks.length,new Set(r.tasks).size)
  assert.equal(r.questions.length,new Set(r.questions.map(q=>q.q)).size)
  assert.ok(r.tasks.every(t=>r.facts.some(f=>f.id===t&&f.kind==='Required')))
  for(const f of r.facts)assert.equal(source.slice(f.at,f.at+f.quote.length),f.quote)
 })
}

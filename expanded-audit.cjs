const assert=require('node:assert/strict'),review=require('./dist/review');
const A=(t)=>r=>r.tasks.includes(t), N=(t)=>r=>!r.tasks.includes(t),
X=(t)=>r=>N(t)(r)&&r.facts.some(f=>f.id===t&&f.kind==='Excluded'),G=(t)=>r=>r.gaps.includes(t),S=(t)=>r=>!r.gaps.includes(t),Q=(p)=>r=>r.questions.some(q=>p.test(q.q))
const fixtures=[
 ['Website and excluded add-ons','Build a website. No login or payments.',A('Website'),X('Login'),X('Payments')],
 ['Email collection not send permission','Collect name and email. Never send email.',A('Contact fields'),X('Outbound email')],
 ['Email reminder contradiction','Build an appointment page. Send reminders via email. Do not send email.',A('Booking'),N('Reminders'),N('Outbound email'),G('Reminder channel')],
 ['Permitted WhatsApp reminders','Send reminders via WhatsApp. Never send email.',A('Reminders'),X('Outbound email'),S('Reminder channel')],
 ['Unspecified channel','Send reminders.',A('Reminders'),G('Reminder channel')],
 ['Allowed email reminders','Send reminders by email.',A('Reminders'),S('Reminder channel')],
 ['Prohibited booking hours','Build a booking page. Do not offer slots from 9 am to 5 pm. Receptionist confirms bookings.',A('Booking'),Q(/which time slots/i)],
 ['Specified booking hours','Build a booking page. Customers can book from 9 am to 5 pm. The receptionist confirms bookings.',A('Booking'),S('Booking flow')],
 ['Unrelated contact address','Add a contact form. For questions, contact us at client@example.com. Do not send submissions there.',A('Contact form'),G('Form routing')],
 ['Explicit form destination','Add a contact form that collects names and email. Send submissions to intake@example.com.',A('Contact form'),A('Contact fields'),S('Form routing')],
 ['Only a stated destination','Add a contact form. Send submissions to intake@example.com.',A('Contact form'),Q(/which fields/i)],
 ['Existing system and new work','We already use a website. Add search.',A('Search'),N('Website')],
 ['Deadline specified','Build a website. Delivery is in two weeks.',A('Website'),S('Deadline')],
 ['Deadline unavailable','Build a website. No fixed delivery date is available.',A('Website'),G('Deadline')],
 ['Numeric page contradiction','Build a 3-page site. Then make the site 5 pages.',r=>!r.tasks.includes('Website'),Q(/conflicts on pages/i)],
 ['Conditional blog','Build a website. Add a blog if the budget allows.',A('Website'),N('Blog')],
 ['Positive alternatives','Build either a website or an app.',N('Website'),N('App'),G('Deliverable')],
 ['Allowed task and excluded map','Add a blog. Do not add a map.',A('Blog'),X('Map')],
 ['Data migration','Build a database migration utility.',A('Data migration')],
 ['Known dashboard details','Build a dashboard for revenue using data from CSV.',A('Dashboard'),S('Dashboard data')],
 ['Excluded dashboard details','Build a dashboard. Do not use sales numbers from CSV.',A('Dashboard'),G('Dashboard data')],
 ['Duplicate request','Add a dashboard. Add a dashboard.',A('Dashboard')],
 ['Client owns content','Build a website with Home, About and Pricing pages. We supply all page copy.',A('Website'),S('Page names'),S('Content owner')],
 ['Budget not a deadline','Build a website with a budget of $2,000.',A('Website'),G('Deadline')],
 ['Semicolon-separated exclusion','Add a mobile-friendly website; no search.',A('Website'),X('Search')]
]
const headers=['','Client brief:\n','Project intake:\n','📝 Request:\n','Client message:\n']
const transforms=[s=>s,s=>s.toUpperCase(),s=>s.toLowerCase(),s=>s[0].toLowerCase()+s.slice(1)]
const separators=[' ','\n','\r\n','\t','  '], tails=['',' ','\n',' \n']
const failed={},unique=new Set();let total=0,passed=0
for(const [name,base,...checks] of fixtures)for(const prefix of headers)for(const format of transforms)for(let i=0;i<20;i++){
 const s=prefix+format(base).replace(/\. /g,'.'+separators[i%5])+tails[Math.floor(i/5)]+' '.repeat(i+1)
 unique.add(s);total++
 try{
  const r=review(s)
  assert(checks.every(f=>f(r)))
  assert.equal(new Set(r.tasks).size,r.tasks.length)
  assert.equal(new Set(r.questions.map(q=>q.q)).size,r.questions.length)
  assert(r.tasks.every(t=>r.facts.some(f=>f.id===t&&f.kind==='Required')))
  for(const f of r.facts)assert.equal(s.slice(f.at,f.at+f.quote.length),f.quote)
  passed++
 }catch(e){failed[name]=(failed[name]||0)+1}
}
assert.equal(total,10000)
console.log(JSON.stringify({total,distinctInputs:unique.size,passed,failed:total-passed,failedScenarios:failed},null,2))
if(passed!==total)process.exitCode=1

const {test}=require('node:test')
const assert=require('node:assert/strict')
const review=require('./dist/review')
const drafts=require('./dist/drafts')
const sample='Build a simple appointment page. Collect name and email. Send reminders, but never send email.'
const website='Build a modern website with three pages and a contact form. We will provide the logo. No payments. Maybe add a blog if budget allows. Need it ASAP.'
const list=s=>s.split('\n').filter(x=>x.startsWith('[ ] '))
const hold=(s,name)=>review(s,new Set([name]))

test('sample separates the permitted tasks and the prohibited channel',()=>{
 const r=review(sample),[,brief,check,questions]=drafts.make(r)
 assert.match(brief,/Build the appointment page/)
 assert.deepEqual(list(check),['[ ] Build the appointment page','[ ] Contact fields — name, email address','[ ] Reminders — Send reminders'])
 assert.match(questions,/^1\. Which channel is allowed for reminders/)
 assert.match(check,/Exclusions\n- Outbound email/)
})
test('holding a task pauses its dependent question and preserves the source',()=>{
 const r=hold(sample,'Reminders')
 assert(!r.tasks.includes('Reminders'))
 assert(!r.gaps.includes('Reminder channel'))
 const f=r.facts.find(f=>f.held)
 assert.equal(f.kind,'Unclear')
 assert.equal(sample.slice(f.at,f.at+f.quote.length),'Send reminders')
 assert.match(r.questions[0].q,/“Send reminders”/)
 assert(!list(drafts.make(r)[2]).some(x=>/reminders/i.test(x)))
 assert(review(sample).tasks.includes('Reminders'))
})
test('holding one field leaves the other field as a builder task',()=>{
 const r=hold(sample,'Contact fields · email address')
 assert(list(drafts.make(r)[2]).includes('[ ] Contact fields — name'))
 assert(!list(drafts.make(r)[2]).some(s=>s.includes('email address')))
})
test('a paused form stops activating configuration questions',()=>{
 const r=hold(website,'Contact form')
 assert(!r.gaps.includes('Form fields')&&!r.gaps.includes('Form routing'))
 assert(r.gaps.includes('Page names'))
})
test('website scope asks about missing actions and pages without inventing features',()=>{
 const vague=review('Build a modern website quickly.')
 const vagueDrafts=drafts.make(vague)
 assert.deepEqual(list(vagueDrafts[2]),['[ ] Build the website'])
 assert.deepEqual(vague.questions.slice(0,3).map(q=>q.id),['Timing','Visitor actions','Page names'])
 assert.match(vagueDrafts[3],/How many pages/)
 assert.match(vagueDrafts[3],/What should visitors be able to do/)
 assert(!vagueDrafts[3].includes('remaining content'))
 assert(!review('Make an 11-page website.').questions.some(q=>q.q.includes('How many pages')))
 assert.match(drafts.make(review('Make an 11-page website.'))[3],/Which 11 pages/)
 const stated='Build a website. Visitors should be able to compare our plans.'
 const goals=review(stated)
 assert(!goals.gaps.includes('Visitor actions'))
 assert(goals.facts.some(f=>f.kind==='Constraint'&&f.quote==='Visitors should be able to compare our plans'))
 assert(review('Build a website. No login or payments.').gaps.includes('Visitor actions'))
 assert(!review('Design a poster.').gaps.includes('Visitor actions'))
 assert(!review(website).gaps.includes('Visitor actions'))
 const [_,brief,check,qs]=drafts.make(review(website))
 assert.match(brief,/To be confirmed/)
 assert.deepEqual(list(check),['[ ] Build the website (three pages)','[ ] Implement the contact form'])
 assert.match(check,/No payments/)
 assert.match(qs,/optional blog/)
 assert(!/publish blog posts/i.test(qs))
})
test('shortlist copies five questions and keeps the rest in the full review',()=>{
 const d=drafts.make(review(website))
 const q=d[3].split('\n')
 assert(q.length>5)
 assert.deepEqual(drafts.shortlist(d[3],d[3]).split('\n'),q.slice(0,5))
 assert(drafts.full(website,d,d).includes(q[5]))
})
test('changed quantities are marked in the exported brief',()=>{
 const d=drafts.make(review(website)),e=d.slice()
 e[1]=e[1].replace('three pages','five pages')
 const txt=drafts.full(website,e,d)
 assert(txt.startsWith('Original request\n'+website))
 assert.match(txt,/User edit · To be confirmed · .*five pages/)
 assert.match(txt,/\[ \] Build the website \(three pages\)/)
})
test('a manually inserted task is not exported as a verified checkbox',()=>{
 const check=drafts.make(review(website))[2]
 const edited=drafts.section(2,check+'\n[ ] Add payments',check)
 assert.match(edited,/To be confirmed · \[ \] Add payments/)
 assert(!list(edited).some(x=>/payments/i.test(x)))
})
test('formatting changes alone retain the original labels',()=>{
 assert.equal(drafts.section(1,'Build    a website','Build a website'),'Build    a website')
})
test('a restored draft matches the original exactly',()=>{
 const d=drafts.make(review(sample))
 assert.equal(drafts.section(2,d[2],d[2]),d[2])
})
test('a form destination and an email address inside a URL are different',()=>{
 const r=review('Build a website. Use https://demo.test/login/checkout as inspiration. Add a form. Send submissions to app@blog.io.')
 for(const name of ['Login','Payments','Blog','App'])assert(!r.tasks.includes(name))
 assert(!r.gaps.includes('Form routing'))
})
test('recognizes a request to update an existing site',()=>{
 assert.match(drafts.make(review('Redesign our existing website.'))[2],/Redesign the website/)
})
test('page ranges and impossible dates must not become fixed values',()=>{
 for(const source of ['Build a 3-5 page website.','Create a 3 to 5 page site.','Make a website with three or four pages.']){
  const f=review(source).facts.find(x=>x.id==='Pages')
  assert.equal(f.kind,'Unclear')
 }
 assert(review('Deliver by 29 Feb 2028.').facts.some(f=>f.id==='Timing'&&f.kind==='Constraint'))
 assert(review('Deliver by 29 Feb 2027.').facts.some(f=>f.id==='Timing'&&f.kind==='Unclear'))
})
test('no unreviewed requirements on dense input',()=>{
 const r=review('Build a website. '+'Add search. '.repeat(215)+'No search.')
 assert(r.limited)
 assert.deepEqual(r.tasks,[])
})
test('reason is available for every generated question',()=>{
 for(const [,s] of require('./qa/scenarios.json')){
  const r=review(s)
  assert(r.questions.every(q=>q.reason&&q.id))
  assert.deepEqual(r.questions.map(x=>x.w),r.questions.map(x=>x.w).sort((a,b)=>b-a))
 }
})
test('no empty or disabled literal HTML is evaluated during text export',()=>{
 const s='<script>invent a delivery date</script>'
 const r=review(s)
 assert.deepEqual(r.tasks,[])
 const d=drafts.make(r)
 assert(drafts.full(s,d,d).includes(s))
})

const source='Set up a weekly PDF report from our Excel sales sheet. Send it to the finance team every Monday at 9 am. The controller must approve the report before it is sent. Do not upload it to the client portal.'
test('recurring delivery retains exact recipient and calendar evidence without inventing a one-off date',()=>{
 const r=review(source);
 for(const [id,expected] of [['Report recipient','the finance team'],['Report schedule','every Monday at 9 am']]){
  const f=r.facts.find(f=>f.id===id&&f.kind==='Constraint')
  assert(f); assert.equal(f.quote,expected);assert.equal(source.slice(f.at,f.at+f.quote.length),expected)
 }
 assert(r.tasks.includes('Report'))
 assert(!r.facts.some(f=>f.id==='App'))
 assert(r.facts.some(f=>f.id==='Approval'&&f.kind==='Constraint'))
 assert(!r.questions.some(q=>q.id==='Timing'||q.id==='Deadline'))
})
test('single or conditional schedules are not treated as standing report delivery',()=>{
 for(const tail of ['Send it to finance on Monday.','Send it to finance every Monday if approved.','Update the website every Monday.']){
  const r=review('Set up a PDF report. '+tail)
  assert(!r.facts.some(f=>f.id==='Report schedule'&&f.kind==='Constraint'))
  assert(r.questions.some(q=>q.id==='Timing'||q.id==='Deadline'))
 }
})
test('explicit invoice approval is a named constraint, not an invoice system',()=>{
 const r=review('Build a membership portal. The finance lead needs to approve invoices before they are issued.')
 assert(r.facts.some(f=>f.id==='Approval'&&f.kind==='Constraint'&&f.quote==='The finance lead needs to approve invoices before they are issued'))
 assert.deepEqual(r.tasks,['App'])
 assert(!r.questions.some(q=>/who .*approv/i.test(q.q)))
})

test('recognizes scheduling without a recipient and preserves the excluded scope',()=>{
 const absent=review('Create a PDF report. Send it every Thursday at 14:30.')
 assert(absent.facts.some(f=>f.id==='Report schedule'&&f.quote==='every Thursday at 14:30'&&f.kind==='Constraint'))
 assert(absent.questions.some(q=>q.id==='Report recipient'))
 const excluded=review('Create a PDF report. Never send it to the operations team every Thursday at 10:45 am.')
 assert(excluded.facts.some(f=>f.id==='Report schedule'&&f.kind==='Excluded'))
 assert(!excluded.facts.some(f=>f.id==='Report recipient'||f.id==='Timing'))
})
test('preserves clocks before cadence, and a separate build deadline prompt',()=>{
 const r=review('Build a website. Create a PDF report. Send it to Accounts at 14:30 every Thursday.')
 assert(r.facts.some(f=>f.id==='Report recipient'&&f.quote==='Accounts'))
 assert(r.facts.some(f=>f.id==='Report schedule'&&f.quote==='at 14:30 every Thursday'))
 assert(!r.facts.some(f=>f.id==='Login'))
 assert(r.questions.some(q=>q.id==='Deadline'))
})
test('a coordinated cadence cannot be consumed as part of the recipient',()=>{
 const source='Create a PDF report. Send it to the operations team every Tuesday at 10:45 am and Thursday at 14:30.'
 const r=review(source)
 assert(!r.facts.some(f=>['Report recipient','Report schedule'].includes(f.id)&&f.kind==='Constraint'))
 const f=r.facts.find(f=>f.id==='Report delivery'&&f.kind==='Unclear')
 assert(f); assert.equal(source.slice(f.at,f.at+f.quote.length),f.quote)
 assert(r.questions.some(q=>q.id==='Report delivery'))
})

test('report questions ask for missing data but do not repeat known data or ask for website assets',()=>{
 const excel='Set up a weekly PDF report from our Excel sales sheet. Send it to the finance team every Monday at 9 am. The controller must approve the report before it is sent. Do not upload it to the client portal.'
 const known=review(excel)
 assert(known.facts.some(f=>f.id==='Data source'&&f.kind==='Constraint'))
 assert(known.facts.some(f=>f.id==='Report schedule'&&f.quote==='every Monday at 9 am'))
 assert(!known.questions.some(q=>['Content owner','Report data source'].includes(q.id)))
 const unknown=review('Create a weekly PDF report. Send it to finance every Monday at 9 am.')
 assert(unknown.questions.some(q=>q.id==='Report data source'&&q.q==='Which data source should the report use?'))
 assert(!unknown.questions.some(q=>q.id==='Content owner'))
})
test('website and mixed report/visual design still ask who provides content',()=>{
 for(const q of ['Build a website.','Build a website. Generate a PDF report from our Excel sales sheet.','Generate a PDF report from our Excel sales sheet. Design a brochure.'])
  assert(review(q).questions.some(q=>q.id==='Content owner'))
})

test('splitting a note cannot introduce an unmarked checkbox',()=>{
 for(const separator of ['\n','\r\n','\r','\u2028','\u2029']){
  const original='Example only [ ] Add payments'
  const edited='Example only'+separator+'[ ] Add payments'
  assert.match(drafts.section(2,edited,original),/To be confirmed · \[ \] Add payments/)
 }
})
test('each source checkbox can confirm only one exported occurrence',()=>{
 const task='[ ] Build the website'
 const result=drafts.section(2,task+'\n'+task,task)
 assert.equal(result.split('\n').filter(s=>s===task).length,1)
 assert(result.endsWith('To be confirmed · '+task))
})
test('line breaks in the brief and question shortlist trigger a review warning',()=>{
 assert.match(drafts.section(1,'Budget\n₹500','Budget ₹500'),/^Edited draft/)
 assert.match(drafts.shortlist('Which channel?\nWhen?','Which channel? When?'),/^Edited draft/)
})
test('extra horizontal spaces stay harmless alongside new tasks',()=>{
 const result=drafts.section(2,'[ ] Build   website\n[ ] Add payments','[ ] Build website')
 assert(result.includes('\n[ ] Build   website\n'))
 assert(result.endsWith('To be confirmed · [ ] Add payments'))
})

test('a mixed website and report request asks independently for site content and report data',()=>{
 const r=review('Build a website. Create a weekly PDF report.')
 assert(r.gaps.includes('Content owner'))
 assert(r.gaps.includes('Report data source'))
 assert.equal(r.questions.filter(q=>q.id==='Report data source').length,1)
})
test('a dashboard source does not silently answer a separate report source question',()=>{
 const r=review('Build an inventory dashboard using Excel. Create a weekly PDF report.')
 assert(r.gaps.includes('Report data source'))
 assert(!r.gaps.includes('Content owner'))
})
test('an explicitly named report source remains answered in mixed work',()=>{
 const r=review('Build an inventory dashboard using Excel. Create a weekly PDF report from our CSV.')
 assert(!r.gaps.includes('Report data source'))
 assert(r.facts.some(f=>f.id==='Data source'&&f.quote==='Create a weekly PDF report from our CSV'))
})
test('a website does not make a separately stated source disappear',()=>{
 const r=review('Build a website. Create a weekly PDF report. Use our Excel sales sheet.')
 assert(r.gaps.includes('Content owner'))
 assert(!r.gaps.includes('Report data source'))
})
test('an optional report does not create a required data decision',()=>{
 assert(!review('Build a website. Maybe create a weekly PDF report.').gaps.includes('Report data source'))
})

test('an API used as the report source does not hide the website content decision',()=>{
 const r=review('Build a website. Create a PDF report from our API.')
 assert(r.gaps.includes('Content owner'))
 assert(!r.gaps.includes('Report data source'))
 assert(!review('Build a REST API.').gaps.includes('Content owner'))
})

test('an explicitly requested report is a report deliverable, not a design task',()=>{
 const s='Build a nonprofit website. Generate a PDF report every Monday.'
 const r=review(s)
 assert(r.tasks.includes('Report'))
 assert(!r.tasks.includes('Design'))
 assert(r.facts.some(f=>f.id==='Report'&&f.kind==='Required'&&f.quote==='Generate a PDF report every Monday'))
 assert(r.facts.every(f=>s.slice(f.at,f.at+f.quote.length)===f.quote))
})

test('report source and visual design remain separate in mixed requests',()=>{
 const r=review('Generate a weekly PDF report. Design a brochure.')
 assert.deepEqual(r.tasks,['Report','Design'])
 assert(r.gaps.includes('Report data source'))
 assert(r.gaps.includes('Content owner'))
})

test('an optional report does not create a confirmed report task',()=>{
 const r=review('Build a website. Maybe create a PDF report.')
 assert(!r.tasks.includes('Report'))
 assert(r.facts.some(f=>f.id==='Report'&&f.kind==='Unclear'))
 assert(!r.gaps.includes('Report data source'))
})

test('reporting errors is a user action rather than a scheduled report',()=>{
 const r=review('Build an app. Users can report harmful content.')
 assert(r.tasks.includes('User action'))
 assert(!r.tasks.includes('Report'))
 assert(!r.gaps.includes('Report data source'))
})
test('an imperative report verb or restricted sharing does not become a report-generation task',()=>{
 for(const s of ['Report errors.','Report any problems.','Do not share report.','Build a tool to report errors.']){
  const r=review(s)
  assert(!r.facts.some(f=>f.id==='Report'),s)
  assert(!r.gaps.includes('Report data source'),s)
 }
})
test('direct and passive report requests and generation exclusions remain correctly classified',()=>{
 for(const s of ['Generate reports.','Create a donor impact report.','A monthly report is required.']){
  assert(review(s).tasks.includes('Report'),s)
 }
 const excluded=review('Build a website. Do not generate reports.')
 assert(excluded.facts.some(f=>f.id==='Report'&&f.kind==='Excluded'))
 assert(!excluded.tasks.includes('Report'))
})

test('a directly commissioned recurring email report retains delivery evidence',()=>{
 const input='Build a dashboard. Send a weekly email report to teachers every Friday at 4pm.'
 const r=review(input)
 assert(r.tasks.includes('Dashboard'))
 assert(r.tasks.includes('Report'))
 for(const [id,kind,quote] of [['Report','Required','Send a weekly email report to teachers every Friday at 4pm'],['Report recipient','Constraint','teachers'],['Report schedule','Constraint','every Friday at 4pm']]){
  const f=r.facts.find(f=>f.id===id&&f.kind===kind&&f.quote===quote)
  assert.ok(f,id)
  assert.equal(input.slice(f.at,f.at+f.quote.length),quote)
 }
 assert(!r.facts.some(f=>f.id==='Timing'))
 assert(!r.gaps.includes('Report recipient'))
 assert(r.gaps.includes('Report data source'))
 assert.match(r.questions.find(q=>q.id==='Deadline').q,/project delivery date.*separate from the report schedule/i)
})

test('direct recurring report does not commission optional or prohibited reports',()=>{
 for(const input of ['Maybe send a weekly email report to teachers every Friday at 4pm.','Never send a weekly email report to teachers every Friday at 4pm.','Send it to teachers every Friday at 4pm.']){
  const r=review(input)
  assert(!r.tasks.includes('Report'),input)
 }
 const r=review('Send a weekly email report to teachers every Friday at 4pm.')
 assert(r.tasks.includes('Report'))
 assert(!r.gaps.includes('Deadline'))
})

test('the exact same directly commissioned recurring delivery cannot be both required and prohibited',()=>{
 const text='Send a weekly email report to teachers every Friday at 4pm. Do not send a weekly email report to teachers every Friday at 4pm.'
 const r=review(text)
 assert(!r.tasks.includes('Report'))
 assert(r.questions.some(q=>q.q.includes('same recurring report delivery')))
 assert.equal(r.facts.filter(f=>f.id==='Report schedule'&&f.kind==='Unclear'&&f.conflict).length,2)
 for(const f of r.facts)assert.equal(text.slice(f.at,f.at+f.quote.length),f.quote)
 assert(review('Create a weekly PDF report. '+text).tasks.includes('Report'))
})

test('a different recipient or schedule remains distinct from the recurring delivery',()=>{
 const yes='Send a weekly email report to teachers every Friday at 4pm. '
 for(const no of ['Do not send a weekly email report to students every Friday at 4pm.','Do not send a weekly email report to teachers every Monday at 4pm.']){
  const r=review(yes+no)
  assert(r.tasks.includes('Report'))
  assert(!r.questions.some(q=>q.q.includes('same recurring report delivery')))
 }
})

test('a directly commissioned email report does not override an explicit global ban on sending email',()=>{
 const input='Build a dashboard. Send a weekly email report to teachers every Friday at 4pm. Never send emails.'
 const r=review(input)
 assert(r.tasks.includes('Dashboard'))
 assert(!r.tasks.includes('Report'))
 assert(r.questions.some(q=>q.q.includes('email report')&&q.q.includes('channel')))
 assert(r.facts.some(f=>f.id==='Outbound email'&&f.kind==='Excluded'))
 assert(review('Send a weekly PDF report to teachers every Friday at 4pm. Never send emails.').tasks.includes('Report'))
})

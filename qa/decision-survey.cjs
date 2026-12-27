'use strict'
// Scripted AI role review. These are regression predicates, not human ratings.
// To compare another checkout, supply its project root as the first argument.
const path=require('node:path')
const root=process.argv[2]?path.resolve(process.argv[2]):path.resolve(__dirname,'..')
const W=require(path.join(root,'dist/workflow.js'))
const Drafts=require(path.join(root,'dist/drafts.js'))
const rows='Build a dashboard. Dashboard acceptance: display at least 20 rows. Dashboard acceptance: display at most 10 rows.'
const cases=[
 ['Freelancer','Build a website. Budget must be at least ₹50,000. Budget cannot exceed ₹40,000.',
  (r,q)=>q.id==='Budget'&&/budget/i.test(q.q)],
 ['Founder','Build a website. Website owner: Alice. Website owner: Bob.',
  (r,q)=>/who.*website/i.test(q.q)&&!/Alice|Bob/.test(q.q)&&!r.facts.some(f=>f.kind==='Owner')],
 ['Architect','Build a sales dashboard. Only managers may export CSV. Analysts may export CSV.',
  (r,q)=>/CSV/.test(q.q)&&!r.tasks.includes('Export')],
 ['Project manager','Build a three-page website. Launch date must be January 4, 2027. Launch requires approved page copy from Priya. Priya will deliver approved page copy January 8, 2027.',
  (r,q)=>/launch/i.test(q.q)&&r.tasks.includes('Website')&&!r.tasks.includes('Launch')],
 ['Business analyst',rows+' Build a website.',
  (r,q)=>/20 rows.*10 rows/.test(q.q)&&r.questions.some(x=>x.id==='Acceptance'&&/Website/.test(x.q)&&!/Dashboard/.test(x.q))],
 ['Designer','Design a brochure and a poster. Brochure owner: Alice. Poster owner: Bob.',
  r=>r.acceptanceReadiness.items.find(i=>i.id==='Design')?.checks.find(c=>c.id==='owner')?.state==='pass'&&r.facts.filter(f=>f.kind==='Owner').length===2],
 ['QA engineer',rows,(r,q)=>/20 rows.*10 rows/.test(q.q)&&Drafts.make(r)[2].includes(q.q)],
 ['Agency owner','Build a website. Add a contact form. No payments.',
  r=>r.tasks.includes('Contact form')&&!r.tasks.includes('Payments')&&r.facts.some(f=>f.id==='Payments'&&f.kind==='Excluded')],
 ['Nontechnical client','Build a simple appointment page. Collect name and email. Send reminders, but never send email.',
  (r,q)=>q.id==='Reminder channel'&&/channel/i.test(q.q)],
 ['Judge',rows+' Dashboard owner: Mira. Dashboard owner: Dev.',(r,q,v,s)=>{
  if(!/20 rows.*10 rows/.test(q.q))return false
  const clause=W.clauses(v.eff).find(c=>c.quote.includes('10 rows'))
  const p=W.preview(s,'Dashboard acceptance: display at most 30 rows.',{mode:'clause',clause,questionId:q.id})
  const next=W.commit(s,p)
  return /who.*dashboard/i.test(W.audit(next).report.questions[0].q)&&W.audit(W.undo(next)).report.questions[0].q===q.q
 }]
]
let passed=0
for(const [role,text,check] of cases){
 const s=W.create(text),v=W.audit(s),r=v.report
 const ok=check(r,r.questions[0],v,s)&&r.facts.every(f=>text.slice(f.at,f.at+f.quote.length)===f.quote)
 if(ok)passed++
 console.log(ok?'PASS':'FAIL',role,'·',r.questions[0]?.q)
}
console.log(passed+'/'+cases.length+' scripted tasks passed. No human participants.')
if(passed!==cases.length)process.exitCode=1

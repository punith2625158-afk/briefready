'use strict'
const test=require('node:test'),assert=require('node:assert/strict'),D=require('./dist/drafts'),W=require('./dist/workflow')
const audit=s=>W.audit(W.create(s)).report
const words=t=>t.trim().split(/\s+/).length
const sample='Build a three-page website. Launch date must be January 4, 2027. Launch requires approved page copy from Priya. Priya will deliver approved page copy January 8, 2027. Add a contact form. No payments.'
test('Default shareable brief is concise without dropping the actual launch blocker or exclusions',()=>{
 const r=audit(sample),d=D.makeCompact(r),full=D.make(r)
 assert(words(d[1])<words(full[1])*0.60,`${words(d[1])}/${words(full[1])}`)
 for(const x of ['Build the website','contact form','No payments','Launch','January 4, 2027','January 8, 2027','not approval'])assert(d[1].toLowerCase().includes(x.toLowerCase()),x)
 assert(!d[1].includes('classifier conflict records')&&!d[1].includes('Five equal checks'))
 assert(d[2].includes('[ ] Build the website')&&d[2].includes('Launch (on hold)'))
 assert(!d[2].split('\n').some(l=>l.startsWith('[ ]')&&/launch|payment/i.test(l)))
 assert.equal(d[3],full[3]);assert(full[1].includes('Evidence-backed scope issues'))
})
test('Conflict quotes, budget and responsibility stay visible in compact review',()=>{
 const r=audit('Build a dashboard. Budget up to $500. Budget at least $600. Dashboard owner: Mira. Dashboard acceptance: display at least 20 rows. Dashboard acceptance: display at most 10 rows. No login.')
 const b=D.makeCompact(r)[1];for(const q of ['Budget up to $500','Budget at least $600','Dashboard owner: Mira','display at least 20 rows','display at most 10 rows','No login'])assert(b.includes(q),q)
 assert(/blocked|resolve before proceeding/i.test(b));assert(!D.makeCompact(r)[2].split('\n').some(l=>l.startsWith('[ ]')&&/login/i.test(l)))
})
test('Question-only, optional, excluded and unresolved dependencies never enter the confirmed checklist',()=>{
 const r=audit('Build a dashboard. Add search. Search requires login. Login is excluded. Include reminders by SMS? We may need automated reports.')
 const [,b,c]=D.makeCompact(r);assert(c.includes('[ ] Create the dashboard'));assert(!c.split('\n').some(l=>l.startsWith('[ ]')&&/search|login|report|reminder/i.test(l)));for(const q of ['Search requires login','Login is excluded','Include reminders by SMS','We may need automated reports'])assert(b.includes(q),q)
})
test('Compact handoff is current scope only, not evidence of approval or old replies',()=>{
 const s=W.create('Build a website. Add a contact form. No payments.');const r=W.audit(W.commit(s,W.preview(s,'Add a private blog.'),false)).report
 const b=D.makeCompact(r)[1],h=D.clientHandoff(r);assert(!b.includes('private blog')&&!h.includes('private blog'));assert(h.includes('not approval'));assert(h.includes('No payments'));assert(h.includes('Open decisions'))
})
test('Edited concise output remains editable and detailed source remains separate',()=>{
 const r=audit(sample),orig=D.makeCompact(r),edited=orig.slice();edited[1]+='\nAdd an unreviewed support plan';const txt=D.full(r.facts[0].quote,edited,orig);assert(txt.includes('User edit · To be confirmed · Add an unreviewed support plan'));assert(!D.make(r)[1].includes('unreviewed support plan'))
})
test('Limited review explicitly withholds readiness and never invents a task',()=>{
 const r={facts:[],tasks:[],questions:[],gaps:[],limited:true,acceptanceReadiness:{summary:{reviewLimited:true},items:[]}};const [,b,c]=D.makeCompact(r);assert(/limited/i.test(b));assert(!b.includes('100%'));assert(!c.includes('[ ]'))
})
test('Long question lists are summarized explicitly while the Questions tab retains every decision',()=>{
 const r={facts:[],tasks:[],gaps:[],questions:Array.from({length:12},(_,i)=>({id:'q'+i,q:'Question '+i+'?',w:i===10?11:5}))}
 const [,b,,q]=D.makeCompact(r);assert(b.includes('Question 10?'));assert(b.includes('7 more decisions'));assert.equal(q.split('\n').length,12)
})
test('Checklist keeps explicit report schedule, recipient and responsibility without full analysis',()=>{
 const r=audit('Set up a weekly PDF report from our Excel sales sheet. Send it to the finance team every Monday at 9 am. The controller must approve the report before it is sent. Do not upload it to the client portal.')
 const c=D.makeCompact(r)[2];for(const q of ['the finance team','every Monday at 9 am','controller'])assert(c.includes(q),q)
 assert(!c.includes('Explainable acceptance readiness'))
})
test('Reopened decision is explicitly marked for review after a new page-count response',()=>{
 let s=W.create('Build a three-page website. Make it four pages. Add a contact form.')
 s=W.commit(s,W.preview(s,'Make it five pages.',{mode:'pages',questionId:'Pages'}))
 s=W.commit(s,W.preview(s,'Include Home, About, Services, Pricing and Contact pages.',{mode:'append',questionId:'Page names'}))
 s=W.commit(s,W.preview(s,'Make it seven pages.',{mode:'pages'}))
 const r=W.audit(s).report, b=D.makeCompact(r)[1];assert(r.staleAnswers.some(a=>a.id==='Page names'));assert(b.includes('Needs review · Page names'));assert(b.includes('seven pages')&&!b.includes('five pages'));assert(b.includes('2 additional pages'))
})

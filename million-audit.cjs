const fs=require('node:fs'),os=require('node:os'),{Worker,isMainThread,parentPort,workerData}=require('node:worker_threads')
const review=require('./dist/review')
const loader=fs.readFileSync('./expanded-audit.cjs','utf8').split('const headers=')[0]
const baseline=new Function('require',loader+'\nreturn fixtures;')(require)
const extra=[["Fee changes if approved","Build a website. If the budget grows, add checkout.",[],["Payments"],[],["Website"]],["Explicit no payments in polite request","Could you build a homepage? Please do not add checkout.",["Payments"],["Payments"],[],[]],["Email mention from footer only","Add a contact form. Put support@example.com in the footer.",[],[],["Form routing"],["Contact form"]],["Prohibited form destination","Include a contact form. Do not send submissions to old@example.com.",[],[],["Form routing"],["Contact form"]],["Conditional form route","Add a contact form. If legal approves, forward submissions to intake@example.com.",[],[],["Form routing"],["Contact form"]],["Unknown form destination","Add a contact form. Send submissions to TBD.",[],[],["Form routing"],["Contact form"]],["Prohibited contact field","Add a contact form. Record name. Never collect phone numbers.",[],[],["Form routing"],["Contact form","Contact fields"]],["Unspecified dashboard metrics","Build a dashboard. Use CSV as the data source.",[],[],["Dashboard data"],["Dashboard"]],["Unspecified dashboard data source","Build a dashboard showing revenue.",[],[],["Dashboard data"],["Dashboard"]],["Conditional dashboard source","Build a revenue dashboard. Use CSV as the data source if the client approves.",[],[],["Dashboard data"],["Dashboard"]],["Excluded dashboard source only","Build a dashboard showing revenue. Do not take metrics from CSV.",[],[],["Dashboard data"],["Dashboard"]],["Confirmed dashboard metric and source","Build a dashboard that displays revenue using CSV.",[],[],[],["Dashboard"],["Dashboard data"]],["Booking time not specified","Build an appointment page. Our staff confirms bookings.",[],[],["Booking flow"],["Booking"]],["Conditional opening hours","Build a booking page. Customers can book from 10 am to 2 pm if approved. Our staff confirms bookings.",[],[],["Booking flow"],["Booking"]],["Only approved hours count","Build a booking page. Do not offer slots from 9 am to 11 am. Appointments are available from 1 pm to 3 pm. Our staff confirms bookings.",[],[],[],["Booking"],["Booking flow"]],["Duplicate booking delivery","Build a booking app. Add booking. Add a booking app.",[],[],[],["Booking","App"]],["Unresolved reminder alternative","Build a booking page. Either send reminders by email or send reminders via WhatsApp.",[],["Reminders","Outbound email"],[],["Booking"]],["Explicitly prohibited reminders","Build an appointment page. Do not send reminders.",["Reminders"],["Reminders"],[],["Booking"]],["No assumption from email fields","Build a booking page. Collect name and email.",[],["Outbound email"],[],["Booking","Contact fields"]],["Definite channels excluded","Add a contact form. No payments or login.",["Payments","Login"],["Payments","Login"],[],["Contact form"]],["Unknown output wording","Make it look beautiful and professional.",[],[],["Deliverable"],[]],["Content is provided by client","Build a landing page. We will provide all copy and content.",[],[],[],["Website"],["Content owner"]],["Do not assume platform","Build an appointment page. Maybe use WordPress.",[],[],[],["Booking"]],["Do not assume future search","Build a site. Search is optional later.",[],["Search"],[],["Website"]],["Prevent unsupported delivery commitment","Build a website. Our budget is around ₹50,000.",[],[],["Deadline"],["Website"]]]
const suites=baseline.concat(extra.map(([name,base,excluded,notTasks,gaps,required,notGaps=[]])=>[name,base,r=>
 excluded.every(x=>r.facts.some(f=>f.id===x&&f.kind==='Excluded')&&!r.tasks.includes(x))&&
 notTasks.every(x=>!r.tasks.includes(x))&&gaps.every(x=>r.gaps.includes(x))&&required.every(x=>r.tasks.includes(x))&&notGaps.every(x=>!r.gaps.includes(x))]))
const headers=['','Client brief:\n','Project intake:\n','📝 Client note:\n','Client message:\n','Review request:\n','Scope notes:\n','Project message:\n','Meeting notes:\n','Client email:\n']
const openings=['',' ','  ','\n','\r\n']
const separators=[' ','  ','   ','\n','\r\n','\n\n','\t',' \n']
const format=[s=>s,s=>s.toUpperCase(),s=>s.toLowerCase(),s=>s[0].toLowerCase()+s.slice(1),s=>s.replace(/\b\w/g,c=>c.toUpperCase())]
const tails=['',' ','  ','\n',' \n','\r\n','\t','\n\n','\t\n',' \t ']
if(isMainThread){
 const n=Math.min(6,os.availableParallelism(),suites.length), launched=Date.now()
 Promise.all(Array.from({length:n},(_,i)=>new Promise((resolve,reject)=>{
  const w=new Worker(__filename,{workerData:{i,n}})
  w.on('message',resolve);w.on('error',reject);w.on('exit',code=>{if(code!==0)reject(Error('worker exit '+code))})
 }))).then(results=>{
  const out={commit:process.argv[2],scenarios:suites.length,runs:0,failures:0,invariantFailures:{},durationSeconds:(Date.now()-launched)/1000,scenariosWithMismatches:[]}
  for(const r of results){out.runs+=r.runs;out.failures+=r.failures;out.scenariosWithMismatches.push(...r.details);for(const[k,v]of Object.entries(r.invariantFailures))out.invariantFailures[k]=(out.invariantFailures[k]||0)+v}
  out.passes=out.runs-out.failures
  out.scenariosWithMismatches.sort((a,b)=>b.mismatches-a.mismatches||a.scenario.localeCompare(b.scenario))
  if(out.runs!==1000000)throw Error('Wrong total '+out.runs)
  console.log(JSON.stringify(out,null,2))
  if(out.failures)process.exitCode=1
 }).catch(e=>{console.error(e);process.exitCode=1})
}else{
 let runs=0,failures=0,details=[],invariantFailures={}
 const count=k=>invariantFailures[k]=(invariantFailures[k]||0)+1
 for(let k=workerData.i;k<suites.length;k+=workerData.n){
  const [scenario,base,...checks]=suites[k];let mismatches=0,example,first
  for(const h of headers)for(const opening of openings)for(const sep of separators)for(const fmt of format)for(const tail of tails){
   const s=opening+h+fmt(base).replace(/\. /g,'.'+sep)+tail;runs++
   let bad=[];let r
   try{
    r=review(s)
    if(!checks.every(fn=>fn(r)))bad.push('annotated behavior')
    if(new Set(r.tasks).size!==r.tasks.length){count('duplicate task');bad.push('duplicate task')}
    if(new Set(r.questions.map(q=>q.q)).size!==r.questions.length){count('duplicate question');bad.push('duplicate question')}
    if(r.facts.some(f=>s.slice(f.at,f.at+f.quote.length)!==f.quote)){count('evidence mismatch');bad.push('evidence mismatch')}
    if(r.tasks.some(t=>!r.facts.some(f=>f.id===t&&f.kind==='Required'))){count('unsupported task mapping');bad.push('unsupported task mapping')}
   }catch(e){count('exception');bad.push(e.name+': '+e.message)}
   if(bad.length){failures++;mismatches++;if(!example){example=s;first={bad,required:r?.tasks,gaps:r?.gaps,questions:r?.questions?.map(q=>q.q),facts:r?.facts?.map(f=>[f.id,f.kind,f.quote])}}}
  }
  if(mismatches)details.push({scenario,base,mismatches,example,first})
 }
 parentPort.postMessage({runs,failures,details,invariantFailures})
}


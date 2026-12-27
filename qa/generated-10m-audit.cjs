'use strict'
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto')
function load(target){
 const file=n=>require(path.join(target,'dist',n))
 const review=file('review.js'),integrated=file('integrated-review.js'),w=file('workflow.js'),d=file('drafts.js'),l=file('requirement-state.js')
 const scopedRequire=n=>n==='./dist/review'?review:n==='node:fs'?{readFileSync:p=>fs.readFileSync(path.join(target,p),'utf8')}:require(n)
 const suites=new Function('require',fs.readFileSync(path.join(target,'million-audit.cjs'),'utf8').split('\nconst headers=')[0]+'\nreturn suites;')(scopedRequire)
 return {review,integrated,w,d,l,suites}
}
const workflowFamilies=[
 ['Build a website. Add search after login.','Login already exists.'],
 ['Build a booking app. Collect name.','Collect email too.'],
 ['Build a dashboard.','Use CSV as the data source.'],
 ['Build an appointment page. No checkout.','Send appointment reminders.'],
 ['Build a website. Add a contact form.','Send submissions to intake@example.test.'],
 ['Build a monthly PDF report.','Use Excel for the report.'],
 ['Build a store. No checkout.','Add product search.'],
 ['Design a brochure.','We will provide all copy and images.']
]
const scopeFamilies=[
 ['Build a website. Add search after login.','Search','Login'],
 ['Build a website. Add payments after login.','Payments','Login'],
 ['Build a dashboard. Add filters after login.','Filters','Login'],
 ['Build a website. Launch requires approved copy.','Launch','Content'],
 ['Build a booking app. Send reminders. Never send email.',null,null],
 ['Build a three-page website. Launch date must be January 4, 2027. Launch requires approved page copy from Priya. Priya will deliver approved page copy January 8, 2027.',null,null],
 ['Build a website. Add contact form. No payments.',null,null],
 ['Build a customer portal. Do not store card numbers. Store transaction history.',null,null]
]
const draftFamilies=[
 'Build a website. Add login. Do not process payments.',
 'Build a booking app. Add search after login.',
 'Build a dashboard that displays revenue using CSV.',
 'Build a contact form. Record name. Never collect email.',
 'Build a website. Launch date must be January 4, 2027. Launch date must be January 8, 2027.',
 'Create a weekly PDF report from our Excel sales sheet. Send it to finance every Monday at 9 am.',
 'Design a brochure. We will provide all copy and images.',
 'Build a customer portal. Do not store card numbers. Store transaction history.'
]
const currencies=['₹','$','€','£']
const separators=[' ','\n','\r\n','  ','\t','\n\n']
const caseFormat=[s=>s,s=>s.toUpperCase(),s=>s.toLowerCase()]
const offsets={classifier:10000,workflow:10000000,scope:20000000,draft:30000000}
function variant(kind,i,base,ordinal=i){
 const currency=currencies[ordinal%currencies.length]
 const separator=separators[Math.floor(ordinal/4)%separators.length]
 const format=caseFormat[Math.floor(ordinal/24)%caseFormat.length]
 // Each generated source differs by an explicit monetary value, not an invisible
 // or arbitrary case identifier. Currency, formatting, and scenario families vary.
 return format(base).replace(/\. /g,'.'+separator)+separator+'Budget '+currency+(offsets[kind]+i)+'.'
}
function assert(v,label){if(!v)throw Error(label)}
function exact(source,e){return Number.isInteger(e.at)&&e.at>=0&&typeof e.quote==='string'&&e.quote.length>0&&source.slice(e.at,e.at+e.quote.length)===e.quote}
function basic(source,r,generatedBudget){
 assert(!r.limited,'unexpected limited review')
 assert(r.facts.every(f=>exact(source,f)),'evidence span')
 assert(r.facts.some(f=>f.id==='Budget'&&f.quote.includes(String(generatedBudget))),'generated monetary evidence not recognized')
 assert(new Set(r.tasks).size===r.tasks.length,'duplicate task')
 assert(new Set(r.questions.map(q=>q.q)).size===r.questions.length,'duplicate question')
 assert(r.tasks.every(t=>r.facts.some(f=>f.id===t&&f.kind==='Required')),'unsupported task')
}
function stateEvidence(source,e){return Number.isInteger(e.sourceStart)&&e.sourceStart>=0&&source.slice(e.sourceStart,e.sourceEnd)===e.quote}
function checkCase(kind,i,api){
 const {review,integrated,w,d,l,suites}=api
 if(kind==='classifier'){
  const family=i%suites.length,[name,base,...checks]=suites[family],source=variant(kind,i,base,Math.floor(i/suites.length))
  const r=review(source);basic(source,r,offsets[kind]+i)
  assert(checks.every(fn=>fn(r)),'annotated case: '+name)
  return {source,family:name}
 }
 if(kind==='workflow'){
  const family=i%workflowFamilies.length,[base,answer]=workflowFamilies[family],source=variant(kind,i,base,Math.floor(i/workflowFamilies.length))
  const mode=Math.floor(i/workflowFamilies.length)%4,s=w.create(source)
  const text=answer // original carries unique relevant budget; reply semantics vary
  const p=w.preview(s,text),accept=mode!==1
  const next=w.commit(s,p,accept),eff=w.effective(next)
  assert(s.original===source&&s.events.length===0&&s.version===0,'mutated prior ledger')
  assert(next.original===source&&next.version===1&&next.events.length===1,'ledger identity/version')
  assert(eff.text===(accept?source+'\n'+text:source),'accepted/rejected effective text')
  const a=w.audit(next);basic(eff.text,a.base,offsets[kind]+i)
  for(const f of a.report.facts.filter(f=>f.evidence)){
   const e=f.evidence,span=eff.spans.find(s=>s.id===e.messageId)
   assert(span&&span.text.slice(e.start,e.end)===e.quote,'ledger provenance')
  }
  if(accept&&mode===0)assert(w.effective(w.undo(next)).text===source,'undo restores effective source')
  if(mode===2){const restored=w.deserialize(w.serialize(next));assert(w.effective(restored).text===eff.text&&restored.original===source&&restored.version===next.version,'roundtrip source/version')}
  if(mode===3){let rejected=false;try{w.commit(next,p,true)}catch{rejected=true}assert(rejected,'stale preview accepted')}
  return {source,reply:text,family:family+'/'+mode}
 }
 if(kind==='scope'){
  const family=i%scopeFamilies.length,[base,task,requires]=scopeFamilies[family],source=variant(kind,i,base,Math.floor(i/scopeFamilies.length))
  const r=integrated(source);basic(source,r,offsets[kind]+i)
  const graph=r.graph
  assert(new Set(graph.edges.map(e=>e.task+'\0'+e.requires)).size===graph.edges.length,'duplicate dependency')
  if(task&&requires&&requires!=='Content')assert(graph.edges.some(e=>e.task===task&&e.requires===requires),'explicit prerequisite edge')
  const ready=r.readiness,checks=ready.items.flatMap(item=>item.checks),summary=ready.summary
  assert(summary.total===checks.length,'readiness check count')
  for(const [prop,value] of [['passed','pass'],['open','open'],['blocked','blocked']])
   assert(summary[prop]===checks.filter(c=>c.state===value).length,'readiness '+prop+' count')
  assert(summary.invalidEvidence===0,'invalid readiness evidence')
  const projected=l.project(r,source)
  assert(projected.every(p=>p.evidence.every(e=>stateEvidence(source,e))&&p.blockers.every(b=>stateEvidence(source,b.evidence))),'lifecycle provenance')
  return {source,family:String(family)}
 }
 if(kind==='draft'){
  const family=i%draftFamilies.length,source=variant(kind,i,draftFamilies[family],Math.floor(i/draftFamilies.length))
  const r=integrated(source);basic(source,r,offsets[kind]+i)
  const originals=d.make(r),drafts=originals.slice(),section=1+i%3
  const manual=section===2?'[ ] Client-edited delivery note':section===3?'Does the client approve the new handoff?':'Client-edited delivery note'
  drafts[section]+='\n'+manual
  const full=d.full(source,drafts,originals)
  assert(full.startsWith('Original request\n'+source+'\n'),'original missing from full export')
  assert(full.includes(manual)&&full.includes('Edited draft · To be confirmed with the client'),'edit label/missing content')
  if(section===2)assert(full.includes('To be confirmed · '+manual),'manual task presented as confirmed')
  if(section===1)assert(full.includes('User edit · To be confirmed · '+manual),'manual requirement presented as confirmed')
  const email='test'+i+'@example.test'
  const redacted=d.redactExport(full+'\nContact '+email)
  assert(!redacted.includes(email)&&redacted.includes('[EMAIL REDACTED]'),'synthetic email redaction')
  assert(!originals[section].includes(manual),'original draft mutated')
  return {source,family:String(family),section}
 }
 throw Error('unknown module')
}
function describeCase(kind,i,api){
 if(kind==='classifier'){const family=i%api.suites.length;return {family:api.suites[family][0],source:variant(kind,i,api.suites[family][1],Math.floor(i/api.suites.length))}}
 const families=kind==='workflow'?workflowFamilies:kind==='scope'?scopeFamilies:draftFamilies
 const family=i%families.length,row=families[family]
 return {family,source:variant(kind,i,Array.isArray(row)?row[0]:row,Math.floor(i/families.length)),...(kind==='workflow'?{reply:row[1],mode:Math.floor(i/families.length)%4}:{})}
}
function main(){
 const [target,kind,startArg,countArg,pin]=process.argv.slice(2),start=Number(startArg),count=Number(countArg)
 const limits={classifier:4000000,workflow:2000000,scope:2000000,draft:2000000}
 assert(/^[0-9a-f]{40}$/.test(pin)&&Object.hasOwn(limits,kind)&&Number.isInteger(start)&&Number.isInteger(count)&&start>=0&&count>0&&start+count<=limits[kind],'invalid pinned audit arguments')
 const api=load(path.resolve(target)),t=Date.now()
 const out={commit:pin,module:kind,start,requested:count,attempted:0,passed:0,failed:0,status:'running',firstFailure:null,familyCounts:{}}
 const hash=crypto.createHash('sha256')
 for(let i=start;i<start+count;i++){
  out.attempted++
  try{const c=checkCase(kind,i,api);hash.update(c.source+'\0'+(c.reply||'')+'\n');out.passed++;out.familyCounts[c.family]=(out.familyCounts[c.family]||0)+1}
  catch(e){out.failed++;out.firstFailure={index:i,...describeCase(kind,i,api),invariant:e.message};break}
  if(out.attempted%50000===0)console.log(JSON.stringify({progress:out.attempted,module:kind,start,elapsedSeconds:(Date.now()-t)/1000}))
 }
 out.status=out.failed?'failed':out.attempted===count?'complete':'incomplete'
 out.elapsedSeconds=(Date.now()-t)/1000;out.passedSourceDigest=hash.digest('hex')
 console.log(JSON.stringify(out))
 if(out.failed||out.attempted!==count)process.exitCode=1
}
if(require.main===module)main()
module.exports={checkCase,describeCase,workflowFamilies,scopeFamilies,draftFamilies}

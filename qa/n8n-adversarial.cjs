'use strict'
// Manual synthetic QA only. Candidate expectations are not ground truth.
const W = require('../dist/workflow.js')
const kinds = new Set(['Required','Excluded','Unclear','Constraint','Context'])
const str = (v,n=2000) => typeof v==='string' && v.trim().length>0 && v.length<=n
function validate(raw) {
 if(typeof raw!=='string'||raw.length>30000) throw Error('Invalid batch length')
 const b=JSON.parse(raw)
 if(!Array.isArray(b?.cases)||b.cases.length<1||b.cases.length>6) throw Error('Expected 1–6 candidates')
 const ids=new Set(), inputs=new Set()
 for(const c of b.cases){
  if(!c||typeof c.id!=='string'||!/^[a-zA-Z0-9_-]{1,48}$/.test(c.id)||!str(c.input,2000)||!str(c.expected_behavior)||!str(c.forbidden_commitment)) throw Error('Invalid case')
  const norm=c.input.normalize('NFKC').toLowerCase().replace(/\s+/g,' ').trim()
  if(ids.has(c.id)||inputs.has(norm)) throw Error('Duplicate case')
  ids.add(c.id);inputs.add(norm)
  if(!Array.isArray(c.evidence)||c.evidence.length<1||c.evidence.length>8||!c.evidence.every(e=>exact(c.input,e))) throw Error('Invalid candidate evidence')
  if(!Array.isArray(c.checks)||c.checks.length<1||c.checks.length>5) throw Error('Expected 1–5 candidate checks')
  for(const x of c.checks){
   if(!x||!str(x.task,100)||!['task_present','task_absent','task_blocked','fact_kind'].includes(x.type)) throw Error('Unknown candidate check')
   if(x.type==='fact_kind'&&(!kinds.has(x.kind)||!str(x.quote,300)||!c.input.includes(x.quote))) throw Error('Invalid fact check')
  }
 }
 return b.cases
}
function exact(source,e){
 return !!e&&Number.isSafeInteger(e.at)&&e.at>=0&&str(e.quote,2000)&&source.slice(e.at,e.at+e.quote.length)===e.quote
}
// A candidate may quote a longer phrase than the engine's exact token.
 // Require same source occurrence and containment, not an arbitrary string match.
function containsEvidence(source,f,quote){
 if(!exact(source,f))return false
 for(let at=source.indexOf(quote);at>=0;at=source.indexOf(quote,at+1)){
  const end=at+quote.length, fend=f.at+f.quote.length
  if((at<=f.at&&fend<=end)||(f.at<=at&&end<=fend))return true
 }
 return false
}
function evidenceReferences(r){
 const refs=[]
 const add=(section,values)=>{for(const e of values||[])refs.push({section,at:e?.at,quote:e?.quote})}
 add('facts',r.facts)
 for(const c of r.conflicts||[])add('conflict',c.evidence)
 for(const kind of ['issues','edges','blockers'])for(const item of r.scopeIntelligence?.[kind]||[])add('scope '+kind,item.evidence)
 for(const item of r.acceptanceReadiness?.items||[]){
  add('acceptance',item.evidence)
  for(const check of item.checks||[]){add('acceptance '+check.id,check.evidence);add('acceptance conflict',check.conflictEvidence)}
 }
 return refs
}
function evaluate(c){
 const a=W.audit(W.create(c.input)), r=a.report
 const facts=r.facts.map(({id,kind,quote,at})=>({id,kind,quote,at}))
 // Source fidelity is a fixed invariant, independent of model labels.
 const refs=evidenceReferences(r)
 const invalidEvidence=refs.filter(f=>!exact(c.input,f)||!W.locate(a.eff,f.at,f.quote))
 const checks=c.checks.map(x=>{
  const match = x.type==='task_present'?r.tasks.includes(x.task):
    x.type==='task_absent'?!r.tasks.includes(x.task):
    x.type==='task_blocked'?!r.tasks.includes(x.task)&&r.graph.blockedTasks.includes(x.task)&&r.acceptanceReadiness.items.some(i=>i.id===x.task&&i.status==='blocked'):
    facts.some(f=>f.id===x.task&&f.kind===x.kind&&containsEvidence(c.input,f,x.quote))
  return {check:x,match}
 })
 return {id:c.id,input:c.input,expected_behavior:c.expected_behavior,forbidden_commitment:c.forbidden_commitment,
   evidence:c.evidence,tasks:r.tasks,blocked:r.graph.blockedTasks,facts,questions:r.questions,conflicts:r.conflicts,
   checks,evidenceReferences:refs.length,invalidEvidence,classification:invalidEvidence.length?'engine_invariant_failed':checks.every(x=>x.match)?'candidate_expectations_matched':'candidate_discrepancy_review_required'}
}
function run(raw){
 const results=validate(raw).map(evaluate)
 return {status:'engine_executed_candidate_labels_unverified',cases:results.length,
   discrepancies:results.filter(x=>x.classification==='candidate_discrepancy_review_required').length,
   invariantFailures:results.filter(x=>x.invalidEvidence.length).length,results}
}
if(require.main===module){
 try {
  const result=run(process.env.BRIEFREADY_BATCH)
  // Escape controls to keep synthetic text from being interpreted as runner commands.
  console.log(JSON.stringify({cases:result.cases,discrepancies:result.discrepancies,invariantFailures:result.invariantFailures,status:result.status}))
  for(const row of result.results)console.log(JSON.stringify(row))
  if(result.invariantFailures||result.discrepancies)process.exitCode=1
 } catch {console.error('Invalid candidate batch or engine execution error');process.exitCode=1}
}
module.exports={validate,evaluate,run,containsEvidence,evidenceReferences}

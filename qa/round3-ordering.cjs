// Pre-registered answer oracles; no fitting to these cases. Comparison isolates
// ordering on the same current engine's initial question pool and equal budgets.
const fs=require('node:fs'),path=require('node:path')
const review=require('../dist/integrated-review.js'),W=require('../dist/workflow.js')
const fixtures=require('./round3-heldout.json')
const budget={effort:6,turns:5}
const alias=id=>({'Timing':'Deadline','Booking flow':'Booking details','Migration':'Data migration'}[id]||id.split(' · ')[0])
function simulate(r,scenario,adaptive){
 const all=r.questions,ids=new Set(all.map(q=>q.id)),remaining=new Set(ids),trace=[]
 let effort=0,unmapped=0
 while(trace.length<budget.turns&&remaining.size){
  const pool=all.filter(q=>remaining.has(q.id))
  const ranked=W.rankQuestions(pool,r)
  const eligible=new Set(ranked.eligible.map(q=>q.id))
  const choices=adaptive?ranked.eligible:pool.filter(q=>eligible.has(q.id))
  if(!choices.length)break
  const q=choices[0],key=alias(q.id),oracle=scenario.answers[key]
  // No manufactured multi-decision coverage if the frozen oracle has no answer.
  const cost=oracle?.cost||1
  if(effort+cost>budget.effort)break
  if(!oracle)unmapped++
  const covered=[...remaining].filter(id=>id===q.id||(oracle?.covers||[]).includes(alias(id)))
  covered.forEach(id=>remaining.delete(id));effort+=cost
  trace.push({id:q.id,covered,cost,oracleMatched:!!oracle})
 }
 return {covered:ids.size-remaining.size,total:ids.size,effort,turns:trace.length,unmapped,remaining:[...remaining],trace}
}
const rows=fixtures.scenarios.map(s=>{
 const r=review(s.request),fixed=simulate(r,s,false),adaptive=simulate(r,s,true)
 return {id:s.id,firstFiveFixed:r.questions.slice(0,5).map(q=>q.id),firstFiveAdaptive:W.rankQuestions(r.questions,r).eligible.slice(0,5).map(q=>q.id),fixed,adaptive,outcome:adaptive.covered>fixed.covered?'win':adaptive.covered<fixed.covered?'loss':'tie'}
})
const aggregate=method=>rows.reduce((a,r)=>{for(const k of ['covered','total','effort','turns','unmapped'])a[k]+=r[method][k];return a},{covered:0,total:0,effort:0,turns:0,unmapped:0})
const result={method:'Synthetic oracle simulation, fixed engine order versus adaptive reranking after each oracle answer; shared eligible pool and fixed budgets; no human feedback or measured response time. Unmapped decisions are counted separately and only settle themselves at one unit. This is an ordering experiment, not end-to-end reply parsing.',budget,results:{fixed:aggregate('fixed'),adaptive:aggregate('adaptive'),wins:rows.filter(r=>r.outcome==='win').length,ties:rows.filter(r=>r.outcome==='tie').length,losses:rows.filter(r=>r.outcome==='loss').length},rows}
fs.writeFileSync(path.join(__dirname,'round3-convergence-ordering-results.json'),JSON.stringify(result,null,2)+'\n')
console.log(JSON.stringify(result.results))

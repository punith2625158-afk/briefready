'use strict'
const path=require('node:path')
const review=require(path.resolve(process.argv[2]||path.join(__dirname,'../dist/review.js')))
const fixtures=require('./semantic-review-fixtures.json')
const totals={briefs:fixtures.length,exactTaskSets:0,TP:0,FP:0,FN:0,exactQuotes:0,quotes:0,recognizedExclusions:0,unambiguousExclusions:0}
const mismatches=[]
for(const [index,[source,expected,excluded]] of fixtures.entries()){
 const result=review(source)
 const extra=result.tasks.filter(x=>!expected.includes(x))
 const missing=expected.filter(x=>!result.tasks.includes(x))
 totals.TP+=expected.length-missing.length
 totals.FP+=extra.length
 totals.FN+=missing.length
 totals.exactTaskSets+=Number(!extra.length&&!missing.length)
 totals.quotes+=result.facts.length
 totals.exactQuotes+=result.facts.filter(f=>source.slice(f.at,f.at+f.quote.length)===f.quote).length
 // This fixture is deliberately contradictory, not a clean email exclusion.
 if(source!=='Send reminders via email. Do not send email.'){
  totals.unambiguousExclusions+=excluded.length
  totals.recognizedExclusions+=excluded.filter(id=>result.facts.some(f=>f.id===id&&f.kind==='Excluded')).length
 }
 if(extra.length||missing.length)mismatches.push({case:index+1,source,extra,missing})
}
// Report task quality separately from exact quotation integrity.
const ratio=(n,d)=>d===0?null:n/d
const precision=ratio(totals.TP,totals.TP+totals.FP)
const recall=ratio(totals.TP,totals.TP+totals.FN)
const metrics={
 precision,recall,
 f1:ratio(2*totals.TP,2*totals.TP+totals.FP+totals.FN),
 exactTaskSetRate:ratio(totals.exactTaskSets,totals.briefs),
 evidenceIntegrity:ratio(totals.exactQuotes,totals.quotes),
 exclusionRecall:ratio(totals.recognizedExclusions,totals.unambiguousExclusions)
}
console.log(JSON.stringify({...totals,metrics,mismatches},null,2))
// Optional strict release gate: never silently pass an evidence corruption
// or an unexpected executable task. Recall misses remain visible for review.
if(process.env.STRICT_SEMANTIC_GATE==='1' &&
 (totals.briefs===0 || totals.quotes===0 || totals.exactQuotes!==totals.quotes ||
 totals.FP!==0 || totals.recognizedExclusions!==totals.unambiguousExclusions)){
 process.exitCode=1
}

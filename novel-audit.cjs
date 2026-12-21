// Frozen engineering fixtures, intentionally checked for specific properties only.
const fs = require('node:fs')
const crypto = require('node:crypto')
const path = require('node:path')
const rows = require('./qa/novel-cases.json')
const engine = path.resolve(process.argv[2] || './dist/review.js')
const review = require(engine)
const type = {'+':'Required','-':'Excluded','?':'Unclear','@':'Owner','=':'Constraint'}

function holds(check, result) {
 const {tasks,gaps,facts} = result
 const [id, field] = check.slice(1).split(':')
 if(check[0]==='!') return gaps.includes(id)
 if(check[0]==='~'){
   if(id==='task')return !tasks.includes(field)
   if(id==='fact')return !facts.some(f=>f.id===field)
   if(id==='confirmed')return !facts.some(f=>f.id===field && f.kind!=='Unclear')
   return !gaps.includes(id)
 }
 const ok=facts.some(f=>f.id===id && (!field||f.field===field) && f.kind===type[check[0]])
 return ok && (check[0]!=='+'||tasks.includes(id)) && (!['-','?'].includes(check[0])||field||!tasks.includes(id))
}
const digest=p=>crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex')
const report={engine:digest(engine),fixtures:digest('./qa/novel-cases.json'),cases:rows.length,passed:0,checks:0,matched:0,quotes:0,invalidQuotes:0,groups:{},failures:[]}
rows.forEach(([group,s,checks],i)=>{
 const result=review(s)
 const stats=report.groups[group]??={total:0,passed:0}
 stats.total++
 const missing=checks.filter(x=>!holds(x,result))
 report.checks+=checks.length
 report.matched+=checks.length-missing.length
 for(const f of result.facts) {
   report.quotes++
   if(!f.quote||!Number.isInteger(f.at)||f.at<0||s.slice(f.at,f.at+f.quote.length)!==f.quote){
     report.invalidQuotes++
     missing.push('invalid evidence')
   }
 }
 if(missing.length)report.failures.push({case:i+1,missing})
 else {report.passed++;stats.passed++}
})
console.log(JSON.stringify(report,null,2))
if(report.failures.length)process.exitCode=1

'use strict'
const review=require('../dist/review.js')
const cases=[
['Healthcare','Create a dashboard for clinic staff. Add booking. Do not enable payments.',['Dashboard','Booking'],['Payments']],
['Education','Build a website for the school. Add login. Never send email.',['Website','Login'],['Outbound email']],
['Logistics','Create a dashboard for dispatchers. Add a map. Add CSV export.',['Dashboard','Map','Export'],[]],
['Retail','Build a website. Add search. Add checkout pending legal approval.',['Website','Search'],[]],
['Finance','Create a dashboard. Do not add chat. Do not enable payments.',['Dashboard'],['Chat','Payments']],
['Enterprise','Add login. Add notifications. Notifications depend on login. No login.',[],[]],
['Hospitality','Build a website for the hotel. Add booking. No payments.',['Website','Booking'],['Payments']],
['Public services','Build a website. Add a contact form. Never send email.',['Website','Contact form'],['Outbound email']],
['Freelance quotation','Build a website for a bakery. Add a contact form. Do not enable payments.',['Website','Contact form'],['Payments']],
['Agency handoff','Create a dashboard for warehouse staff. Add CSV export. Do not add chat.',['Dashboard','Export'],['Chat']],
['Approval-gated retail','Build a website. Add search. Add checkout pending legal approval. Do not add chat.',['Website','Search'],['Chat']],
['Hospitality privacy','Build a website for a hotel. Add booking. Never send email.',['Website','Booking'],['Outbound email']]]
let tp=0,fp=0,fn=0,quotes=0,exact=0,excluded=0,recognized=0
const results=cases.map(([domain,source,expected,exclusions])=>{const r=review(source);const extra=r.tasks.filter(x=>!expected.includes(x));const missing=expected.filter(x=>!r.tasks.includes(x));const missedExclusions=exclusions.filter(id=>!r.facts.some(f=>f.id===id&&f.kind==='Excluded'));tp+=expected.length-missing.length;fp+=extra.length;fn+=missing.length;excluded+=exclusions.length;recognized+=exclusions.length-missedExclusions.length;quotes+=r.facts.length;exact+=r.facts.filter(f=>source.slice(f.at,f.at+f.quote.length)===f.quote).length;return {domain,source,expected,actual:r.tasks,extra,missing,missedExclusions}})
console.log(JSON.stringify({cases:cases.length,precision:tp/(tp+fp),recall:tp/(tp+fn),evidenceIntegrity:exact/quotes,exclusionRecall:recognized/excluded,results},null,2))
// Preserve the verified baseline: any missed or unexpected task, exclusion, or evidence span blocks release.
if(fp!==0||fn!==0||recognized!==excluded||exact!==quotes||quotes===0||excluded===0||tp===0){
  console.error('Cross-domain regression: semantic baseline violated')
  process.exitCode=1
}

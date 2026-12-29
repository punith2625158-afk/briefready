// From repo root: npm install --no-save --ignore-scripts fast-check@4.3.0
// node qa/feature-lists.cjs
const fc=require('fast-check')
const W=require('../dist/workflow')
const D=require('../dist/drafts')
const names=['Login','Payments','Search','Filters','Blog','Chat','Gallery','Notifications','Contact form']
const features=fc.uniqueArray(fc.constantFrom(...names),{minLength:2,maxLength:4})
const run=(name,property)=>{
 const r=fc.check(property,{seed:291226,numRuns:1000})
 console.log(name,r.numRuns,r.failed?r.counterexample:'passed',r.numShrinks)
 if(r.failed)process.exitCode=1
}
for(const [kind,endings] of [
 ['Unclear',['are optional','are both optional','are optional for now','are all optional','would be nice']],
 ['Excluded',['are not needed','are excluded','are not required','are out of scope']]
]){
 run(kind,fc.property(features,fc.constantFrom(' and ',' & '),fc.constantFrom(...endings),(ids,join,end)=>{
  fc.pre(!end.includes('both')||ids.length===2)
  const list=ids.slice(0,-1).join(', ')+join+ids.at(-1)
  const r=W.audit(W.create('Build a website. '+list+' '+end+'.')).report
  return r.tasks.join()==='Website'&&ids.every(id=>r.facts.some(f=>f.id===id&&f.kind===kind))&&
   D.make(r)[2].split('\n').filter(x=>x.startsWith('[ ]')).join()==='[ ] Build the website'
 }))
}
run('Contradiction',fc.property(fc.constantFrom(...names),fc.boolean(),fc.constantFrom('not required','excluded','not needed'),(id,reverse,negative)=>{
 const pair=[id+' is required.',id+' is '+negative+'.']
 const r=W.audit(W.create('Build a website. '+(reverse?pair.reverse():pair).join(' '))).report
 return r.tasks.join()==='Website'&&r.facts.some(f=>f.id===id&&f.kind==='Unclear')
}))

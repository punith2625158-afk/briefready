'use strict'
const {performance}=require('node:perf_hooks')
const os=require('node:os')
const review=require('../dist/review')
const drafts=require('../dist/drafts')
const lifecycle=require('../dist/requirement-state')
const sources=[...require('./scenarios.json'),...require('./scope-cases.json'),...require('./novel-cases.json')].map(c=>c[1])
function analyze(source){
 const result=review(source)
 if(!result.limited){drafts.make(result);lifecycle.project(result,source)}
}
for(let i=0;i<3;i++)for(const source of sources)analyze(source)
const timings=[]
for(let i=0;i<10;i++)for(const source of sources){
 const start=performance.now()
 analyze(source)
 timings.push(performance.now()-start)
}
timings.sort((a,b)=>a-b)
function percentile(p){return Number(timings[Math.ceil(p*timings.length)-1].toFixed(3))}
console.log(JSON.stringify({node:process.version,platform:process.platform,cpu:os.cpus()[0]?.model,inputs:sources.length,samples:timings.length,p50_ms:percentile(.5),p95_ms:percentile(.95),max_ms:percentile(1)},null,2))

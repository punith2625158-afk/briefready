const {performance}=require('node:perf_hooks'),os=require('node:os')
const W=require('../dist/workflow.js'),D=require('../dist/drafts.js'),L=require('../dist/requirement-state.js')
const baseline=process.argv[2]
if(!baseline)throw Error('Pass a path to a separate clean Round 2 checkout (a7a5635).')
const root=require('node:path').resolve(baseline)
const oldR=require(root+'/dist/review.js'),oldD=require(root+'/dist/drafts.js'),oldL=require(root+'/dist/requirement-state.js')
const sources=[...require('./scenarios.json'),...require('./scope-cases.json'),...require('./novel-cases.json')].map(c=>c[1])
const work={
 round2:s=>{const r=oldR(s);oldD.make(r);oldL.project(r,s)},
 round3:s=>{const a=W.audit(W.create(s));D.make(a.report);L.project(a.report,a.eff.text)}
}
const measurements={}
for(const [name,fn] of Object.entries(work)){for(let i=0;i<3;i++)for(const s of sources)fn(s);measurements[name]=[]}
for(let i=0;i<10;i++)for(const s of sources)for(const name of (i%2===0?['round2','round3']:['round3','round2'])){const start=performance.now();work[name](s);measurements[name].push(performance.now()-start)}
const summarize=x=>{x.sort((a,b)=>a-b);const p=n=>Number(x[Math.ceil(n*x.length)-1].toFixed(3));return {samples:x.length,p50_ms:p(.5),p95_ms:p(.95),p99_ms:p(.99),max_ms:p(1)}}
console.log(JSON.stringify({node:process.version,platform:process.platform,cpu:os.cpus()[0]?.model,developmentInputs:sources.length,round2:summarize(measurements.round2),round3:summarize(measurements.round3),note:'One local process, warmed; current engine includes reply evidence, readiness and ranking; not browser or network latency.'},null,2))

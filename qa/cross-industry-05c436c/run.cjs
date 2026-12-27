const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),{execFileSync}=require('node:child_process'),Module=require('node:module');
const repo=process.env.BR_REPO||process.cwd(),commit='05c436c7e46c50cbc4e9192b59a0d28c74604735',bank=process.argv[2]||path.join(__dirname,'bank.json');
const cache=new Map();
function pinned(name){if(cache.has(name))return cache.get(name).exports;const code=execFileSync('git',['-C',repo,'show',commit+':dist/'+name],{encoding:'utf8'});const mod={exports:{}};cache.set(name,mod);new Function('module','exports','require',code)(mod,mod.exports,x=>x.startsWith('./')?pinned(x.slice(2)):require(x));return mod.exports;}
const review=pinned('integrated-review.js');
const raw=fs.readFileSync(bank),cases=JSON.parse(raw),total={cases:cases.length,labels:0,correct:0,TP:0,FP:0,FN:0,blockTP:0,blockFN:0,unexpectedBlocks:0,quotes:0,invalid:0,errors:0},rows=[];
for(const [id,domain,source,expected,blocks] of cases){
  let r;try{r=review(source)}catch(e){total.errors++;rows.push({id,domain,error:String(e)});continue;}
  const tasks=r.tasks||[],facts=r.facts||[],blocked=[...new Set([...(r.graph?.blockedTasks||[]),...(r.scopeIntelligence?.blockedTasks||[]),...(r.scopeIntelligence?.issues||[]).filter(i=>i.blocking).flatMap(i=>i.tasks||[])])];
  const checks=expected.split(',').filter(Boolean).map(x=>{const [label,exp]=x.split(':');const matching=facts.filter(f=>f.id===label);const actual=tasks.includes(label)||matching.some(f=>f.kind==='Required')?'R':matching.some(f=>f.kind==='Unclear')?'O':matching.some(f=>f.kind==='Excluded')?'X':'?';total.labels++;if(exp===actual)total.correct++;if(exp==='R'&&actual==='R')total.TP++;if(exp!=='R'&&actual==='R')total.FP++;if(exp==='R'&&actual!=='R')total.FN++;return {label,exp,actual,pass:exp===actual,facts:matching.map(f=>[f.kind,f.quote])};});
  const missingBlocks=blocks.filter(b=>!blocked.includes(b));total.blockTP+=blocks.length-missingBlocks.length;total.blockFN+=missingBlocks.length;const extraBlocks=blocked.filter(b=>!blocks.includes(b));total.unexpectedBlocks+=extraBlocks.length;
  let quotes=0,invalid=[];const seen=new Set();function walk(x,p){if(!x||typeof x!=='object'||seen.has(x))return;seen.add(x);if(typeof x.quote==='string'&&Number.isInteger(x.at)){quotes++;if(x.at<0||!x.quote||source.slice(x.at,x.at+x.quote.length)!==x.quote)invalid.push({p,quote:x.quote,at:x.at});}Object.entries(x).forEach(([k,v])=>walk(v,p+'.'+k));}walk(r,'r');total.quotes+=quotes;total.invalid+=invalid.length;
  rows.push({id,domain,checks,tasks,blocked,missingBlocks,extraBlocks,quotes,invalid,questions:(r.questions||[]).map(q=>[q.id,q.q])});
}
console.log(JSON.stringify({commit,bankSHA256:crypto.createHash('sha256').update(raw).digest('hex'),total,rows},null,2))

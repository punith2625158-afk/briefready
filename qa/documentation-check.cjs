'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const files=['README.md','docs/ROUND3_CURRENT.md'];
let count=0;
for(const file of files){const text=fs.readFileSync(file,'utf8');for(const match of text.matchAll(/\]\(([^)]+)\)/g)){const link=match[1];if(/^(https?:|mailto:)/i.test(link))continue;const [target,anchor]=link.split('#');const dest=target?path.resolve(path.dirname(file),decodeURIComponent(target)):path.resolve(file);assert.ok(fs.existsSync(dest),`${file}: missing ${link}`);if(anchor&&dest.endsWith('.md')){const headings=fs.readFileSync(dest,'utf8').split('\n').filter(x=>/^#{1,6} /.test(x)).map(x=>x.replace(/^#+ /,'').trim().toLowerCase().replace(/[^\p{L}\p{N}_ -]/gu,'').replace(/ /g,'-'));assert.ok(headings.includes(decodeURIComponent(anchor)),`${file}: missing heading ${link}`);}count++;}}
console.log(`PASS: ${count} local documentation references checked`);

// The manifest describes the tested runtime. Its report may be packaged
// later, so never require a self-referential HEAD hash in the document.
const {createHash}=require('node:crypto')
const guide=fs.readFileSync('docs/ROUND3_CURRENT.md','utf8')
const manifest=guide.split('## Release identification')[1].split('\n## ')[0]
const generator=fs.readFileSync('docs/generate_round3_pdf.py','utf8')
const runtime=manifest.match(/\/commit\/([0-9a-f]{40})\)/)?.[1]
assert.ok(runtime && generator.includes("sha='"+runtime+"'"),'Report source and release manifest disagree')
const ids=new Set([...manifest.matchAll(/\/actions\/runs\/(\d+)/g)].map(m=>m[1]))
assert.equal(ids.size,5,'Expected five distinct release checks')
for(const id of ids)assert.ok(generator.includes('/actions/runs/'+id+"'"),'Missing report run '+id)
for(const round of [2,3]){
 const bytes=fs.readFileSync('docs/BriefReady_Round'+round+'.pdf')
 const digest=createHash('sha256').update(bytes).digest('hex')
 assert.ok(manifest.includes(digest),'PDF digest mismatch for round '+round)
 if(round===3)assert.ok(manifest.includes(bytes.length.toLocaleString('en-US')+' bytes'),'Report byte count changed')
}
const total=manifest.match(/\*\*([\d,]+)\/\1 Node entries passed/)?.[1]
assert.ok(total && generator.includes(total+'/'+total),'Report and manifest have different Node totals')
console.log('PASS: report source, five workflow links, test count and both PDF digests')

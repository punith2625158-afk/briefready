'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const files=['README.md','docs/ROUND3_CURRENT.md'];
let count=0;
for(const file of files){const text=fs.readFileSync(file,'utf8');for(const match of text.matchAll(/\]\(([^)]+)\)/g)){const link=match[1];if(/^(https?:|mailto:)/i.test(link))continue;const [target,anchor]=link.split('#');const dest=target?path.resolve(path.dirname(file),decodeURIComponent(target)):path.resolve(file);assert.ok(fs.existsSync(dest),`${file}: missing ${link}`);if(anchor&&dest.endsWith('.md')){const headings=fs.readFileSync(dest,'utf8').split('\n').filter(x=>/^#{1,6} /.test(x)).map(x=>x.replace(/^#+ /,'').trim().toLowerCase().replace(/[^\p{L}\p{N}_ -]/gu,'').replace(/ /g,'-'));assert.ok(headings.includes(decodeURIComponent(anchor)),`${file}: missing heading ${link}`);}count++;}}
console.log(`PASS: ${count} local documentation references checked`);

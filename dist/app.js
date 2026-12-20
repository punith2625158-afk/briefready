const $=id=>document.getElementById(id),raw=$('raw'),out=$('out')
const examples=['','Build a modern website with three pages and a contact form. We will provide the logo. No payments. Maybe add a blog if budget allows. Need it ASAP.','Create a booking app for Android with login. No checkout. Budget ₹50,000. Deliver in 3 weeks.','We need a clean sales dashboard with search and CSV export. Maybe add chat. We will provide content.','Build a mobile-friendly appointment page. Collect name and email. Send reminders, but never send email.']
let drafts=[],originals=[],selected,timer,report
const names=['Findings','Brief','Checklist','Questions']
function note(t){$('status').textContent=t;clearTimeout(timer);timer=setTimeout(()=>$('status').textContent='',2600)}
function edited(){return drafts.some((s,i)=>s!==originals[i])}
function full(){return drafts.map((v,i)=>i?names[i]+(v!==originals[i]?' (edited · verify with client)':'')+'\n'+v:'Original request\n'+raw.value).join('\n\n')}
$('print-review').onclick=()=>window.print()
window.onbeforeprint=()=>$('printout').textContent=full()
window.onafterprint=()=>$('printout').textContent=''
async function copy(s){try{await navigator.clipboard.writeText(s);note('Copied to clipboard')}catch{let t=document.createElement('textarea');document.body.append(t);t.value=s;t.select();let copied=false;try{copied=document.execCommand('copy')}catch{}finally{t.remove()}if(copied)note('Copied');else{$('manual-text').value=s;$('manual-copy').showModal();$('manual-text').focus();$('manual-text').select();note('Clipboard unavailable. Use the manual copy box.')}}}
$('manual-close').onclick=()=>$('manual-copy').close();$('manual-copy').onclose=()=>$('manual-text').value='';
function count(){$('count').textContent=raw.value.length.toLocaleString()+' / 8,000';$('msg').textContent=''}
raw.oninput=count
function restart(value){
 if(edited()&&!confirm('Discard your edited drafts?'))return
 drafts=[];originals=[];selected=0;report=undefined;out.value='';$('facts').replaceChildren();$('tabs').replaceChildren();$('printout').textContent='';raw.readOnly=false;raw.value=value;count();$('result').hidden=$('all').hidden=true;$('empty').hidden=false;$('run').textContent='Review request  →';raw.focus();return true
}
$('examples').onchange=e=>{restart(examples[e.target.selectedIndex]);e.target.selectedIndex=0}
$('clear').onclick=()=>restart('')
$('quick-demo').onclick=()=>{
 if(raw.value.trim()&&raw.value!==examples[4]&&!edited()&&!confirm('Replace the current request with the sample?'))return
 if(restart(examples[4])){$('run').click();$('status').textContent='Example loaded. Select a finding to see its exact source.'}
}

function render(i){
 selected=i
 for(let [k,b] of [...$('tabs').children].entries())b.setAttribute('aria-pressed',k===i)
 $('editor').hidden=!i;$('facts').hidden=!!i;out.value=drafts[i];out.setAttribute('aria-label','Edit '+names[i]);out.setAttribute('aria-describedby','hint');hint()
}
function hint(){$('hint').textContent=drafts[selected]!==originals[selected]?'Edited draft · Check changes with the client. Source findings stay unchanged.':'Editable draft · Check against the original before sharing.'}
out.oninput=()=>{drafts[selected]=out.value;hint()}
$('reset').onclick=()=>{if(!selected)return;drafts[selected]=originals[selected];render(selected);note('Original section restored')}
$('copy').onclick=()=>copy((drafts[selected]!==originals[selected]?'Edited draft · verify with client\n':'')+drafts[selected])
$('all').onclick=()=>copy(full())
$('run').onclick=()=>{
 if(raw.readOnly)return restart(raw.value)
 if(raw.value.length>8000)return $('msg').textContent='Keep the request under 8,000 characters.';
 if(!/[\p{L}\d]/u.test(raw.value))return $('msg').textContent='Enter a project request first.'
 try{report=review(raw.value)}catch{$('msg').textContent='Could not review the request. Shorten it and retry.';return}
 const {facts,gaps,tasks,questions}=report,confirmed=facts.filter(f=>f.kind!=='Unclear'),unclear=facts.filter(f=>f.kind==='Unclear')
 const required=confirmed.filter(f=>f.kind==='Required'), exclusions=confirmed.filter(f=>f.kind==='Excluded'), constraints=confirmed.filter(f=>!['Required','Excluded'].includes(f.kind))
 const label=f=>f.id+(f.field?' · '+f.field:'')
 const rows=arr=>arr.map(f=>'- '+label(f)+' ('+f.kind+') — “'+f.quote+'”').join('\n')||'None identified'
 const missing=gaps.map(s=>'- '+s+' — To be confirmed').join('\n')||'No additional gaps detected'
 originals=['','Confirmed requirements\n'+rows(required)+'\n\nExclusions\n'+rows(exclusions)+'\n\nConstraints and responsibilities\n'+rows(constraints)+'\n\nUnclear · To be confirmed\n'+rows(unclear)+'\n\nMissing\n'+missing,
 (tasks.map(t=>'[ ] '+t+' — '+[...new Set(confirmed.filter(f=>f.id===t&&f.kind==='Required').map(f=>f.field||f.quote))].join(', ')).join('\n')||'No clear builder tasks yet.')+'\n\nProposed scope · confirm before adding\n'+(unclear.filter(f=>!['Review wording','Timing','Quality'].includes(f.id)).map(f=>'- '+label(f)+' — “'+f.quote+'”').join('\n')||'None identified')+'\n\nConstraints, exclusions and responsibilities\n'+rows(confirmed.filter(f=>f.kind!=='Required')),
 questions.map((q,i)=>(i+1)+'. '+q.q).join('\n')||'No outstanding questions detected.']
 drafts=originals.slice()
 raw.readOnly=true;$('run').textContent='Edit request';$('empty').hidden=true;$('result').hidden=$('all').hidden=false
 $('tabs').replaceChildren();names.forEach((n,i)=>{let b=document.createElement('button');b.textContent=n;b.onclick=()=>render(i);$('tabs').append(b)})
 let root=$('facts');root.replaceChildren()
 function el(tag,t,parent=root){let x=document.createElement(tag);x.textContent=t;parent.append(x);return x}
 el('small','Select a finding to highlight its original wording.')
 for(const [name,arr] of [['Confirmed',required],...(exclusions.length?[['Excluded',exclusions]]:[]),...(constraints.length?[['Constraints',constraints]]:[]),['Unclear',unclear],['Missing',gaps]]){
 let h=el('h3',name+' ',root);h.className='finding-'+name.toLowerCase();el('span',String(arr.length),h)
 for(const f of arr){
 if(typeof f==='string'){el('div',f+' · To be confirmed').className='fact';continue}
 let b=el('button','');b.className='fact';el('b',f.id+' · '+f.kind+(f.field?' · '+f.field:''),b);b.append('“'+f.quote+'”');b.onclick=()=>{raw.focus();raw.setSelectionRange(f.at,f.at+f.quote.length);raw.scrollIntoView({block:'center'})}
 }}
 if(questions.length>5) el('p','All '+questions.length+' ranked questions can be edited in Questions and included in Copy all.');
 render(0);$('panel').focus()
}

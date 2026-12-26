'use strict'
// Pure projections for delivery planning. Suggestions never authorize work.
const Delivery=(()=>{
 const checks={
  Login:'When valid credentials are supplied, the system shall sign in the account. Invalid credentials shall leave it signed out.',
  Dashboard:'When the dashboard opens with known test data, it shall show the expected values from that data.',
  'Guest checkout':'When a guest completes checkout, the system shall accept the order without requiring an account.',
  'Order tracking':'When a customer opens an authorized order, the system shall show the current status of that order.',
  'Contact form':'When a visitor submits valid details, the system shall deliver them to the agreed recipient.',
  Booking:'When a requested slot is unavailable, the system shall prevent a duplicate booking.',
  Search:'When a search matches no records, the system shall show an empty result without stale matches.',
  Filters:'When a filter is applied, every visible record shall satisfy the selected filter.',
  Payments:'When a payment fails, the system shall keep the order unpaid.',
  Chat:'When a message is sent, the intended recipient shall receive it once.',
  Blog:'When an authorized author publishes a post, the post shall appear in the blog.',
  Website:'When a visitor follows each agreed navigation link, the corresponding page shall open.',
  'File upload':'When a file violates an agreed upload limit, the system shall reject it and explain why.'
 }
 const formatName={csv:'CSV',pdf:'PDF',excel:'Excel'}
 function permissionCheck(p){
  const resource=[formatName[p.format],p.object||(p.format?'file':'')].filter(Boolean).join(' ')||'requested content'
  const outcome=p.mode==='deny'?'deny':'allow'
  const rule='When someone in the '+p.actor+' role attempts to '+p.action+' the '+resource+', the system shall '+outcome+' the action.'
  return rule+(p.mode==='exclusive'?' Users outside that role shall be denied.':'')
 }
 function derive(r){
  const waiting=new Set(r.graph.waiting),tests=[],covered=new Set()
  for(const f of r.facts){
   if(f.kind==='Superseded'||f.held||f.conflict||f.kind==='Unclear'||waiting.has(f.id))continue
   let text
   if(f.permission&&f.permission.mode!=='only')text=permissionCheck(f.permission)
   else if(f.kind==='Required'&&!covered.has(f.id)){
    if(f.id==='Export'){
     const type=f.quote.match(/\b(pdf|csv|excel|xlsx)\b/i)?.[0]
     text='When an export completes, the resulting '+(type?type.toUpperCase()+' ':'')+'file shall contain the selected data.'
    }else if(Object.hasOwn(checks,f.id))text=checks[f.id]
   }
   if(text){
    covered.add(f.id)
    tests.push({id:f.id,text,at:f.at,quote:f.quote,decided:!!f.decided})
   }
  }
  const stages=r.graph.stages.map(batch=>batch.filter(id=>!waiting.has(id))).filter(x=>x.length)
  const uncovered=r.tasks.filter(id=>!covered.has(id)&&!waiting.has(id))
  return {tests,stages,uncovered}
 }
 // Question text can stay the same even when the work it covers changes.
 const dependencies={
  Access:['Login','Access rules','Export','Guest checkout'],
  'Dashboard data':['Dashboard','Data source','Export','Filters'],
  'Page names':['Website','Blog','Pages','Page details'],
  'Guest verification':['Guest checkout','Login','Order tracking'],
  'Payment flow':['Payments','Guest checkout'],
  'Content owner':['Website','Store','Blog','App','Gallery','Menu'],
  'Report data source':['Report','Data source'],'Report recipient':['Report'],
  'Visitor actions':['Website','Guest checkout','Store']
 }
 function basis(r,id){
  const relevant=dependencies[id]
  if(!relevant&&id!=='Acceptance')return ''
  const keys=r.facts.filter(f=>relevant?relevant.includes(f.id):
   ['Required','Excluded','Unclear','Constraint'].includes(f.kind)&&f.id!=='Acceptance')
   .map(f=>[f.id,f.kind,f.field||'',f.quote.trim().toLowerCase(),!!f.decided]).sort()
  return JSON.stringify(keys)
 }
 // Commands describe a delta. Omitted requirements survive. Never mutate the
 // baseline or manufacture source offsets by concatenating the two requests.
 function preview(r,change){
  const add=new Set(),remove=new Set()
  for(const f of change.facts){
   if(!['Required','Excluded'].includes(f.kind)||f.field||f.permission||f.conflict)throw Error('Use a simple add or remove instruction, or compare a full replacement.')
   const target=f.kind==='Required'?add:remove
   target.add(f.id)
  }
  if(!add.size&&!remove.size)throw Error('Enter a supported change.')
  if([...add].some(id=>remove.has(id)))throw Error('Choose one action for each feature.')
  const retained=r.tasks.filter(id=>!remove.has(id))
  const scope=new Set([...retained,...add])
  const affected=new Map(),risks=[],questions=[],recheck=new Set()
  for(const id of remove){
   if(!r.tasks.includes(id))risks.push(id+' was outside the confirmed tasks.')
   const downstream=r.graph.impact.find(x=>x.prerequisite===id)
   for(const item of downstream?.affected||[]){
    if(scope.has(item.task))affected.set(item.path.join(' → '),item)
   }
  }
  for(const id of add){
   if(r.facts.some(f=>f.id===id&&['Excluded','Unclear'].includes(f.kind)))
    risks.push(id+' requires a new decision because the current scope restricts it.')
  }
  const guest=scope.has('Guest checkout')
  if(guest&&(add.has('Guest checkout')||remove.has('Login'))){
   if(scope.has('Order tracking')){
    risks.push('Order tracking may need a new way to identify guests.')
    questions.push('How should guests prove ownership before viewing an order?')
   }
   if(scope.has('Payments'))questions.push('How will a guest receive a payment receipt without an account?')
  }
  for(const d of r.answers||[]){
   if(d.inactive||d.action==='Note')continue
   if(d.id==='Acceptance'||[...add,...remove,...[...affected.values()].map(x=>x.task)].some(id=>d.id===id||dependencies[d.id]?.includes(id)))recheck.add(d.id)
  }
  for(const item of affected.values())questions.push('What replaces the prerequisite for '+item.task.toLowerCase()+'?')
  return {add:[...add],remove:[...remove],retained,affected:[...affected.values()],risks,
   questions:[...new Set(questions)],recheck:[...recheck],checks:derive(change).tests.filter(t=>add.has(t.id))}
 }
 return {derive,basis,preview}
})()
if(typeof module!=='undefined')module.exports=Delivery

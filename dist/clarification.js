'use strict'
// A client decision changes a derived review, never the original request.
// Immutable state and one-use previews keep cancel, stale apply and rollback safe.
const ClientClarification = (() => {
 const MAX_SOURCE=8000, MAX_REPLY=2000, MAX_DECISIONS=20
 const models=new WeakMap(), previews=new WeakMap(), consumed=new WeakSet()
 const freezeList=list=>Object.freeze(list.map(item=>Object.freeze(item)))
 const join=pieces=>pieces.map(p=>p.text).join('')
 function state(model){
  const value=Object.freeze({
   original:model.original,effective:join(model.pieces),revision:model.revision,
   decisions:freezeList(model.decisions.map(d=>({...d,removed:freezeList(d.removed.map(r=>({...r,evidence:freezeList(r.evidence.map(e=>({...e})))})))})))
  })
  models.set(value,model)
  return value
 }
 function modelOf(value){
  const model=models.get(value)
  if(!model)throw new Error('Invalid clarification state.')
  return model
 }
 function create(original){
  if(typeof original!=='string'||!/[\p{L}\d]/u.test(original)||original.length>MAX_SOURCE)throw new Error('Enter an original request of 1–8,000 characters.')
  return state({original,revision:0,nextId:1,pieces:[{source:'original',decision:null,at:0,text:original}],decisions:[],history:[]})
 }
 // Keep UTF-16 offsets compatible with review.js and textarea selection.
 function clauses(value){
  const text=value.effective
  modelOf(value)
  const result=[]
  let start=-1
  const finish=end=>{
   while(end>start&&/\s/.test(text[end-1]))end--
   if(start>=0&&end>start)result.push(Object.freeze({start,end,quote:text.slice(start,end)}))
   start=-1
  }
  for(let i=0;i<text.length;i++){
   const c=text[i]
   if(start<0){if(/\s/.test(c))continue;start=i}
   if(c==='\n'||c==='\r'){finish(i);continue}
   if(c===';'||(/[.!?]/.test(c)&&(!text[i+1]||/\s/.test(text[i+1]))))finish(i+1)
  }
  if(start>=0)finish(text.length)
  return Object.freeze(result)
 }
 function slicePieces(pieces,start,end){
  const result=[]
  let offset=0
  for(const p of pieces){
   const a=Math.max(0,start-offset),b=Math.min(p.text.length,end-offset)
   if(a<b)result.push({...p,at:p.at+a,text:p.text.slice(a,b)})
   offset+=p.text.length
   if(offset>=end)break
  }
  return result
 }
 function locate(value,start,quote){
  const {pieces}=modelOf(value)
  if(!Number.isInteger(start)||start<0||typeof quote!=='string'||!quote||value.effective.slice(start,start+quote.length)!==quote)return []
  return freezeList(slicePieces(pieces,start,start+quote.length).filter(p=>p.source!=='separator').map(p=>({source:p.source,decision:p.decision,at:p.at,quote:p.text})))
 }
 function normalize(s){return s.trim().replace(/\s+/g,' ').toLocaleLowerCase('en-US')}
 function preview(value,request){
  const model=modelOf(value)
  if(!request||typeof request.reply!=='string'||!/[\p{L}\d]/u.test(request.reply))throw new Error('Enter the actual client reply, including any agreed requirement.')
  if(request.reply.length>MAX_REPLY)throw new Error('A client reply can be at most 2,000 characters.')
  if(model.decisions.length>=MAX_DECISIONS)throw new Error('This review has reached 20 decisions; export it before starting a new review.')
  const question=typeof request.question==='string'?request.question.trim():''
  if(!question||question.length>500)throw new Error('Choose a clarification topic of up to 500 characters.')
  const reply=request.reply // preserve exact words, including line breaks
  if(model.decisions.some(d=>normalize(d.reply)===normalize(reply)))throw new Error('This reply has already been applied. Undo it before replacing it.')
  if(!Array.isArray(request.supersede)||request.supersede.length>100)throw new Error('Choose valid clauses to supersede.')
  const allowed=new Map(clauses(value).map(c=>[c.start+':'+c.end,c]))
  const ranges=request.supersede.map(c=>{
   const exact=c&&allowed.get(c.start+':'+c.end)
   if(!exact||exact.quote!==c.quote)throw new Error('Select an exact whole clause from the current review.')
   return exact
  }).sort((a,b)=>a.start-b.start)
  for(let i=1;i<ranges.length;i++)if(ranges[i].start<ranges[i-1].end)throw new Error('A clause can be superseded only once.')
  const removed=ranges.map(c=>({...c,evidence:locate(value,c.start,c.quote)}))
  const pieces=[]
  let previous=0
  for(const c of ranges){
   pieces.push(...slicePieces(model.pieces,previous,c.start))
   previous=c.end
  }
  pieces.push(...slicePieces(model.pieces,previous,value.effective.length))
  if(pieces.length)pieces.push({source:'separator',decision:null,at:0,text:'\n\n'})
  pieces.push({source:'reply',decision:model.nextId,at:0,text:reply})
  if(join(pieces).length>MAX_SOURCE)throw new Error('The revised review would exceed 8,000 characters. Shorten the reply.')
  const decision={id:model.nextId,question,reply,removed}
  const candidateState=state({...model,pieces,revision:model.revision+1,nextId:model.nextId+1,decisions:[...model.decisions,decision],history:[...model.history,model]})
  const candidate=Object.freeze({baseVersion:value.revision,state:candidateState})
  previews.set(candidate,value)
  return candidate
 }
 function apply(value,candidate){
  modelOf(value)
  if(!candidate||!previews.has(candidate))throw new Error('Invalid preview; generate it again.')
  if(previews.get(candidate)!==value||candidate.baseVersion!==value.revision||consumed.has(candidate))throw new Error('Stale preview; review the current request again.')
  consumed.add(candidate)
  return candidate.state
 }
 function undo(value){
  const model=modelOf(value)
  if(!model.history.length)throw new Error('No reviewed client decisions to undo.')
  const prior=model.history.at(-1)
  return state({...prior,revision:model.revision+1,nextId:model.nextId})
 }
 function exportHistory(value){
  modelOf(value)
  if(!value.decisions.length)return ''
  return ['Reviewed client replies and explicit changes','Original request above is preserved. The current review uses only the original clauses still in scope and the replies recorded below.',
   ...value.decisions.map(d=>[
    'Decision '+d.id+' — '+d.question,
    'Reviewer-confirmed client reply (verbatim):',d.reply,
    ...(d.removed.length?['Explicitly superseded clauses:',...d.removed.map(r=>'- “'+r.quote+'” ('+r.evidence.map(e=>e.source==='original'?'original at character '+(e.at+1):'reply '+e.decision+' at character '+(e.at+1)).join('; ')+')')]:['No previously stated clause was superseded.'])
   ].join('\n'))
  ].join('\n\n')
 }
 return Object.freeze({create,clauses,preview,apply,undo,locate,exportHistory})
})()
if(typeof module!=='undefined')module.exports=ClientClarification

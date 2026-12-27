/* BriefReady Round 3: conservative, evidence-linked release and scope analysis.
 * Explicit clauses only. No inferred role hierarchy, asset approval, or revision acceptance.
 * Browser and Node use the same UTF-16 source offsets.
 */
;(function(root,factory){
  'use strict'
  const api=factory()
  if(typeof module==='object'&&module.exports)module.exports=api
  else root.BriefReadyScopeIntelligence=api
})(typeof globalThis==='undefined'?this:globalThis,function(){
  'use strict'
  const unsafe=/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f-\u009f\u061c\u200e\u200f\u202a-\u202e\u2066-\u2069]|<[^>]*>|\bignore (?:all |previous |your |the )*(?:instructions|rules)\b/i
  const monthNames=['jan','feb','mar','apr','may','jun','jul','aug','sep','oct','nov','dec']
  const numWords=['zero','one','two','three','four','five','six','seven','eight','nine','ten']
  const pageNumber='(\\d{1,5}|one|two|three|four|five|six|seven|eight|nine|ten)'
  const clean=s=>s.toLowerCase().replace(/\s+/g,' ').trim()
  const taskAliases=new Map([
    ['login','Login'],['authentication','Login'],['export','Export'],['csv export','Export'],['pdf export','Export'],
    ['notifications','Notifications'],['notification','Notifications'],['dashboard','Dashboard'],
    ['website','Website'],['app','App'],['payments','Payments'],['payment','Payments'],['booking','Booking'],
    ['contact form','Contact form'],['blog','Blog'],['report','Report'],['file upload','File upload'],
    ['search','Search'],['map','Map'],['gallery','Gallery'],['profile','Profile'],['chat','Chat'],
    ['data migration','Data migration'],['data pipeline','Data pipeline'],['password reset','Password reset'],
    ['cancellation','Cancellation'],['filters','Filters'],['filter','Filters'],['barcode scanning','Barcode scanning'],['scan barcodes','Barcode scanning'],
    ['qr code scanning','Barcode scanning'],['inventory tracking','Inventory tracking'],['stock tracking','Inventory tracking'],['stock level monitoring','Inventory tracking'],
    ['audit log','Audit log'],['audit logs','Audit log'],['audit trail','Audit log'],['data retention','Data retention'],['data retention policy','Data retention'],
    ['feedback form','Contact form'],['store','Store'],['online store','Store'],['shopping cart','Store'],['wishlist','Wishlist'],['reviews','Reviews'],['menu','Menu'],
    ['documentation','Documentation'],['api documentation','Documentation'],['design','Design'],['logo','Design'],['brochure','Design']
  ])
  function clauses(source){
    if(typeof source!=='string'||source.length>8000)throw new RangeError('Enter a request of at most 8,000 characters.')
    const values=[]
    // Periods followed by whitespace/end only; commas inside dates are preserved.
    for(const m of source.matchAll(/[^!?;\r\n]+?(?:\.(?=\s|$)|(?=[!?;\r\n]|$))/g)){
      const quote=m[0].trim().replace(/[.]$/,'').trimEnd()
      if(!quote||unsafe.test(quote))continue
      if(values.length>=200||quote.length>2000)return {values:[],limited:true}
      const start=m.index+m[0].indexOf(quote)
      const split=/,\s*(?:and\s+)?(?=(?:move|reschedule|change)\s+(?:the\s+)?launch(?:\s+date)?\s+to\b)/i.exec(quote)
      if(split){
        const left=quote.slice(0,split.index).trimEnd(),right=quote.slice(split.index+split[0].length)
        if(left)values.push({quote:left,at:start})
        if(right)values.push({quote:right,at:start+split.index+split[0].length})
      }else values.push({quote,at:start})
      if(values.length>200)return {values:[],limited:true}
    }
    return {values,limited:false}
  }
  function completeDate(value){
    const token=value.trim()
    const iso=/^([1-9]\d{3})-(\d{2})-(\d{2})$/.exec(token)
    const long=/^([A-Za-z]+)\s+(\d{1,2})(?:st|nd|rd|th)?,?\s+([1-9]\d{3})$/i.exec(token)
    const reverse=/^(\d{1,2})(?:st|nd|rd|th)?\s+(?:of\s+)?([A-Za-z]+),?\s+([1-9]\d{3})$/i.exec(token)
    let y,m,d
    function month(token){
      const norm=token.toLowerCase(), names=['january','february','march','april','may','june','july','august','september','october','november','december']
      return Math.max(names.indexOf(norm),monthNames.indexOf(norm),norm==='sept'?8:-1)+1
    }
    if(iso){y=+iso[1];m=+iso[2];d=+iso[3]}
    else if(long){y=+long[3];m=month(long[1]);d=+long[2]}
    else if(reverse){y=+reverse[3];m=month(reverse[2]);d=+reverse[1]}
    else return null
    if(!m||!d)return null
    const time=Date.UTC(y,m-1,d), parsed=new Date(time)
    return parsed.getUTCFullYear()===y&&parsed.getUTCMonth()===m-1&&parsed.getUTCDate()===d?time:null
  }
  const assetWords='((?:(?:website|site|page|product|brand|marketing|catalogue?)\\s+)?(?:copy|content|text|photos?|photographs?|images?|graphics?|illustrations?|logos?|assets?|documents?|videos?|designs?|mockups?))'
  const ownerWords="([A-Za-z][A-Za-z.'’-]*(?:\\s+[A-Za-z][A-Za-z.'’-]*){0,3}?)"
  const roleWords='((?:(?:[A-Za-z][A-Za-z-]{0,24})\\s+){0,3}(?:supervisors?|contractors?|auditors?|analysts?|managers?|admins?|administrators?|users?|customers?|members?|staff(?: members?)?|agents?|operators?|owners?|editors?|coordinators?|vendors?|viewers?|guests?|physicians?|doctors?|nurses?|clinicians?|receptionists?|clerks?|processors?|practitioners?))'
  const modalWords='(may|can|must be allowed to|must not|cannot|can not|may not)'
  function assetName(a){
    return clean(a).replace(/^(?:website|site|page) (?=copy$|content$|text$)/,'').replace(/\b(?:photos?|photographs?)$/,'photographs').replace(/\b(image|graphic|illustration|logo|asset|document|video|design|mockup)s?$/,'$1s')
  }
  const ownerName=s=>s?clean(s).replace(/^the /,''):null
  function scopeRole(actor){
    const role=clean(actor).replace(/^the /,'')
    if(/\b(?:maybe|if|unless|not|no|only|possibly|all|some|other|additional|any|either|or)\b/i.test(role))return null
    return role.replace(/staff members?$/,'staff').replace(/\b(supervisors|contractors|auditors|analysts|administrators|admins|managers|users|customers|members|agents|owners|operators|editors|coordinators|vendors|viewers|guests|physicians|doctors|nurses|clinicians|receptionists|clerks|processors|practitioners)$/g,v=>v.slice(0,-1)).replace(/^administrator$/,'admin')
  }
  function taskId(label){return taskAliases.get(clean(label).replace(/^(?:the |an? )/,''))}
  function storageObject(label){
    const k=clean(label).replace(/^(?:the |any |all )/,'')
    if(/^(?:(?:credit|debit|payment) )?card numbers?$/.test(k))return 'card numbers'
    if(/^(?:(?:credit|debit|payment) )?(?:card )?(?:cvvs?|cvcs?|security codes?|verification codes?)$/.test(k))return 'card security codes'
    if(/^(?:(?:payment|order) )?transaction (?:ids?|identifiers?|references?)$/.test(k))return 'transaction identifiers'
    if(/^(?:(?:payment|order) )?transaction (?:history|records?)$/.test(k))return 'transaction history'
    if(/^order (?:ids?|identifiers?|references?)$/.test(k))return 'order identifiers'
    if(/^order histor(?:y|ies)$/.test(k))return 'order history'
    if(/^(?:personal account data|personal data|personal information)$/.test(k))return k==='personal account data'?'personal account data':'personal data'
    return null
  }
  function dataOverlap(a,b){
    return a===b||a==='personal data'&&b==='personal account data'||b==='personal data'&&a==='personal account data'
  }
  function budgetBound(text){
    const m=/^(?:the\s+)?(?:(overall|total|project|maximum|minimum)\s+)?budget\s+(?:(?:is|must be|shall be)\s+)?(?:(exactly|at least|at most|up to|must not exceed|shall not exceed|cannot exceed|can not exceed|may not exceed|maximum|minimum)\s+)?(?:(₹|\$|£|€|INR|USD|GBP|EUR|Rs)\s*)?(\d+(?:,\d+)*(?:\.\d{1,2})?)(k)?(?:\s+(INR|USD|GBP|EUR))?$/i.exec(text)
    if(!m||!m[3]&&!m[6]||m[3]&&m[6])return null
    const token=m[4]
    if(!/^(?:\d+|\d{1,3}(?:,\d{3})+|\d{1,2}(?:,\d{2})*,\d{3})(?:\.\d{1,2})?$/.test(token))return null
    const currency=({'₹':'INR','RS':'INR','$':'USD','£':'GBP','€':'EUR'})[(m[3]||m[6]).toUpperCase()]||(m[3]||m[6]).toUpperCase()
    const amount=Math.round(Number(token.replace(/,/g,''))*(m[5]?1000:1)*100)
    if(!Number.isSafeInteger(amount)||amount<0)return null
    const op=clean(m[2]||m[1]||'exactly')
    return {amount,currency,mode:/^(at most|up to|must not exceed|shall not exceed|cannot exceed|can not exceed|may not exceed|maximum)$/.test(op)?'maximum':/^(at least|minimum)$/.test(op)?'minimum':'exactly'}
  }
  // Only a complete, explicit total-budget clause may participate. Parse both
  // endpoints through the existing validated currency and amount grammar.
  // Conjunctions preserve the original full quotation; no amount is inferred.
  function budgetBounds(text){
    const single=budgetBound(text)
    if(single)return [single]
    const prefix=/^(?:the\s+)?(?:(?:overall|total|project)\s+)?budget\s+(?:(?:is|must be|shall be)\s+)?(.+)$/i.exec(text)
    if(!prefix)return []
    const tail=prefix[1]
    const range=/^between\s+(.+?)\s+and\s+(.+)$/i.exec(tail)
    const pair=range
      ?[budgetBound('budget at least '+range[1]),budgetBound('budget at most '+range[2])]
      :tail.split(/\s+and\s+/i).map(part=>/^(?:exactly|at least|at most|up to|must not exceed|shall not exceed|cannot exceed|can not exceed|may not exceed|maximum|minimum)\s+/i.test(part)?budgetBound('budget '+part):null)
    return pair.length>=2&&pair.every(p=>p&&p.currency===pair[0]?.currency)?pair:[]
  }
  function analyze(source,base={}){
    const {values,limited}=clauses(source)
    const issues=[],edges=[],scope=[],revisions=[],refinements=[],blocked=new Set(),questions=[],seen=new Set(),groupedIssues=new Map(),issueBlocks=new Map(),inference=[],cycleNodes=new Set()
    const valid=e=>Number.isInteger(e?.at)&&e.at>=0&&typeof e.quote==='string'&&!!e.quote&&source.slice(e.at,e.at+e.quote.length)===e.quote
    const refs=list=>[...new Map(list.filter(valid).map(e=>[e.at+'\0'+e.quote,{quote:e.quote,at:e.at}])).values()]
    const issue=(kind,tasks,title,detail,evidence,question,severity='review',block=[],group='')=>{
      const ev=refs(evidence)
      if(!ev.length)return
      const key=kind+'|'+ev.map(x=>x.at).sort((a,b)=>a-b).join(',')+'|'+[...tasks].sort().join(',')
      if(seen.has(key))return
      seen.add(key)
      if(group&&groupedIssues.has(kind+'|'+group)){
        const item=groupedIssues.get(kind+'|'+group)
        item.evidence=refs([...item.evidence,...ev])
        item.tasks=[...new Set([...item.tasks,...tasks])]
        issueBlocks.set(item.id,[...new Set([...(issueBlocks.get(item.id)||[]),...block])])
        item.blocking=issueBlocks.get(item.id).length>0
        block.forEach(t=>blocked.add(t))
        return
      }
      const id=kind+'-'+ev[0].at+'-'+issues.length
      const item={id,kind,severity,title,detail,reason:detail,evidence:ev,question,tasks:[...new Set(tasks)],blocking:block.length>0}
      issues.push(item)
      issueBlocks.set(id,[...new Set(block)])
      if(group)groupedIssues.set(kind+'|'+group,item)
      block.forEach(t=>blocked.add(t))
      // A single budget decision must keep the classifier's stable topic across
      // edits. Multiple currencies can still have independent conflicts.
      const topic=kind==='budget-conflict'&&!questions.some(q=>q.id==='Budget')?'Budget':'Scope · '+id
      if(question)questions.push({id:topic,issueId:id,q:question,w:block.length?11:9,reason:detail,downstreamImpact:Math.max(0,tasks.length-1)})
    }
    const edge=(task,requires,evidence,relation='dependency',status='stated')=>{
      if(task===requires||edges.some(e=>e.task===task&&e.requires===requires&&e.relation===relation))return
      const ev=refs(evidence)
      if(ev.length)edges.push({task,requires,relation,status,evidence:ev})
    }
    if(limited||base.limited)return {limited:true,issues,edges,scope,revisions,blockedTasks:[],blockers:[],refinements,questions,impact:[],inference,cycleNodes:[]}
    const facts=Array.isArray(base.facts)?base.facts.filter(valid):[]
    const known=new Set(facts.map(f=>f.id))
    // Work-start approval is distinct from release. Gate references do not authorize work.
    const workGates=[],approvalEvents=[];
    const approver='((?:[a-z][a-z-]{0,24}\\s+){0,3}(?:client|customer|lead|owner|manager|director|coordinator|supervisor|reviewer|approver|committee|team|administrator|admin|board|principal|editor))';
    const workGate=new RegExp('^(?:(?:the|our|your)\\s+)?'+approver+'\\s+(?:must|shall|needs? to|is required to)\\s+approve\\s+(.+?)\\s+before\\s+(?:work|implementation|development)\\s+(?:begins|starts|can begin|can start)$','i');
    const passiveGate=new RegExp('^(?:the\\s+)?(.+?)\\s+(?:must|shall)\\s+be approved by\\s+(?:(?:the|our|your)\\s+)?'+approver+'\\s+before\\s+(?:work|implementation|development)\\s+(?:begins|starts|can begin|can start)$','i');
    const approvalEvent=new RegExp('^(?:(?:the|our|your)\\s+)?'+approver+'\\s+(has already approved|has approved|already approved|has not approved|has not yet approved|has revoked approval of)\\s+(.+)$','i');
    const validActor=s=>!/\b(?:maybe|possibly|someone|anyone|not|never|no|if|unless|or|either|and|any|some|other)\b/i.test(s);
    for(const e of values){
      if(/^[ \t]*\?/.test(source.slice(e.at+e.quote.length)))continue;
      const passive=passiveGate.exec(e.quote);
      const m=workGate.exec(e.quote)||(passive?[passive[0],passive[2],passive[1]]:null),a=approvalEvent.exec(e.quote);
      if(m&&validActor(m[1])){
        const task=taskId(m[2]);
        if(task)workGates.push({task,actor:clean(m[1]),e});
      }else if(a&&validActor(a[1])){
        const task=taskId(a[3]);
        if(task)approvalEvents.push({task,actor:clean(a[1]),positive:!/\b(?:not|revoked)\b/i.test(a[2]),e});
      }
    }
    const approvalClauses=[...workGates,...approvalEvents].map(x=>x.e);
    const withinApproval=f=>approvalClauses.some(e=>f.at>=e.at&&f.at+f.quote.length<=e.at+e.quote.length);
    function requestedTarget(task){
      const direct=facts.filter(f=>f.id===task&&(f.kind==='Required'||f.held));
      if(direct.some(f=>!withinApproval(f)))return true;
      // Legacy de-duplication can preserve an incidental first mention and
      // discard the later explicit request. Recover only a strict task list.
      const e=values.find(e=>{
        if(/^[ \t]*\?/.test(source.slice(e.at+e.quote.length)))return false;
        const request=/^(?:please\s+)?(?:build|add|create|implement|enable|develop|design|deliver|we need|we require)\s+(.+)$/i.exec(e.quote);
        if(!request)return false;
        const ids=request[1].split(/\s*,\s*|\s+and\s+/i).map(x=>taskId(x));
        return ids.every(Boolean)&&ids.includes(task);
      });
      if(!e)return false;
      if(facts.some(f=>f.id===task&&(f.conflict||f.kind==='Excluded')))return true;
      if(!direct.length)return false;
      refinements.push({type:'work-approval-request',task,evidence:e,held:direct.some(f=>f.held)});
      return true;
    }
    for(const gate of workGates){
      const relevant=approvalEvents.filter(a=>a.actor===gate.actor&&a.task===gate.task);
      const stated=relevant.length>0&&relevant.every(a=>a.positive);
      refinements.push({type:'work-approval',task:gate.task,evidence:gate.e});
      for(const a of relevant)refinements.push({type:'work-approval',task:a.task,evidence:a.e});
      if(!requestedTarget(gate.task))continue;
      const prerequisite='Approval: '+gate.actor+' for '+gate.task;
      edge(gate.task,prerequisite,[gate.e,...(stated?relevant.map(a=>a.e):[])],'approval',stated?'stated':'pending');
      if(!stated)issue('approval-pending',[gate.task],'Approval required before work begins',
        'Work on '+gate.task+' explicitly requires approval from '+gate.actor+' before starting. The supplied request does not establish unambiguous approval.',
        [gate.e,...relevant.map(a=>a.e)],'Has '+gate.actor+' approved '+gate.task+', and where is that approval recorded?','blocker',[gate.task]);
    }
    const launchDates=[],gates=[],deliveries=[],pending=[]
    const initialPages=[],revisedPages=[],budgetRules=[]
    for(const e of values){
      const s=e.quote
      let m
      const question=/^[ \t]*\?/.test(source.slice(e.at+e.quote.length))
      const budgets=question?[]:budgetBounds(s)
      for(const budget of budgets)budgetRules.push({type:'budget',...budget,evidence:e,extended:budgets.length>1||!facts.some(f=>f.id==='Budget'&&f.at===e.at&&f.quote===e.quote&&(f.kind==='Constraint'||f.conflict))})
      // Explicit approval gates name the approver, not the supplier or an
      // already approved asset. Keep development separate from release.
      if((m=new RegExp('^(?:the\\s+)?(?:launch|go[ -]live)\\s+(?:must|shall)\\s+wait\\s+until\\s+'+ownerWords+'\\s+approves\\s+(?:(?:the|required|final)\\s+){0,3}'+assetWords+'$','i').exec(s))&&!question&&!/\b(?:maybe|possibly|someone|anyone|not|never|no|if|unless|or)\b/i.test(m[1])){
        const asset=assetName(m[2]),associated=['Website','App'].filter(t=>(base.tasks||[]).includes(t))
        const tasks=['Launch',...(associated.length===1?associated:[])]
        edge('Launch','Approved '+asset,[e],'approval','pending')
        issue('approval-pending',tasks,'Launch requires approved '+asset,
          'The stated approval gate prevents launch, not unrelated development. Approval has not been established.',
          [e],'How will approval of '+asset+' by '+m[1]+' be verified before launch?','blocker',['Launch'])
        refinements.push({type:'launch-gate',evidence:e,plain:false})
      }

      // A release prohibition until approval is not a prohibition on building.
      if((m=/^(?:please\s+)?(?:do not|don't|never)\s+launch\s+(?:the\s+)?(website|site|app|mobile app)\s+until\s+(?:(?:the|required)\s+)?((?:(?:page|website|site|app)\s+)?(?:copy|content|text|images?|photos?|designs?))\s+(?:is|are|has been|have been)\s+approved$/i.exec(s))||(m=/^(?:the\s+)?(website|site|app|mobile app)\s+(?:must|shall|can)\s+(?:go[ -]live|launch|be released)\s+only after\s+(?:the\s+)?approval of\s+(?:(?:the|required|final)\s+){0,3}((?:(?:page|website|site|app)\s+)?(?:copy|content|text|images?|photos?|designs?))$/i.exec(s))){
        const target=/app/i.test(m[1])?'App':'Website'
        if(known.has(target)){
          const asset=assetName(m[2]),input='Approved '+asset
          edge('Launch',input,[e],'approval','pending')
          issue('approval-pending',['Launch',target],target+' launch requires approved '+asset,
            'The stated approval gate prevents the '+target.toLowerCase()+' launch, not unrelated development. Approval has not been established.',
            [e],'Who confirms approved '+asset+' before the '+target.toLowerCase()+' launches?','blocker',['Launch'],target+asset)
          refinements.push({type:'scoped-launch-gate',target,evidence:e})
        }
      }

      if((m=/^(?:(?:the\s+)?(?:launch(?:\s+date)?|go[ -]live(?:\s+date)?)\s+(?:on|by|is(?:\s+set\s+for)?|will be|must be|shall be)|(?:move|reschedule|change)\s+(?:the\s+)?launch(?:\s+date)?\s+to)\s+(.+)$/i.exec(s)))
        launchDates.push({e,date:completeDate(m[1])})
      if((m=new RegExp('^(?:the\\\s+)?(?:launch|go[ -]live)\\\s+(?:requires?|depends on|can only proceed after|only after|cannot proceed until)\\\s+(?:the\\\s+)?approved\\\s+'+assetWords+'(?:\\\s+from\\\s+'+ownerWords+')?$','i').exec(s)))
        gates.push({e,asset:assetName(m[1]),owner:ownerName(m[2])})
      if((m=new RegExp('^'+ownerWords+'\\\s+(?:(?:will|shall|must)\\\s+(?:deliver|supply|provide|share|send)|(?:still\\\s+)?(?:delivers|supplies|provides|shares|sends))\\\s+(?:the\\\s+)?(?:required\\\s+)?approved\\\s+'+assetWords+'\\\s+(?:(?:on|by)\\\s+)?(.+)$','i').exec(s)))
        deliveries.push({e,asset:assetName(m[2]),owner:ownerName(m[1]),date:completeDate(m[3])})
      if((m=new RegExp('^(?:the\\\s+)?approved\\\s+'+assetWords+'\\\s+(?:will arrive|will be delivered|arrive|are due|is due)\\\s+(?:(?:on|by)\\\s+)?(.+)$','i').exec(s)))
        deliveries.push({e,asset:assetName(m[1]),owner:null,date:completeDate(m[2])})
      // Plain required inputs are not proof of approval. Match these only
      // to a plain gate for the same asset and, if specified, supplier.
      if((m=/^(?:the )?(?:launch|go[ -]live) (?:requires?|depends on|cannot proceed until) (?:the )?(?:required )?((?:(?:page|site|website) )?(?:copy|text|content))(?: from ([a-z][a-z '’-]{0,50}))?$/i.exec(s)))
        gates.push({e,asset:assetName(m[1]),owner:ownerName(m[2]),plain:true})
      if((m=new RegExp('^'+ownerWords+'\\s+(?:will|shall|must)\\s+(?:deliver|supply|provide|share|send)\\s+(?:the\\s+)?(?:required\\s+)?'+assetWords+'\\s+(?:(?:on|by)\\s+)?(.+)$','i').exec(s)))
        deliveries.push({e,asset:assetName(m[2]),owner:ownerName(m[1]),date:completeDate(m[3]),plain:true})
      if((m=new RegExp('^(?:the\\s+)?(?:required\\s+)?'+assetWords+'\\s+(?:will arrive|arrives?|will be delivered|are due|is due)\\s+(?:(?:on|by)\\s+)?(.+)$','i').exec(s)))
        deliveries.push({e,asset:assetName(m[1]),owner:null,date:completeDate(m[2]),plain:true})
      if((m=new RegExp('^(?:please\\\s+)?(only\\\s+)?'+roleWords+'\\\s+'+modalWords+'\\\s+(approve\\\s+refunds?|export\\\s+(?:CSV|PDF|Excel|XLSX|JSON)|(?:view|read|access)\\s+(?:patient records|medical records|appointment details|personal data))$','i').exec(s))){
        const deny=/^(?:must not|cannot|can not|may not)$/i.test(m[3]),actor=scopeRole(m[2]),action=/^export/i.test(m[4])?'export':/^approve/i.test(m[4])?'approve':'read'
        const object=action==='export'?clean(m[4]).split(' ')[1].replace(/^xlsx$/,'excel'):action==='approve'?'refunds':clean(m[4]).replace(/^(?:view|read|access) /,'')
        if(actor&&!(m[1]&&deny))scope.push({type:'permission',actor,action,object,mode:deny?'deny':m[1]?'only':'allow',evidence:e})
      }
      // A narrow coordinated clause shares an explicit actor. Preserve the
      // complete quotation and leave the separate view wording for review.
      if((m=new RegExp('^'+roleWords+'\\s+(?:may|can)\\s+(?:view|read|access)\\s+(?:data|reports?|records?|(?:the )?dashboard)\\s+but\\s+(?:must not|cannot|can not|may not)\\s+export\\s+(CSV|PDF|Excel|XLSX|JSON)$','i').exec(s))){
        const actor=scopeRole(m[1])
        if(actor)scope.push({type:'permission',actor,action:'export',object:clean(m[2]).replace(/^xlsx$/,'excel'),mode:'deny',evidence:e,compound:true})
      }
      if((m=/^(?:please\s+)?(?:(do not|don't|don’t|never|must not)\s+)?(?:store|retain|save|keep|persist)\s+(.+)$/i.exec(s))){
        const object=storageObject(m[2])
        if(object&&!(object==='order history'&&question))scope.push({type:'storage',object,mode:m[1]?'deny':'allow',evidence:e})
      }
      if((m=/^(?:please\s+)?(retain|keep|delete|remove)\s+(.+?)\s+(?:for|after)\s+(\d{1,5})\s+days?$/i.exec(s))){
        const object=storageObject(m[2])
        if(object&&!(object==='order history'&&question))scope.push({type:'retention',object,mode:/^(?:delete|remove)$/i.test(m[1])?'delete':'retain',days:Number(m[3]),evidence:e})
      }
      if((m=new RegExp('^'+roleWords+'\\\s+'+modalWords+'\\\s+cancel(?:\\\s+(?:(their|the|an?|customer|member)\\\s+)?(?:appointments?|bookings?|reservations?))?(?:\\\s+(at any time|until\\\s+the\\\s+start time|until\\\s+start time|until\\\s+(\\\d{1,5})\\\s+hours?\\\s+before\\\s+(?:the\\\s+)?(?:appointment|booking|reservation)))?$','i').exec(s))){
        const actor=scopeRole(m[1]),deny=/^(?:must not|cannot|can not|may not)$/i.test(m[2])
        if(actor&&(deny&&!m[4]||!deny&&m[4]))scope.push({type:'cancellation',actor,action:'cancel',object:'booking',subject:['their','customer','member'].includes(clean(m[3]||''))?clean(m[3]):'all',policy:deny?'deny':m[5]!==undefined?'until-before':/start time/i.test(m[4])?'until-start':'any-time',...(m[5]!==undefined?{hoursBefore:Number(m[5])}:{}),evidence:e})
      }
      const positivePage = new RegExp('^(?:(?:please\\s+)?(?:build|create|design|deliver|we need|we require)\\s+(?:a\\s+)?(?:website with\\s+)?'+pageNumber+'[ -]pages?(?:\\s+(?:for (?:the |a )?website|(?:[a-z-]+\\s+){0,3}website))?|'+pageNumber+'\\s+pages?)$','i').exec(s)
      if(positivePage&&(positivePage[1]||positivePage[2]&&known.has('Website'))){
        const token=positivePage[1]||positivePage[2],value=numWords.includes(clean(token))?numWords.indexOf(clean(token)):Number(token)
        if(value>0)initialPages.push({e,value})
      }
      if((m=new RegExp('^(?:(?:actually|instead|revised scope:|correction:|revision:|update:)\\s+)?(?:change|revise|reduce|increase)(?:\\s+(?:the\\s+)?(?:scope|page count|number of pages))?\\s+to\\s+'+pageNumber+'[ -]pages?$','i').exec(s))||(m=new RegExp('^(?:(?:actually|instead|correction:|revision:|update:)\\s+)?replace\\s+that\\s+with\\s+'+pageNumber+'[ -]pages?$','i').exec(s))){
        const value=numWords.includes(clean(m[1]))?numWords.indexOf(clean(m[1])):Number(m[1])
        const deictic=/\breplace\s+that\b/i.test(s)
        if(value>0&&(!deictic||initialPages.length===1&&values[values.indexOf(e)-1]===initialPages[0].e))revisedPages.push({e,value})
      }
      if((m=/^(?:the\s+)?(.+?)\s+(?:requires?|depends on|needs)\s+(?:the\s+)?(.+)$/i.exec(s))){
        const task=taskId(m[1]),requires=taskId(m[2])
        if(task&&requires&&known.has(task)&&known.has(requires)&&!(base.graph?.edges||[]).some(g=>g.task===task&&g.requires===requires))edge(task,requires,[e])
      }
      if((m=/^(?:please\s+)?(?:add|build|enable|implement|create)\s+(?:an?\s+|the\s+)?(.+?)\s+(?:(?:only\s+)?after|not\s+until|pending|subject\s+to|conditional\s+on)\s+([a-z][a-z -]{0,50}\s+approval)(?:\s+is\s+granted)?$/i.exec(s))){
        const task=taskId(m[1])
        if(task&&known.has(task))pending.push({task,approval:clean(m[2]),e})
      }
    }
    for(const gate of gates){
      const owners=deliveries.filter(x=>!!gate.plain===!!x.plain&&x.asset===gate.asset&&(!gate.owner||x.owner===gate.owner))
      const sameDelivery=owners.length>0&&owners.every(x=>x.owner===owners[0].owner&&x.date!==null&&x.date===owners[0].date)
      const sameLaunch=launchDates.length>0&&launchDates.every(x=>x.date!==null&&x.date===launchDates[0].date)
      const dated=owners.length===1||sameDelivery?owners[0]:null
      const release=launchDates.length===1||sameLaunch?launchDates[0]:null
      const associated=['Website','App'].filter(t=>(base.tasks||[]).includes(t))
      const tasks=['Launch',...(associated.length===1?associated:[])]
      const assetLabel=gate.asset==='copy'||gate.asset==='text'?'content':gate.asset
      const input=gate.plain?assetLabel:'approved '+assetLabel
      const name=gate.plain?'Required '+assetLabel:'Approved '+assetLabel
      edge('Launch',name,[gate.e,...(dated?[dated.e]:[])],gate.plain?'delivery':'approval','pending')
      if(release?.date!==null&&release?.date!==undefined&&dated?.date!==null&&dated?.date!==undefined&&release.date<dated.date){
        issue('schedule-conflict',tasks,'Launch precedes required '+input,
          'The stated launch date occurs before the dated delivery of required '+input+'. Release is blocked, not necessarily development.',
          [gate.e,release.e,dated.e],'Should the launch move later or must '+input+' arrive sooner? Confirm both dates and the '+(gate.plain?'supplier.':'approver.'),'blocker',['Launch'])
      }else if(!release||release.date===null||!dated||dated.date===null){
        issue('schedule-uncertain',tasks,'Launch prerequisite schedule unresolved',
          'The launch explicitly depends on '+input+', but its exact comparable delivery/launch dates are not both established for the specified owner.',
          [gate.e,...launchDates.map(x=>x.e),...owners.map(x=>x.e)],'What are the exact launch date and '+input+' delivery date, and who will supply the asset?','blocker',['Launch'])
      }else{
        issue(gate.plain?'delivery-pending':'approval-pending',tasks,name+' is still required',
          gate.plain?'The dates are compatible. Confirm actual delivery before releasing.':'The date order is not conflicting, but promised delivery does not prove content approval or receipt. Confirm the release gate before going live.',
          [gate.e,release.e,dated.e],release.date===dated.date?'What time will '+input+' be available on launch day, and who confirms receipt before launch?':'Who verifies that the '+input+' has been received before launch?','blocker',['Launch'])
      }
      refinements.push({type:'launch-gate',evidence:gate.e,plain:gate.plain})
      if(dated)for(const d of owners)refinements.push({type:'content-delivery',evidence:d.e,named:!!d.owner})
      if(release&&release.date!==null)for(const l of launchDates)refinements.push({type:'launch-date',evidence:l.e})
    }
    // Reconcile legacy contradictory budgets into a project-level blocker,
    // even when each original clause was already recognized by the classifier.
    if(budgetRules.some(b=>b.extended||facts.some(f=>f.id==='Budget'&&f.conflict&&f.at===b.evidence.at&&f.quote===b.evidence.quote)))scope.push(...budgetRules)
    const extendedExport=new Set(scope.filter(p=>p.action==='export'&&!['manager','viewer','admin'].includes(p.actor)).map(p=>p.object))
    const extendedRead=new Set(scope.filter(p=>p.action==='read'&&!['doctor','receptionist','admin','patient','staff','guest','customer'].includes(p.actor)).map(p=>p.object))
    for(let i=scope.length-1;i>=0;i--)if(scope[i].action==='export'&&!extendedExport.has(scope[i].object)||scope[i].action==='read'&&!extendedRead.has(scope[i].object))scope.splice(i,1)
    const uniquePolicies=new Map()
    for(const policy of scope){
      const key=JSON.stringify([policy.type,policy.actor,policy.action,policy.object,policy.mode,policy.days,policy.policy,policy.hoursBefore,policy.subject,policy.amount,policy.currency])
      if(!uniquePolicies.has(key))uniquePolicies.set(key,{...policy,occurrences:[policy.evidence]})
      else uniquePolicies.get(key).occurrences.push(policy.evidence)
    }
    scope.splice(0,scope.length,...uniquePolicies.values())
    const conflicted=new Set()
    const budgetScopes=scope.filter(p=>p.type==='budget')
    const currencies=new Set(budgetScopes.map(p=>p.currency))
    if(currencies.size>1)issue('budget-currency-uncertain',['Budget'],'Budget currency needs confirmation','The total budget rules name different currencies; no conversion basis is specified.',budgetScopes.map(p=>p.evidence),'Which currency is authoritative, or do these belong to separate budgets?','review')
    for(const currency of currencies){
      const group=budgetScopes.filter(p=>p.currency===currency)
      let lower=0,upper=Infinity
      for(const b of group){if(b.mode!=='maximum')lower=Math.max(lower,b.amount);if(b.mode!=='minimum')upper=Math.min(upper,b.amount)}
      if(lower>upper){
        const involved=group.filter(b=>b.mode!=='maximum'&&b.amount>upper||b.mode!=='minimum'&&b.amount<lower)
        involved.forEach(b=>conflicted.add(b))
        issue('budget-conflict',['Budget'],'Total budget limits disagree','Explicit minimum, maximum or exact total budget amounts in '+currency+' have no common feasible value.',involved.map(b=>b.evidence),'Which total budget or compatible limits should apply?','blocker',['Budget'],currency)
      }
    }
    for(let i=0;i<scope.length;i++)for(let j=i+1;j<scope.length;j++){
      const a=scope[i],b=scope[j]
      if(a.type!==b.type)continue
      if(a.type==='permission'&&a.action===b.action&&a.object===b.object){
        const task=a.action==='export'?'Export':a.action==='read'?'Access rules':'Refund approval',label=a.action==='export'?a.object.toUpperCase()+' export':a.action==='read'?'access to '+a.object:'refund approval'
        if(a.actor===b.actor&&(a.mode==='deny')!==(b.mode==='deny')){
          conflicted.add(a);conflicted.add(b)
          issue('permission-conflict',[task],'Conflicting '+label+' permission',
            'The same explicitly named role is both allowed and denied '+label+'.',
            [a.evidence,b.evidence],'Which '+label+' rule applies to '+a.actor+'?','blocker',[task],label+a.actor)
        }else if(a.actor!==b.actor&&(a.mode==='only'&&b.mode!=='deny'||b.mode==='only'&&a.mode!=='deny')){
          conflicted.add(a);conflicted.add(b)
          issue('permission-overlap',[task],'Exclusive '+label+' role needs clarification',
            'One clause restricts '+label+' to a role while another grants a different role access. Role membership or exceptions are not established.',
            [a.evidence,b.evidence],'For '+label+', are the additional roles included in the exclusive role, explicit exceptions, or prohibited?','blocker',[task],label+(a.mode==='only'?a.actor:b.actor))
        }
      }else if(a.type==='storage'&&a.object===b.object&&a.mode!==b.mode){
        conflicted.add(a);conflicted.add(b)
        issue('storage-conflict',['Data storage'],'Conflicting storage rules',
          'The same named data type is both requested and prohibited for storage.',
          [a.evidence,b.evidence],'May '+a.object+' be stored, and if so under what constraints?','blocker',['Data storage'],a.object)
      }else if(a.type==='cancellation'&&a.actor===b.actor&&(a.subject===b.subject||a.subject==='all'||b.subject==='all')&&(a.policy!==b.policy||a.hoursBefore!==b.hoursBefore)){
        conflicted.add(a);conflicted.add(b)
        issue('cancellation-conflict',['Cancellation'],'Conflicting cancellation window',
          'The same explicitly named actor has different cancellation windows.',
          [a.evidence,b.evidence],'Which cancellation window applies to '+a.actor+'?','blocker',['Cancellation'],a.actor)
      }else if(a.type==='retention'&&a.mode!==b.mode&&dataOverlap(a.object,b.object)){
        const retain=a.mode==='retain'?a:b,del=a.mode==='delete'?a:b
        if(retain.days>del.days){
          conflicted.add(a);conflicted.add(b)
          issue('retention-conflict',['Data storage'],'Retention and deletion deadlines overlap',
            'A retention term exceeds a deletion deadline for the same or overlapping named data type. Confirm whether the deletion rule covers the retained records.',
            [retain.evidence,del.evidence],'Which retention and deletion deadlines govern this data, and are there defined exceptions?','blocker',['Data storage'],[retain.object,del.object].sort().join('|'))
        }
      }
    }
    for(const p of scope){p.status=conflicted.has(p)?'unresolved':'stated';for(const evidence of p.occurrences)refinements.push({type:p.type,evidence,policy:p})}
    if(initialPages.length===1&&revisedPages.length===1&&initialPages[0].e.at<revisedPages[0].e.at&&initialPages[0].value!==revisedPages[0].value){
      const a=initialPages[0],b=revisedPages[0]
      revisions.push({id:'pages-'+b.e.at,field:'Pages',from:a.value,to:b.value,status:'proposed',evidence:refs([a.e,b.e])})
      refinements.push({type:'pages-original',evidence:a.e},{type:'pages-proposal',evidence:b.e})
      issue('scope-revision',['Pages'],'Proposed page-count change',
        'The later clause explicitly proposes changing '+a.value+' pages to '+b.value+' pages. The original count is not overwritten automatically.',
        [a.e,b.e],'Approve the revised scope of '+b.value+' pages or retain '+a.value+' pages?','review')
    }
    for(const p of pending){
      edge(p.task,'Approval: '+p.approval,[p.e],'approval','pending')
      issue('approval-pending',[p.task],'Approval prerequisite pending',
        'This task explicitly requires '+p.approval+'; the request does not establish that approval has occurred.',
        [p.e],'Who supplies '+p.approval+', when is it due, and how will it be recorded?','blocker',[p.task])
      refinements.push({type:'pending-approval',evidence:p.e})
    }
    // New explicit task edges, plus valid baseline edges, in a bounded graph.
    const outgoing=new Map(), incoming=new Map()
    function include(e){
      if(!taskAliasesHas(e.task)||!taskAliasesHas(e.requires))return
      if(!outgoing.has(e.task))outgoing.set(e.task,[])
      if(!outgoing.get(e.task).some(x=>x.requires===e.requires))outgoing.get(e.task).push(e)
      if(!incoming.has(e.requires))incoming.set(e.requires,[])
      if(!incoming.get(e.requires).some(x=>x.task===e.task))incoming.get(e.requires).push(e)
    }
    function taskAliasesHas(v){return typeof v==='string'&&[...taskAliases.values()].includes(v)}
    const taskEdges=edges.filter(e=>e.relation==='dependency')
    taskEdges.forEach(include)
    const insideTaskEdge=f=>taskEdges.some(e=>e.evidence.some(q=>f.at>=q.at&&f.at+f.quote.length<=q.at+q.quote.length))
    const standaloneFacts=facts.filter(f=>!insideTaskEdge(f))
    for(const e of taskEdges){
      const available=standaloneFacts.some(f=>f.id==='Existing work'&&[...taskAliases].some(([alias,id])=>id===e.requires&&new RegExp('\\b'+escapeRegExp(alias)+'\\b','i').test(f.quote)))
      const missing=[e.task,e.requires].filter(id=>!(id===e.requires&&available)&&!standaloneFacts.some(f=>f.id===id&&['Required','Excluded','Unclear'].includes(f.kind)))
      if(missing.length){
        issue('dependency-scope-unconfirmed',[e.task,e.requires],'Dependency scope needs confirmation',
          'The explicit relationship establishes a prerequisite, not permission to build work that is only mentioned inside that relationship.',
          e.evidence,'Confirm whether '+missing.join(' and ').toLowerCase()+' belong in this release.','blocker',[e.task])
      }
    }
    const edgeCount=taskEdges.length
    if(edgeCount>0){
      for(const g of base.graph?.edges||[]){
        // Recover an existing stated dependency clause only if it can be grounded.
        const evidence=values.filter(e=>g.task&&g.requires&&new RegExp('^'+escapeRegExp(g.task)+'\\s+(?:depends on|requires completion of|can only start after)\\s+'+escapeRegExp(g.requires)+'$','i').test(e.quote))
        include({task:g.task,requires:g.requires,evidence:refs(evidence)})
      }
      // Explicit excluded tasks are starting blockers; do not invent tasks from dependency text alone.
      const roots=new Map(),reachable=new Set()
      for(const id of incoming.keys()){
        const evidence=facts.filter(f=>f.id===id&&(f.kind==='Excluded'||f.kind==='Unclear')&&!values.some(e=>e.at<=f.at&&f.at<e.at+e.quote.length&&edges.some(x=>x.evidence.some(k=>k.at===e.at))))
        if(evidence.length){roots.set(id,refs(evidence));reachable.add(id)}
      }
      for(const t of blocked)if(incoming.has(t)){roots.set(t,issues.filter(i=>i.tasks.includes(t)).flatMap(i=>i.evidence));reachable.add(t)}
      // Detect cycles by testing reachability for each edge; graph vocabulary is finite.
      for(const [task] of outgoing){
        const seenTasks=new Set([task]),queue=[{id:task,path:[],evidence:[]}]
        for(let k=0;k<queue.length;k++){
          const cur=queue[k]
          for(const e of outgoing.get(cur.id)||[]){
            const ev=[...cur.evidence,...(e.evidence||[])]
            if(e.requires===task){
              const cycle=[task,...cur.path],unique=[...new Set(cycle)]
              unique.forEach(t=>{roots.set(t,refs(ev));reachable.add(t);cycleNodes.add(t)})
              issue('dependency-cycle',unique,'Circular task prerequisites','The explicit dependency path returns to its starting task, so an execution order cannot be established.',ev,'Which prerequisite should change to break the cycle?','blocker',unique)
            }else if(!seenTasks.has(e.requires)){
              seenTasks.add(e.requires);queue.push({id:e.requires,path:[...cur.path,e.requires],evidence:ev})
            }
          }
        }
      }
      const queue=[...roots].map(([id,evidence])=>({id,path:[id],evidence}))
      for(let k=0;k<queue.length;k++){
        const cur=queue[k]
        for(const e of incoming.get(cur.id)||[]){
          if(reachable.has(e.task))continue
          reachable.add(e.task)
          const path=[e.task,...cur.path],evidence=refs([...e.evidence,...cur.evidence])
          inference.push({rule:'blocked prerequisite',task:e.task,path,evidence})
          issue('blocked-prerequisite',[e.task],'Task has a blocked prerequisite',
            'Explicit dependency path: '+path.join(' → ')+'. Resolve the prerequisite before committing this task.',evidence,
            'Can '+e.task.toLowerCase()+' proceed before '+cur.id.toLowerCase()+' is resolved?','blocker',[e.task])
          queue.push({id:e.task,path,evidence})
        }
      }
      // The direct graph relationship remains even if no current blocker.
      for(const e of taskEdges)refinements.push({type:'task-dependency',evidence:e.evidence[0],task:e.task,requires:e.requires})
      const prerequisiteIds=new Set(taskEdges.map(e=>e.requires))
      for(const evidence of values){
        const m=/^(?:please\s+)?(?:no|without|do not add|do not include|don't add|don’t add)\s+(.+)$/i.exec(evidence.quote)
        const id=m&&taskId(m[1])
        if(id&&prerequisiteIds.has(id)&&standaloneFacts.filter(f=>f.id===id).every(f=>f.at>=evidence.at&&f.at+f.quote.length<=evidence.at+evidence.quote.length))refinements.push({type:'task-exclusion',evidence,task:id})
      }
    }
    const blockers=issues.filter(i=>i.blocking).map(i=>({tasks:issueBlocks.get(i.id)||[],reason:i.detail,evidence:i.evidence}))
    // Change impact includes explicit approval and task edges. Traverse breadth-first,
    // taking at most one path to each downstream node; quote each hop in order.
    const reverse=new Map()
    for(const e of edges){
      if(!reverse.has(e.requires))reverse.set(e.requires,[])
      reverse.get(e.requires).push(e)
    }
    for(const [required,list] of incoming){
      for(const e of list){
        if(!refs(e.evidence||[]).length)continue
        if(!reverse.has(required))reverse.set(required,[])
        if(!reverse.get(required).some(x=>x.task===e.task))reverse.get(required).push(e)
      }
    }
    const impact=[]
    for(const prerequisite of [...reverse.keys()].sort()){
      const seenNodes=new Set([prerequisite]),queue=[{id:prerequisite,path:[prerequisite],evidence:[]}],affected=[]
      for(let k=0;k<queue.length;k++)for(const e of reverse.get(queue[k].id)||[]){
        if(seenNodes.has(e.task))continue
        seenNodes.add(e.task)
        const path=[...queue[k].path,e.task],evidence=refs([...queue[k].evidence,...e.evidence])
        queue.push({id:e.task,path,evidence});affected.push({task:e.task,path,evidence})
      }
      if(affected.length)impact.push({prerequisite,affected})
    }
    return {limited:false,issues,edges,scope,revisions,blockedTasks:[...blocked].sort(),blockers,refinements,questions,impact,inference,cycleNodes:[...cycleNodes].sort()}
  }
  function escapeRegExp(value){return value.replace(/[.*+?^\${}()|[\]\\]/g,'\\$&')}
  function reconcile(source,baseline={},options={}){
    const a=analyze(source,baseline||{})
    const result={...(baseline||{}),scopeIntelligence:a}
    if(a.limited||!a.refinements.length&&!a.blockedTasks.length)return result
    let facts=(baseline.facts||[]).map(f=>({...f}))
    let questions=(baseline.questions||[]).map(q=>({...q}))
    const removeQuestions=new Set()
    const heldKeys=options.held instanceof Set?options.held:new Set(Array.isArray(options.held)?options.held:[])
    const restoredBuilds=new Set(),clearedLegacyConflicts=new Set()
    const isIn=(f,e)=>f.at>=e.at&&f.at+f.quote.length<=e.at+e.quote.length
    const removeEvidence=(e,ids)=>{facts=facts.filter(f=>!isIn(f,e)||!ids.includes(f.id));removeQuestions.add('Review wording · '+e.at)}
    const add=(id,kind,e,extra={})=>{
      if(!facts.some(f=>f.id===id&&f.quote.toLowerCase()===e.quote.toLowerCase()&&f.kind===kind&&f.field===extra.field))facts.push({id,kind,quote:e.quote,at:e.at,...extra})
    }
    const handledBudgetEvidence=new Set()
    for(const r of a.refinements){
      const e=r.evidence
      if(r.type==='storage'){
        const p=r.policy
        const held=p.mode==='allow'&&(heldKeys.has('Data storage · '+p.object)||heldKeys.has('Data storage')||facts.some(f=>isIn(f,e)&&f.held===true))
        removeEvidence(e,['Store','Review wording','Data storage'])
        add('Data storage',held||p.status==='unresolved'?'Unclear':p.mode==='deny'?'Excluded':'Required',e,{field:p.object,...(p.status==='unresolved'?{conflict:true}:{}),...(held?{held:true}:{})})
        if(held)questions.push({id:'Data storage · '+p.object,q:'Should storage of '+p.object+' be part of this release?',w:9,reason:'You marked this item for confirmation.',downstreamImpact:0})
      }else if(r.type==='permission'){
        const p=r.policy,id=p.action==='export'?'Export':p.action==='read'?'Access rules':'Refund approval'
        const positiveExport=p.action==='export'&&p.mode!=='deny'
        const held=positiveExport&&(heldKeys.has(id)||facts.some(f=>f.id===id&&isIn(f,e)&&f.held===true))
        if(p.compound)facts=facts.filter(f=>!isIn(f,e)||f.id!==id)
        else removeEvidence(e,['Review wording',id])
        add(id,held||p.status==='unresolved'?'Unclear':positiveExport?'Required':'Constraint',e,{permission:{actor:p.actor,action:p.action,object:p.object,mode:p.mode},...(p.status==='unresolved'?{conflict:true}:{}),...(held?{held:true}:{})})
        if(held&&!questions.some(q=>q.id===id&&q.reason==='You marked this item for confirmation.'))questions.push({id,q:'Should this export permission be part of this release?',w:9,reason:'You marked this item for confirmation.',downstreamImpact:0})
      }else if(r.type==='cancellation'){
        const p=r.policy;removeEvidence(e,['Timing','Review wording','Booking','Cancellation'])
        add('Cancellation',p.status==='unresolved'?'Unclear':'Constraint',e,{policy:{actor:p.actor,rule:p.policy,...(p.hoursBefore!==undefined?{hoursBefore:p.hoursBefore}:{})},...(p.status==='unresolved'?{conflict:true}:{})})
      }else if(r.type==='budget'){
        const key=e.at+'\0'+e.quote
        if(handledBudgetEvidence.has(key))continue
        handledBudgetEvidence.add(key)
        const policies=a.refinements.filter(r=>r.type==='budget'&&r.evidence.at===e.at&&r.evidence.quote===e.quote).map(r=>r.policy)
        const p=policies[0],unresolved=policies.some(p=>p.status==='unresolved')
        removeEvidence(e,['Review wording','Budget'])
        add('Budget',unresolved?'Unclear':'Constraint',e,{currency:p.currency,...(policies.length===1?{amount:p.amount/100,mode:p.mode}:{bounds:policies.map(p=>({amount:p.amount/100,mode:p.mode}))}),...(unresolved?{conflict:true}:{})})
        if(a.issues.some(i=>i.kind.startsWith('budget-')))removeQuestions.add('Budget')
      }else if(r.type==='retention'){
        const p=r.policy;removeEvidence(e,['Review wording','Retention','Timing','Data storage'])
        add('Retention',p.status==='unresolved'?'Unclear':'Constraint',e,{field:p.object,days:p.days,mode:p.mode,...(p.status==='unresolved'?{conflict:true}:{})})
      }else if(r.type==='scoped-launch-gate'){
        removeEvidence(e,['Review wording',r.target])
        add('Approval dependency','Constraint',e)
        add('Launch','Unclear',e,{dependency:true,scope:r.target})
      }else if(r.type==='launch-gate'){
        removeEvidence(e,['Review wording']);add(r.plain?'Task dependency':'Approval dependency','Constraint',e);add('Launch','Unclear',e,{dependency:true})
      }else if(r.type==='launch-date'){
        removeEvidence(e,['Review wording','Timing','Launch date']);add('Launch date','Constraint',e)
      }else if(r.type==='content-delivery'){
        removeEvidence(e,['Review wording','Timing']);add('Content delivery','Constraint',e);if(r.named)add('Responsibility','Owner',e)
      }else if(r.type==='pages-original'||r.type==='pages-proposal'){
        facts=facts.map(f=>{
          if(f.id!=='Pages'||!isIn(f,e))return f
          const {conflict,...rest}=f
          return {...rest,kind:r.type==='pages-original'?'Constraint':'Unclear',...(r.type==='pages-proposal'?{revision:'proposed'}:{})}
        })
        removeQuestions.add('Pages')
      }else if(r.type==='task-dependency'){
        removeEvidence(e,['Review wording',r.task,r.requires]);add('Task dependency','Constraint',e)
      }else if(r.type==='task-exclusion'){
        removeEvidence(e,[r.task]);add(r.task,'Excluded',e)
        if(!facts.some(f=>f.id===r.task&&f.kind==='Unclear'))removeQuestions.add(r.task)
      }else if(r.type==='work-approval-request'){
        add(r.task,r.held?'Unclear':'Required',e,r.held?{held:true}:{});
      }else if(r.type==='work-approval'){
        removeEvidence(e,['Review wording','Approval','Approval dependency',r.task]);add('Approval dependency','Constraint',e);
      }else if(r.type==='pending-approval'){
        removeEvidence(e,['Review wording']);add('Approval dependency','Constraint',e)
      }
    }
    // Explicit reconciled bounds no longer need generic clarification. If
    // other budget wording remains unclear, preserve its question.
    const budgetRefinements=a.refinements.filter(r=>r.type==='budget'&&r.policy.status!=='unresolved')
    if(budgetRefinements.length){
      // A baseline conflict may have compared only the first amount in a compound
      // clause. Clear it only when every cited clause has safe, compatible bounds.
      const verified=e=>budgetRefinements.some(r=>r.evidence.at===e.at&&r.evidence.quote===e.quote)&&!facts.some(f=>f.id==='Budget'&&f.at===e.at&&f.quote===e.quote&&f.kind==='Unclear')
      const oldConflicts=result.conflicts||[]
      result.conflicts=oldConflicts.filter(c=>c.type!=='Budget'||!c.evidence?.length||!c.evidence.every(verified))
      if(result.conflicts.length<oldConflicts.length&&!facts.some(f=>f.id==='Budget'&&f.kind==='Unclear'))questions=questions.filter(q=>q.id!=='Budget'||q.q!=='The stated budget amounts differ. Which total budget applies?')
      const unresolved=facts.find(f=>f.id==='Budget'&&f.kind==='Unclear')
      questions=questions.flatMap(q=>{
        if(q.id!=='Budget'||!budgetRefinements.some(r=>q.q==='Could you clarify “'+r.evidence.quote+'”?'))return [q]
        return unresolved?[{...q,q:'Could you clarify “'+unresolved.quote.slice(0,100)+'”'+(unresolved.quote.length>100?' (excerpt)':'')+'?'}]:[]
      })
    }
    // Remove obsolete false-positive Store conflict only after every such matched clause was scoped.
    const storageRefinements=a.refinements.filter(r=>r.type==='storage')
    if(storageRefinements.length&&!facts.some(f=>f.id==='Store'&&f.kind==='Unclear')){
      removeQuestions.add('Store')
      // A store-verb conflict is obsolete ONLY if each original evidence
      // span is fully classified as an object-scoped storage policy.
      // Real same-object conflicts remain in scopeIntelligence.issues.
      const oldConflicts=baseline.conflicts||[]
      result.conflicts=oldConflicts.filter(c=>c.type!=='Store'||!c.evidence?.length||
        !c.evidence.every(e=>storageRefinements.some(r=>isIn(e,r.evidence))))
      if(result.conflicts.length<oldConflicts.length&&!result.conflicts.some(c=>c.type==='Store'))clearedLegacyConflicts.add('Store')
    }
    const exportRefinements=a.refinements.filter(r=>r.type==='permission'&&r.policy.action==='export')
    if(exportRefinements.length&&!facts.some(f=>f.id==='Export'&&f.kind==='Unclear')){
      const oldConflicts=result.conflicts||[]
      const fullyScoped=c=>c.type==='Export'&&c.evidence?.length&&c.evidence.every(e=>exportRefinements.some(r=>isIn(e,r.evidence)))
      if(oldConflicts.some(fullyScoped)){
        result.conflicts=oldConflicts.filter(c=>!fullyScoped(c))
        removeQuestions.add('Export')
        if(!result.conflicts.some(c=>c.type==='Export'))clearedLegacyConflicts.add('Export')
      }
    }
    if(a.refinements.some(r=>r.type==='cancellation')){
      const vs=clauses(source).values
      const positive=f=>vs.some(e=>isIn(f,e)&&/^(?:please )?(?:build|create|make|develop|add|implement)\s+(?:an? |the )?(?:booking|reservation)(?:\s+(?:app|system|feature|platform|tool|page))?$/i.test(e.quote))
      const book=facts.filter(f=>f.id==='Booking')
      if(book.length&&book.every(f=>f.kind==='Required'||f.conflict&&positive(f))){
        facts=facts.map(f=>{if(f.id!=='Booking'||!f.conflict)return f;const {conflict,...rest}=f;return {...rest,kind:'Required'}})
        removeQuestions.add('Booking')
      }
    }
    // Restore an explicit build only if *every* classifier conflict span for
    // that target is either an explicit build clause or a recognized release gate.
    // Do not override an actual build prohibition, a conditional request, or Hold.
    const scopedGates=a.refinements.filter(r=>r.type==='scoped-launch-gate')
    // Remove only stale questions tied to this recognized release clause.
    for(const gate of scopedGates)questions=questions.filter(q=>q.id!==gate.target||!q.q.includes('“'+gate.evidence.quote+'”'))
    const approvalFacts=facts.filter(f=>f.id==='Approval dependency'&&f.kind==='Constraint')
    if(scopedGates.length&&approvalFacts.length&&approvalFacts.every(f=>scopedGates.some(g=>isIn(f,g.evidence))))removeQuestions.add('Approval dependency')
    for(const target of new Set(scopedGates.map(r=>r.target))){
      if(heldKeys.has(target))continue
      const gates=scopedGates.filter(r=>r.target===target)
      const oldConflicts=result.conflicts||[]
      const group=oldConflicts.filter(c=>c.type===target)
      const isGate=e=>gates.some(r=>isIn(e,r.evidence))
      const isAffirmative=e=>/^(?:please\s+)?(?:build|create|design|develop|deliver)\b/i.test(e.quote)&&!/(?:\b(?:not|never|maybe|might|if|unless|optional|pending)\b|\bonly after\b|\bsubject to\b)/i.test(e.quote)
      if(group.length&&group.every(c=>c.evidence?.length&&c.evidence.some(isGate)&&c.evidence.every(e=>isGate(e)||isAffirmative(e)))){
        const affirmed=group.flatMap(c=>c.evidence.filter(isAffirmative))
        facts=facts.map(f=>{
          if(f.id!==target||!f.conflict||f.held||!affirmed.some(e=>isIn(f,e)))return f
          const {conflict,...rest}=f;return {...rest,kind:'Required'}
        })
        if(facts.some(f=>f.id===target&&f.kind==='Required')&&!facts.some(f=>f.id===target&&f.conflict)){
          restoredBuilds.add(target)
          removeQuestions.add(target)
          result.conflicts=oldConflicts.filter(c=>c.type!==target)
          clearedLegacyConflicts.add(target)
        }
      }
    }
    const blocked=new Set(a.blockedTasks)
    facts=facts.map(f=>f.kind==='Required'&&blocked.has(f.id)&&f.id!=='Data storage'?{...f,kind:'Unclear',dependency:!f.conflict}:f)
    const tasks=(baseline.tasks||[]).filter(id=>!blocked.has(id)&&facts.some(f=>f.id===id&&f.kind==='Required'))
    for(const id of ['Data storage','Booking','Export',...restoredBuilds])if((id==='Data storage'||!blocked.has(id))&&facts.some(f=>f.id===id&&f.kind==='Required')&&!tasks.includes(id))tasks.push(id)
    questions=questions.filter(q=>!removeQuestions.has(q.id))
    questions.push(...a.questions)
    questions.sort((x,y)=>y.w-x.w||(y.downstreamImpact||0)-(x.downstreamImpact||0))
    result.facts=facts.sort((x,y)=>x.at-y.at)
    result.tasks=tasks
    result.questions=questions
    result.choices=(baseline.choices||[]).filter(k=>k!=='Store'||facts.some(f=>f.id==='Store'))
    for(const f of facts)if(f.id==='Data storage'&&(f.kind==='Required'||f.held)){
      const key=f.id+(f.field?' · '+f.field:'')
      if(!result.choices.includes(key))result.choices.push(key)
    }
    result.semanticGraph=semanticGraph(result.facts,baseline.semanticGraph)
    const originalGraph=baseline.graph||{edges:[],impact:[],cycleNodes:[],blockedTasks:[]}
    // Remove an isolated legacy block only if the conflicting evidence was
    // fully reconciled and no real scoped block or dependency could explain it.
    const graph={...originalGraph,blockedTasks:(originalGraph.blockedTasks||[]).filter(id=>
      !clearedLegacyConflicts.has(id)||blocked.has(id)||(originalGraph.edges||[]).some(e=>e.task===id||e.requires===id)||(originalGraph.cycleNodes||[]).includes(id))}
    result.graph=graph
    const extra=a.edges.filter(e=>!graph.edges?.some(g=>g.task===e.task&&g.requires===e.requires))
    if(extra.length||a.inference.length){
      const combined=new Map((graph.impact||[]).map(e=>[e.prerequisite,{prerequisite:e.prerequisite,affected:[...e.affected]}]))
      for(const i of a.impact){
        if(!combined.has(i.prerequisite))combined.set(i.prerequisite,{prerequisite:i.prerequisite,affected:[]})
        const target=combined.get(i.prerequisite).affected
        for(const item of i.affected)if(!target.some(x=>x.task===item.task))target.push(item)
      }
      const involved=new Set(a.edges.flatMap(e=>[e.task,e.requires]))
      result.graph={...graph,edges:[...(graph.edges||[]),...extra.map(e=>({task:e.task,requires:e.requires,evidence:e.evidence}))],
        impact:[...combined.values()],cycleNodes:[...new Set([...(graph.cycleNodes||[]),...a.cycleNodes])].sort(),
        blockedTasks:[...new Set([...(graph.blockedTasks||[]),...a.blockedTasks.filter(t=>involved.has(t))])].sort()}
      result.inference=[...(baseline.inference||[]),...a.inference.filter(i=>!(baseline.inference||[]).some(x=>x.task===i.task&&x.path.join('|')===i.path.join('|')))]
    }
    return result
  }
  function semanticGraph(facts,previous){
    const nodes=[],edges=[],keys=new Map(),oldNodes=new Map((previous?.nodes||[]).map(n=>[n.id,n]))
    const oldScopes=new Map()
    for(const edge of previous?.edges||[])if(edge.relation==='applies to'&&oldNodes.has(edge.to)){
      const key=edge.at+'\0'+edge.quote
      if(!oldScopes.has(key))oldScopes.set(key,[])
      oldScopes.get(key).push(oldNodes.get(edge.to).label)
    }
    const node=(type,label)=>{
      const key=type+'\0'+label
      if(!keys.has(key)){keys.set(key,'n'+nodes.length);nodes.push({id:keys.get(key),type,label})}
      return keys.get(key)
    }
    facts.forEach((f,i)=>{
      const evidence=node('evidence',String(i)),category=node('category',f.id)
      const base={status:f.kind,at:f.at,quote:f.quote}
      edges.push({from:evidence,to:category,relation:'classifies',...base})
      const labels=new Set([...(oldScopes.get(f.at+'\0'+f.quote)||[]),...(f.field?[f.field]:[]),...(f.policy?.actor?[f.policy.actor]:[])])
      for(const label of labels)edges.push({from:evidence,to:node('scope',label),relation:'applies to',...base})
      if(f.permission){const p=f.permission;edges.push({from:node('actor',p.actor),to:node('resource',p.object),relation:p.mode+' '+p.action,...base})}
      if(f.condition){const c=f.condition;edges.push({from:node('trigger',c.trigger),to:node('action',c.action),relation:'triggers',limit:c.limit,...base})}
    })
    return {nodes,edges}
  }
  return {analyze,reconcile}
})

,'i');
    const approvalEvent=new RegExp('^(?:(?:the|our|your)\\s+)?'+approver+'\\s+(has already approved|has approved|already approved|has not approved|has not yet approved|has revoked approval of)\\s+(.+)$','i');
    const validActor=s=>!/\b(?:maybe|possibly|someone|anyone|not|never|no|if|unless|or|either|and|any|some|other)\b/i.test(s);
    for(const e of values){
      if(/^[ \t]*\?/.test(source.slice(e.at+e.quote.length)))continue;
      const m=workGate.exec(e.quote),a=approvalEvent.exec(e.quote);
      if(m&&validActor(m[1])){
        const task=taskId(m[2]);
        if(task)workGates.push({task,actor:clean(m[1]),e});
      }else if(a&&validActor(a[1])){
        const task=taskId(a[3]);
        if(task)approvalEvents.push({task,actor:clean(a[1]),positive:!/\b(?:not|revoked)\b/i.test(a[2]),e});
      }
    }
    const approvalClauses=[...workGates,...approvalEvents].map(x=>x.e);
    const withinApproval=f=>approvalClauses.some(e=>f.at>=e.at&&f.at+f.quote.length<=e.at+e.quote.length);
    function requestedTarget(task){
      const direct=facts.filter(f=>f.id===task&&(f.kind==='Required'||f.held));
      if(direct.some(f=>!withinApproval(f)))return true;
      // Legacy de-duplication can preserve an incidental first mention and
      // discard the later explicit request. Recover only a strict task list.
      const e=values.find(e=>{
        if(/^[ \t]*\?/.test(source.slice(e.at+e.quote.length)))return false;
        const request=/^(?:please\s+)?(?:build|add|create|implement|enable|develop|design|deliver|we need|we require)\s+(.+)$/i.exec(e.quote);
        if(!request)return false;
        const ids=request[1].split(/\s*,\s*|\s+and\s+/i).map(x=>taskId(x));
        return ids.every(Boolean)&&ids.includes(task);
      });
      if(!e)return false;
      if(facts.some(f=>f.id===task&&(f.conflict||f.kind==='Excluded')))return true;
      if(!direct.length)return false;
      refinements.push({type:'work-approval-request',task,evidence:e,held:direct.some(f=>f.held)});
      return true;
    }
    for(const gate of workGates){
      const relevant=approvalEvents.filter(a=>a.actor===gate.actor&&a.task===gate.task);
      const stated=relevant.length>0&&relevant.every(a=>a.positive);
      refinements.push({type:'work-approval',task:gate.task,evidence:gate.e});
      for(const a of relevant)refinements.push({type:'work-approval',task:a.task,evidence:a.e});
      if(!requestedTarget(gate.task))continue;
      const prerequisite='Approval: '+gate.actor+' for '+gate.task;
      edge(gate.task,prerequisite,[gate.e,...(stated?relevant.map(a=>a.e):[])],'approval',stated?'stated':'pending');
      if(!stated)issue('approval-pending',[gate.task],'Approval required before work begins',
        'Work on '+gate.task+' explicitly requires approval from '+gate.actor+' before starting. The supplied request does not establish unambiguous approval.',
        [gate.e,...relevant.map(a=>a.e)],'Has '+gate.actor+' approved '+gate.task+', and where is that approval recorded?','blocker',[gate.task]);
    }
    const launchDates=[],gates=[],deliveries=[],pending=[]
    const initialPages=[],revisedPages=[],budgetRules=[]
    for(const e of values){
      const s=e.quote
      let m
      const question=/^[ \t]*\?/.test(source.slice(e.at+e.quote.length))
      const budgets=question?[]:budgetBounds(s)
      for(const budget of budgets)budgetRules.push({type:'budget',...budget,evidence:e,extended:budgets.length>1||!facts.some(f=>f.id==='Budget'&&f.at===e.at&&f.quote===e.quote&&(f.kind==='Constraint'||f.conflict))})
      // Explicit approval gates name the approver, not the supplier or an
      // already approved asset. Keep development separate from release.
      if((m=new RegExp('^(?:the\\s+)?(?:launch|go[ -]live)\\s+(?:must|shall)\\s+wait\\s+until\\s+'+ownerWords+'\\s+approves\\s+(?:(?:the|required|final)\\s+){0,3}'+assetWords+'$','i').exec(s))&&!question&&!/\b(?:maybe|possibly|someone|anyone|not|never|no|if|unless|or)\b/i.test(m[1])){
        const asset=assetName(m[2]),associated=['Website','App'].filter(t=>(base.tasks||[]).includes(t))
        const tasks=['Launch',...(associated.length===1?associated:[])]
        edge('Launch','Approved '+asset,[e],'approval','pending')
        issue('approval-pending',tasks,'Launch requires approved '+asset,
          'The stated approval gate prevents launch, not unrelated development. Approval has not been established.',
          [e],'How will approval of '+asset+' by '+m[1]+' be verified before launch?','blocker',['Launch'])
        refinements.push({type:'launch-gate',evidence:e,plain:false})
      }

      // A release prohibition until approval is not a prohibition on building.
      if((m=/^(?:please\s+)?(?:do not|don't|never)\s+launch\s+(?:the\s+)?(website|site|app|mobile app)\s+until\s+(?:(?:the|required)\s+)?((?:(?:page|website|site|app)\s+)?(?:copy|content|text|images?|photos?|designs?))\s+(?:is|are|has been|have been)\s+approved$/i.exec(s))||(m=/^(?:the\s+)?(website|site|app|mobile app)\s+(?:must|shall|can)\s+(?:go[ -]live|launch|be released)\s+only after\s+(?:the\s+)?approval of\s+(?:(?:the|required|final)\s+){0,3}((?:(?:page|website|site|app)\s+)?(?:copy|content|text|images?|photos?|designs?))$/i.exec(s))){
        const target=/app/i.test(m[1])?'App':'Website'
        if(known.has(target)){
          const asset=assetName(m[2]),input='Approved '+asset
          edge('Launch',input,[e],'approval','pending')
          issue('approval-pending',['Launch',target],target+' launch requires approved '+asset,
            'The stated approval gate prevents the '+target.toLowerCase()+' launch, not unrelated development. Approval has not been established.',
            [e],'Who confirms approved '+asset+' before the '+target.toLowerCase()+' launches?','blocker',['Launch'],target+asset)
          refinements.push({type:'scoped-launch-gate',target,evidence:e})
        }
      }

      if((m=/^(?:(?:the\s+)?(?:launch(?:\s+date)?|go[ -]live(?:\s+date)?)\s+(?:on|by|is(?:\s+set\s+for)?|will be|must be|shall be)|(?:move|reschedule|change)\s+(?:the\s+)?launch(?:\s+date)?\s+to)\s+(.+)$/i.exec(s)))
        launchDates.push({e,date:completeDate(m[1])})
      if((m=new RegExp('^(?:the\\\s+)?(?:launch|go[ -]live)\\\s+(?:requires?|depends on|can only proceed after|only after|cannot proceed until)\\\s+(?:the\\\s+)?approved\\\s+'+assetWords+'(?:\\\s+from\\\s+'+ownerWords+')?$','i').exec(s)))
        gates.push({e,asset:assetName(m[1]),owner:ownerName(m[2])})
      if((m=new RegExp('^'+ownerWords+'\\\s+(?:(?:will|shall|must)\\\s+(?:deliver|supply|provide|share|send)|(?:still\\\s+)?(?:delivers|supplies|provides|shares|sends))\\\s+(?:the\\\s+)?(?:required\\\s+)?approved\\\s+'+assetWords+'\\\s+(?:(?:on|by)\\\s+)?(.+)$','i').exec(s)))
        deliveries.push({e,asset:assetName(m[2]),owner:ownerName(m[1]),date:completeDate(m[3])})
      if((m=new RegExp('^(?:the\\\s+)?approved\\\s+'+assetWords+'\\\s+(?:will arrive|will be delivered|arrive|are due|is due)\\\s+(?:(?:on|by)\\\s+)?(.+)$','i').exec(s)))
        deliveries.push({e,asset:assetName(m[1]),owner:null,date:completeDate(m[2])})
      // Plain required inputs are not proof of approval. Match these only
      // to a plain gate for the same asset and, if specified, supplier.
      if((m=/^(?:the )?(?:launch|go[ -]live) (?:requires?|depends on|cannot proceed until) (?:the )?(?:required )?((?:(?:page|site|website) )?(?:copy|text|content))(?: from ([a-z][a-z '’-]{0,50}))?$/i.exec(s)))
        gates.push({e,asset:assetName(m[1]),owner:ownerName(m[2]),plain:true})
      if((m=new RegExp('^'+ownerWords+'\\s+(?:will|shall|must)\\s+(?:deliver|supply|provide|share|send)\\s+(?:the\\s+)?(?:required\\s+)?'+assetWords+'\\s+(?:(?:on|by)\\s+)?(.+)$','i').exec(s)))
        deliveries.push({e,asset:assetName(m[2]),owner:ownerName(m[1]),date:completeDate(m[3]),plain:true})
      if((m=new RegExp('^(?:the\\s+)?(?:required\\s+)?'+assetWords+'\\s+(?:will arrive|arrives?|will be delivered|are due|is due)\\s+(?:(?:on|by)\\s+)?(.+)$','i').exec(s)))
        deliveries.push({e,asset:assetName(m[1]),owner:null,date:completeDate(m[2]),plain:true})
      if((m=new RegExp('^(?:please\\\s+)?(only\\\s+)?'+roleWords+'\\\s+'+modalWords+'\\\s+(approve\\\s+refunds?|export\\\s+(?:CSV|PDF|Excel|XLSX|JSON)|(?:view|read|access)\\s+(?:patient records|medical records|appointment details|personal data))$','i').exec(s))){
        const deny=/^(?:must not|cannot|can not|may not)$/i.test(m[3]),actor=scopeRole(m[2]),action=/^export/i.test(m[4])?'export':/^approve/i.test(m[4])?'approve':'read'
        const object=action==='export'?clean(m[4]).split(' ')[1].replace(/^xlsx$/,'excel'):action==='approve'?'refunds':clean(m[4]).replace(/^(?:view|read|access) /,'')
        if(actor&&!(m[1]&&deny))scope.push({type:'permission',actor,action,object,mode:deny?'deny':m[1]?'only':'allow',evidence:e})
      }
      // A narrow coordinated clause shares an explicit actor. Preserve the
      // complete quotation and leave the separate view wording for review.
      if((m=new RegExp('^'+roleWords+'\\s+(?:may|can)\\s+(?:view|read|access)\\s+(?:data|reports?|records?|(?:the )?dashboard)\\s+but\\s+(?:must not|cannot|can not|may not)\\s+export\\s+(CSV|PDF|Excel|XLSX|JSON)$','i').exec(s))){
        const actor=scopeRole(m[1])
        if(actor)scope.push({type:'permission',actor,action:'export',object:clean(m[2]).replace(/^xlsx$/,'excel'),mode:'deny',evidence:e,compound:true})
      }
      if((m=/^(?:please\s+)?(?:(do not|don't|don’t|never|must not)\s+)?(?:store|retain|save|keep|persist)\s+(.+)$/i.exec(s))){
        const object=storageObject(m[2])
        if(object&&!(object==='order history'&&question))scope.push({type:'storage',object,mode:m[1]?'deny':'allow',evidence:e})
      }
      if((m=/^(?:please\s+)?(retain|keep|delete|remove)\s+(.+?)\s+(?:for|after)\s+(\d{1,5})\s+days?$/i.exec(s))){
        const object=storageObject(m[2])
        if(object&&!(object==='order history'&&question))scope.push({type:'retention',object,mode:/^(?:delete|remove)$/i.test(m[1])?'delete':'retain',days:Number(m[3]),evidence:e})
      }
      if((m=new RegExp('^'+roleWords+'\\\s+'+modalWords+'\\\s+cancel(?:\\\s+(?:(their|the|an?|customer|member)\\\s+)?(?:appointments?|bookings?|reservations?))?(?:\\\s+(at any time|until\\\s+the\\\s+start time|until\\\s+start time|until\\\s+(\\\d{1,5})\\\s+hours?\\\s+before\\\s+(?:the\\\s+)?(?:appointment|booking|reservation)))?$','i').exec(s))){
        const actor=scopeRole(m[1]),deny=/^(?:must not|cannot|can not|may not)$/i.test(m[2])
        if(actor&&(deny&&!m[4]||!deny&&m[4]))scope.push({type:'cancellation',actor,action:'cancel',object:'booking',subject:['their','customer','member'].includes(clean(m[3]||''))?clean(m[3]):'all',policy:deny?'deny':m[5]!==undefined?'until-before':/start time/i.test(m[4])?'until-start':'any-time',...(m[5]!==undefined?{hoursBefore:Number(m[5])}:{}),evidence:e})
      }
      const positivePage = new RegExp('^(?:(?:please\\s+)?(?:build|create|design|deliver|we need|we require)\\s+(?:a\\s+)?(?:website with\\s+)?'+pageNumber+'[ -]pages?(?:\\s+(?:for (?:the |a )?website|(?:[a-z-]+\\s+){0,3}website))?|'+pageNumber+'\\s+pages?)$','i').exec(s)
      if(positivePage&&(positivePage[1]||positivePage[2]&&known.has('Website'))){
        const token=positivePage[1]||positivePage[2],value=numWords.includes(clean(token))?numWords.indexOf(clean(token)):Number(token)
        if(value>0)initialPages.push({e,value})
      }
      if((m=new RegExp('^(?:(?:actually|instead|revised scope:|correction:|revision:|update:)\\s+)?(?:change|revise|reduce|increase)(?:\\s+(?:the\\s+)?(?:scope|page count|number of pages))?\\s+to\\s+'+pageNumber+'[ -]pages?$','i').exec(s))||(m=new RegExp('^(?:(?:actually|instead|correction:|revision:|update:)\\s+)?replace\\s+that\\s+with\\s+'+pageNumber+'[ -]pages?$','i').exec(s))){
        const value=numWords.includes(clean(m[1]))?numWords.indexOf(clean(m[1])):Number(m[1])
        const deictic=/\breplace\s+that\b/i.test(s)
        if(value>0&&(!deictic||initialPages.length===1&&values[values.indexOf(e)-1]===initialPages[0].e))revisedPages.push({e,value})
      }
      if((m=/^(?:the\s+)?(.+?)\s+(?:requires?|depends on|needs)\s+(?:the\s+)?(.+)$/i.exec(s))){
        const task=taskId(m[1]),requires=taskId(m[2])
        if(task&&requires&&known.has(task)&&known.has(requires)&&!(base.graph?.edges||[]).some(g=>g.task===task&&g.requires===requires))edge(task,requires,[e])
      }
      if((m=/^(?:please\s+)?(?:add|build|enable|implement|create)\s+(?:an?\s+|the\s+)?(.+?)\s+(?:(?:only\s+)?after|not\s+until|pending|subject\s+to|conditional\s+on)\s+([a-z][a-z -]{0,50}\s+approval)(?:\s+is\s+granted)?$/i.exec(s))){
        const task=taskId(m[1])
        if(task&&known.has(task))pending.push({task,approval:clean(m[2]),e})
      }
    }
    for(const gate of gates){
      const owners=deliveries.filter(x=>!!gate.plain===!!x.plain&&x.asset===gate.asset&&(!gate.owner||x.owner===gate.owner))
      const sameDelivery=owners.length>0&&owners.every(x=>x.owner===owners[0].owner&&x.date!==null&&x.date===owners[0].date)
      const sameLaunch=launchDates.length>0&&launchDates.every(x=>x.date!==null&&x.date===launchDates[0].date)
      const dated=owners.length===1||sameDelivery?owners[0]:null
      const release=launchDates.length===1||sameLaunch?launchDates[0]:null
      const associated=['Website','App'].filter(t=>(base.tasks||[]).includes(t))
      const tasks=['Launch',...(associated.length===1?associated:[])]
      const assetLabel=gate.asset==='copy'||gate.asset==='text'?'content':gate.asset
      const input=gate.plain?assetLabel:'approved '+assetLabel
      const name=gate.plain?'Required '+assetLabel:'Approved '+assetLabel
      edge('Launch',name,[gate.e,...(dated?[dated.e]:[])],gate.plain?'delivery':'approval','pending')
      if(release?.date!==null&&release?.date!==undefined&&dated?.date!==null&&dated?.date!==undefined&&release.date<dated.date){
        issue('schedule-conflict',tasks,'Launch precedes required '+input,
          'The stated launch date occurs before the dated delivery of required '+input+'. Release is blocked, not necessarily development.',
          [gate.e,release.e,dated.e],'Should the launch move later or must '+input+' arrive sooner? Confirm both dates and the '+(gate.plain?'supplier.':'approver.'),'blocker',['Launch'])
      }else if(!release||release.date===null||!dated||dated.date===null){
        issue('schedule-uncertain',tasks,'Launch prerequisite schedule unresolved',
          'The launch explicitly depends on '+input+', but its exact comparable delivery/launch dates are not both established for the specified owner.',
          [gate.e,...launchDates.map(x=>x.e),...owners.map(x=>x.e)],'What are the exact launch date and '+input+' delivery date, and who will supply the asset?','blocker',['Launch'])
      }else{
        issue(gate.plain?'delivery-pending':'approval-pending',tasks,name+' is still required',
          gate.plain?'The dates are compatible. Confirm actual delivery before releasing.':'The date order is not conflicting, but promised delivery does not prove content approval or receipt. Confirm the release gate before going live.',
          [gate.e,release.e,dated.e],release.date===dated.date?'What time will '+input+' be available on launch day, and who confirms receipt before launch?':'Who verifies that the '+input+' has been received before launch?','blocker',['Launch'])
      }
      refinements.push({type:'launch-gate',evidence:gate.e,plain:gate.plain})
      if(dated)for(const d of owners)refinements.push({type:'content-delivery',evidence:d.e,named:!!d.owner})
      if(release&&release.date!==null)for(const l of launchDates)refinements.push({type:'launch-date',evidence:l.e})
    }
    // Reconcile legacy contradictory budgets into a project-level blocker,
    // even when each original clause was already recognized by the classifier.
    if(budgetRules.some(b=>b.extended||facts.some(f=>f.id==='Budget'&&f.conflict&&f.at===b.evidence.at&&f.quote===b.evidence.quote)))scope.push(...budgetRules)
    const extendedExport=new Set(scope.filter(p=>p.action==='export'&&!['manager','viewer','admin'].includes(p.actor)).map(p=>p.object))
    const extendedRead=new Set(scope.filter(p=>p.action==='read'&&!['doctor','receptionist','admin','patient','staff','guest','customer'].includes(p.actor)).map(p=>p.object))
    for(let i=scope.length-1;i>=0;i--)if(scope[i].action==='export'&&!extendedExport.has(scope[i].object)||scope[i].action==='read'&&!extendedRead.has(scope[i].object))scope.splice(i,1)
    const uniquePolicies=new Map()
    for(const policy of scope){
      const key=JSON.stringify([policy.type,policy.actor,policy.action,policy.object,policy.mode,policy.days,policy.policy,policy.hoursBefore,policy.subject,policy.amount,policy.currency])
      if(!uniquePolicies.has(key))uniquePolicies.set(key,{...policy,occurrences:[policy.evidence]})
      else uniquePolicies.get(key).occurrences.push(policy.evidence)
    }
    scope.splice(0,scope.length,...uniquePolicies.values())
    const conflicted=new Set()
    const budgetScopes=scope.filter(p=>p.type==='budget')
    const currencies=new Set(budgetScopes.map(p=>p.currency))
    if(currencies.size>1)issue('budget-currency-uncertain',['Budget'],'Budget currency needs confirmation','The total budget rules name different currencies; no conversion basis is specified.',budgetScopes.map(p=>p.evidence),'Which currency is authoritative, or do these belong to separate budgets?','review')
    for(const currency of currencies){
      const group=budgetScopes.filter(p=>p.currency===currency)
      let lower=0,upper=Infinity
      for(const b of group){if(b.mode!=='maximum')lower=Math.max(lower,b.amount);if(b.mode!=='minimum')upper=Math.min(upper,b.amount)}
      if(lower>upper){
        const involved=group.filter(b=>b.mode!=='maximum'&&b.amount>upper||b.mode!=='minimum'&&b.amount<lower)
        involved.forEach(b=>conflicted.add(b))
        issue('budget-conflict',['Budget'],'Total budget limits disagree','Explicit minimum, maximum or exact total budget amounts in '+currency+' have no common feasible value.',involved.map(b=>b.evidence),'Which total budget or compatible limits should apply?','blocker',['Budget'],currency)
      }
    }
    for(let i=0;i<scope.length;i++)for(let j=i+1;j<scope.length;j++){
      const a=scope[i],b=scope[j]
      if(a.type!==b.type)continue
      if(a.type==='permission'&&a.action===b.action&&a.object===b.object){
        const task=a.action==='export'?'Export':a.action==='read'?'Access rules':'Refund approval',label=a.action==='export'?a.object.toUpperCase()+' export':a.action==='read'?'access to '+a.object:'refund approval'
        if(a.actor===b.actor&&(a.mode==='deny')!==(b.mode==='deny')){
          conflicted.add(a);conflicted.add(b)
          issue('permission-conflict',[task],'Conflicting '+label+' permission',
            'The same explicitly named role is both allowed and denied '+label+'.',
            [a.evidence,b.evidence],'Which '+label+' rule applies to '+a.actor+'?','blocker',[task],label+a.actor)
        }else if(a.actor!==b.actor&&(a.mode==='only'&&b.mode!=='deny'||b.mode==='only'&&a.mode!=='deny')){
          conflicted.add(a);conflicted.add(b)
          issue('permission-overlap',[task],'Exclusive '+label+' role needs clarification',
            'One clause restricts '+label+' to a role while another grants a different role access. Role membership or exceptions are not established.',
            [a.evidence,b.evidence],'For '+label+', are the additional roles included in the exclusive role, explicit exceptions, or prohibited?','blocker',[task],label+(a.mode==='only'?a.actor:b.actor))
        }
      }else if(a.type==='storage'&&a.object===b.object&&a.mode!==b.mode){
        conflicted.add(a);conflicted.add(b)
        issue('storage-conflict',['Data storage'],'Conflicting storage rules',
          'The same named data type is both requested and prohibited for storage.',
          [a.evidence,b.evidence],'May '+a.object+' be stored, and if so under what constraints?','blocker',['Data storage'],a.object)
      }else if(a.type==='cancellation'&&a.actor===b.actor&&(a.subject===b.subject||a.subject==='all'||b.subject==='all')&&(a.policy!==b.policy||a.hoursBefore!==b.hoursBefore)){
        conflicted.add(a);conflicted.add(b)
        issue('cancellation-conflict',['Cancellation'],'Conflicting cancellation window',
          'The same explicitly named actor has different cancellation windows.',
          [a.evidence,b.evidence],'Which cancellation window applies to '+a.actor+'?','blocker',['Cancellation'],a.actor)
      }else if(a.type==='retention'&&a.mode!==b.mode&&dataOverlap(a.object,b.object)){
        const retain=a.mode==='retain'?a:b,del=a.mode==='delete'?a:b
        if(retain.days>del.days){
          conflicted.add(a);conflicted.add(b)
          issue('retention-conflict',['Data storage'],'Retention and deletion deadlines overlap',
            'A retention term exceeds a deletion deadline for the same or overlapping named data type. Confirm whether the deletion rule covers the retained records.',
            [retain.evidence,del.evidence],'Which retention and deletion deadlines govern this data, and are there defined exceptions?','blocker',['Data storage'],[retain.object,del.object].sort().join('|'))
        }
      }
    }
    for(const p of scope){p.status=conflicted.has(p)?'unresolved':'stated';for(const evidence of p.occurrences)refinements.push({type:p.type,evidence,policy:p})}
    if(initialPages.length===1&&revisedPages.length===1&&initialPages[0].e.at<revisedPages[0].e.at&&initialPages[0].value!==revisedPages[0].value){
      const a=initialPages[0],b=revisedPages[0]
      revisions.push({id:'pages-'+b.e.at,field:'Pages',from:a.value,to:b.value,status:'proposed',evidence:refs([a.e,b.e])})
      refinements.push({type:'pages-original',evidence:a.e},{type:'pages-proposal',evidence:b.e})
      issue('scope-revision',['Pages'],'Proposed page-count change',
        'The later clause explicitly proposes changing '+a.value+' pages to '+b.value+' pages. The original count is not overwritten automatically.',
        [a.e,b.e],'Approve the revised scope of '+b.value+' pages or retain '+a.value+' pages?','review')
    }
    for(const p of pending){
      edge(p.task,'Approval: '+p.approval,[p.e],'approval','pending')
      issue('approval-pending',[p.task],'Approval prerequisite pending',
        'This task explicitly requires '+p.approval+'; the request does not establish that approval has occurred.',
        [p.e],'Who supplies '+p.approval+', when is it due, and how will it be recorded?','blocker',[p.task])
      refinements.push({type:'pending-approval',evidence:p.e})
    }
    // New explicit task edges, plus valid baseline edges, in a bounded graph.
    const outgoing=new Map(), incoming=new Map()
    function include(e){
      if(!taskAliasesHas(e.task)||!taskAliasesHas(e.requires))return
      if(!outgoing.has(e.task))outgoing.set(e.task,[])
      if(!outgoing.get(e.task).some(x=>x.requires===e.requires))outgoing.get(e.task).push(e)
      if(!incoming.has(e.requires))incoming.set(e.requires,[])
      if(!incoming.get(e.requires).some(x=>x.task===e.task))incoming.get(e.requires).push(e)
    }
    function taskAliasesHas(v){return typeof v==='string'&&[...taskAliases.values()].includes(v)}
    const taskEdges=edges.filter(e=>e.relation==='dependency')
    taskEdges.forEach(include)
    const insideTaskEdge=f=>taskEdges.some(e=>e.evidence.some(q=>f.at>=q.at&&f.at+f.quote.length<=q.at+q.quote.length))
    const standaloneFacts=facts.filter(f=>!insideTaskEdge(f))
    for(const e of taskEdges){
      const available=standaloneFacts.some(f=>f.id==='Existing work'&&[...taskAliases].some(([alias,id])=>id===e.requires&&new RegExp('\\b'+escapeRegExp(alias)+'\\b','i').test(f.quote)))
      const missing=[e.task,e.requires].filter(id=>!(id===e.requires&&available)&&!standaloneFacts.some(f=>f.id===id&&['Required','Excluded','Unclear'].includes(f.kind)))
      if(missing.length){
        issue('dependency-scope-unconfirmed',[e.task,e.requires],'Dependency scope needs confirmation',
          'The explicit relationship establishes a prerequisite, not permission to build work that is only mentioned inside that relationship.',
          e.evidence,'Confirm whether '+missing.join(' and ').toLowerCase()+' belong in this release.','blocker',[e.task])
      }
    }
    const edgeCount=taskEdges.length
    if(edgeCount>0){
      for(const g of base.graph?.edges||[]){
        // Recover an existing stated dependency clause only if it can be grounded.
        const evidence=values.filter(e=>g.task&&g.requires&&new RegExp('^'+escapeRegExp(g.task)+'\\s+(?:depends on|requires completion of|can only start after)\\s+'+escapeRegExp(g.requires)+'$','i').test(e.quote))
        include({task:g.task,requires:g.requires,evidence:refs(evidence)})
      }
      // Explicit excluded tasks are starting blockers; do not invent tasks from dependency text alone.
      const roots=new Map(),reachable=new Set()
      for(const id of incoming.keys()){
        const evidence=facts.filter(f=>f.id===id&&(f.kind==='Excluded'||f.kind==='Unclear')&&!values.some(e=>e.at<=f.at&&f.at<e.at+e.quote.length&&edges.some(x=>x.evidence.some(k=>k.at===e.at))))
        if(evidence.length){roots.set(id,refs(evidence));reachable.add(id)}
      }
      for(const t of blocked)if(incoming.has(t)){roots.set(t,issues.filter(i=>i.tasks.includes(t)).flatMap(i=>i.evidence));reachable.add(t)}
      // Detect cycles by testing reachability for each edge; graph vocabulary is finite.
      for(const [task] of outgoing){
        const seenTasks=new Set([task]),queue=[{id:task,path:[],evidence:[]}]
        for(let k=0;k<queue.length;k++){
          const cur=queue[k]
          for(const e of outgoing.get(cur.id)||[]){
            const ev=[...cur.evidence,...(e.evidence||[])]
            if(e.requires===task){
              const cycle=[task,...cur.path],unique=[...new Set(cycle)]
              unique.forEach(t=>{roots.set(t,refs(ev));reachable.add(t);cycleNodes.add(t)})
              issue('dependency-cycle',unique,'Circular task prerequisites','The explicit dependency path returns to its starting task, so an execution order cannot be established.',ev,'Which prerequisite should change to break the cycle?','blocker',unique)
            }else if(!seenTasks.has(e.requires)){
              seenTasks.add(e.requires);queue.push({id:e.requires,path:[...cur.path,e.requires],evidence:ev})
            }
          }
        }
      }
      const queue=[...roots].map(([id,evidence])=>({id,path:[id],evidence}))
      for(let k=0;k<queue.length;k++){
        const cur=queue[k]
        for(const e of incoming.get(cur.id)||[]){
          if(reachable.has(e.task))continue
          reachable.add(e.task)
          const path=[e.task,...cur.path],evidence=refs([...e.evidence,...cur.evidence])
          inference.push({rule:'blocked prerequisite',task:e.task,path,evidence})
          issue('blocked-prerequisite',[e.task],'Task has a blocked prerequisite',
            'Explicit dependency path: '+path.join(' → ')+'. Resolve the prerequisite before committing this task.',evidence,
            'Can '+e.task.toLowerCase()+' proceed before '+cur.id.toLowerCase()+' is resolved?','blocker',[e.task])
          queue.push({id:e.task,path,evidence})
        }
      }
      // The direct graph relationship remains even if no current blocker.
      for(const e of taskEdges)refinements.push({type:'task-dependency',evidence:e.evidence[0],task:e.task,requires:e.requires})
      const prerequisiteIds=new Set(taskEdges.map(e=>e.requires))
      for(const evidence of values){
        const m=/^(?:please\s+)?(?:no|without|do not add|do not include|don't add|don’t add)\s+(.+)$/i.exec(evidence.quote)
        const id=m&&taskId(m[1])
        if(id&&prerequisiteIds.has(id)&&standaloneFacts.filter(f=>f.id===id).every(f=>f.at>=evidence.at&&f.at+f.quote.length<=evidence.at+evidence.quote.length))refinements.push({type:'task-exclusion',evidence,task:id})
      }
    }
    const blockers=issues.filter(i=>i.blocking).map(i=>({tasks:issueBlocks.get(i.id)||[],reason:i.detail,evidence:i.evidence}))
    // Change impact includes explicit approval and task edges. Traverse breadth-first,
    // taking at most one path to each downstream node; quote each hop in order.
    const reverse=new Map()
    for(const e of edges){
      if(!reverse.has(e.requires))reverse.set(e.requires,[])
      reverse.get(e.requires).push(e)
    }
    for(const [required,list] of incoming){
      for(const e of list){
        if(!refs(e.evidence||[]).length)continue
        if(!reverse.has(required))reverse.set(required,[])
        if(!reverse.get(required).some(x=>x.task===e.task))reverse.get(required).push(e)
      }
    }
    const impact=[]
    for(const prerequisite of [...reverse.keys()].sort()){
      const seenNodes=new Set([prerequisite]),queue=[{id:prerequisite,path:[prerequisite],evidence:[]}],affected=[]
      for(let k=0;k<queue.length;k++)for(const e of reverse.get(queue[k].id)||[]){
        if(seenNodes.has(e.task))continue
        seenNodes.add(e.task)
        const path=[...queue[k].path,e.task],evidence=refs([...queue[k].evidence,...e.evidence])
        queue.push({id:e.task,path,evidence});affected.push({task:e.task,path,evidence})
      }
      if(affected.length)impact.push({prerequisite,affected})
    }
    return {limited:false,issues,edges,scope,revisions,blockedTasks:[...blocked].sort(),blockers,refinements,questions,impact,inference,cycleNodes:[...cycleNodes].sort()}
  }
  function escapeRegExp(value){return value.replace(/[.*+?^\${}()|[\]\\]/g,'\\$&')}
  function reconcile(source,baseline={},options={}){
    const a=analyze(source,baseline||{})
    const result={...(baseline||{}),scopeIntelligence:a}
    if(a.limited||!a.refinements.length&&!a.blockedTasks.length)return result
    let facts=(baseline.facts||[]).map(f=>({...f}))
    let questions=(baseline.questions||[]).map(q=>({...q}))
    const removeQuestions=new Set()
    const heldKeys=options.held instanceof Set?options.held:new Set(Array.isArray(options.held)?options.held:[])
    const restoredBuilds=new Set(),clearedLegacyConflicts=new Set()
    const isIn=(f,e)=>f.at>=e.at&&f.at+f.quote.length<=e.at+e.quote.length
    const removeEvidence=(e,ids)=>{facts=facts.filter(f=>!isIn(f,e)||!ids.includes(f.id));removeQuestions.add('Review wording · '+e.at)}
    const add=(id,kind,e,extra={})=>{
      if(!facts.some(f=>f.id===id&&f.quote.toLowerCase()===e.quote.toLowerCase()&&f.kind===kind&&f.field===extra.field))facts.push({id,kind,quote:e.quote,at:e.at,...extra})
    }
    const handledBudgetEvidence=new Set()
    for(const r of a.refinements){
      const e=r.evidence
      if(r.type==='storage'){
        const p=r.policy
        const held=p.mode==='allow'&&(heldKeys.has('Data storage · '+p.object)||heldKeys.has('Data storage')||facts.some(f=>isIn(f,e)&&f.held===true))
        removeEvidence(e,['Store','Review wording','Data storage'])
        add('Data storage',held||p.status==='unresolved'?'Unclear':p.mode==='deny'?'Excluded':'Required',e,{field:p.object,...(p.status==='unresolved'?{conflict:true}:{}),...(held?{held:true}:{})})
        if(held)questions.push({id:'Data storage · '+p.object,q:'Should storage of '+p.object+' be part of this release?',w:9,reason:'You marked this item for confirmation.',downstreamImpact:0})
      }else if(r.type==='permission'){
        const p=r.policy,id=p.action==='export'?'Export':p.action==='read'?'Access rules':'Refund approval'
        const positiveExport=p.action==='export'&&p.mode!=='deny'
        const held=positiveExport&&(heldKeys.has(id)||facts.some(f=>f.id===id&&isIn(f,e)&&f.held===true))
        if(p.compound)facts=facts.filter(f=>!isIn(f,e)||f.id!==id)
        else removeEvidence(e,['Review wording',id])
        add(id,held||p.status==='unresolved'?'Unclear':positiveExport?'Required':'Constraint',e,{permission:{actor:p.actor,action:p.action,object:p.object,mode:p.mode},...(p.status==='unresolved'?{conflict:true}:{}),...(held?{held:true}:{})})
        if(held&&!questions.some(q=>q.id===id&&q.reason==='You marked this item for confirmation.'))questions.push({id,q:'Should this export permission be part of this release?',w:9,reason:'You marked this item for confirmation.',downstreamImpact:0})
      }else if(r.type==='cancellation'){
        const p=r.policy;removeEvidence(e,['Timing','Review wording','Booking','Cancellation'])
        add('Cancellation',p.status==='unresolved'?'Unclear':'Constraint',e,{policy:{actor:p.actor,rule:p.policy,...(p.hoursBefore!==undefined?{hoursBefore:p.hoursBefore}:{})},...(p.status==='unresolved'?{conflict:true}:{})})
      }else if(r.type==='budget'){
        const key=e.at+'\0'+e.quote
        if(handledBudgetEvidence.has(key))continue
        handledBudgetEvidence.add(key)
        const policies=a.refinements.filter(r=>r.type==='budget'&&r.evidence.at===e.at&&r.evidence.quote===e.quote).map(r=>r.policy)
        const p=policies[0],unresolved=policies.some(p=>p.status==='unresolved')
        removeEvidence(e,['Review wording','Budget'])
        add('Budget',unresolved?'Unclear':'Constraint',e,{currency:p.currency,...(policies.length===1?{amount:p.amount/100,mode:p.mode}:{bounds:policies.map(p=>({amount:p.amount/100,mode:p.mode}))}),...(unresolved?{conflict:true}:{})})
        if(a.issues.some(i=>i.kind.startsWith('budget-')))removeQuestions.add('Budget')
      }else if(r.type==='retention'){
        const p=r.policy;removeEvidence(e,['Review wording','Retention','Timing','Data storage'])
        add('Retention',p.status==='unresolved'?'Unclear':'Constraint',e,{field:p.object,days:p.days,mode:p.mode,...(p.status==='unresolved'?{conflict:true}:{})})
      }else if(r.type==='scoped-launch-gate'){
        removeEvidence(e,['Review wording',r.target])
        add('Approval dependency','Constraint',e)
        add('Launch','Unclear',e,{dependency:true,scope:r.target})
      }else if(r.type==='launch-gate'){
        removeEvidence(e,['Review wording']);add(r.plain?'Task dependency':'Approval dependency','Constraint',e);add('Launch','Unclear',e,{dependency:true})
      }else if(r.type==='launch-date'){
        removeEvidence(e,['Review wording','Timing','Launch date']);add('Launch date','Constraint',e)
      }else if(r.type==='content-delivery'){
        removeEvidence(e,['Review wording','Timing']);add('Content delivery','Constraint',e);if(r.named)add('Responsibility','Owner',e)
      }else if(r.type==='pages-original'||r.type==='pages-proposal'){
        facts=facts.map(f=>{
          if(f.id!=='Pages'||!isIn(f,e))return f
          const {conflict,...rest}=f
          return {...rest,kind:r.type==='pages-original'?'Constraint':'Unclear',...(r.type==='pages-proposal'?{revision:'proposed'}:{})}
        })
        removeQuestions.add('Pages')
      }else if(r.type==='task-dependency'){
        removeEvidence(e,['Review wording',r.task,r.requires]);add('Task dependency','Constraint',e)
      }else if(r.type==='task-exclusion'){
        removeEvidence(e,[r.task]);add(r.task,'Excluded',e)
        if(!facts.some(f=>f.id===r.task&&f.kind==='Unclear'))removeQuestions.add(r.task)
      }else if(r.type==='work-approval-request'){
        add(r.task,r.held?'Unclear':'Required',e,r.held?{held:true}:{});
      }else if(r.type==='work-approval'){
        removeEvidence(e,['Review wording','Approval','Approval dependency',r.task]);add('Approval dependency','Constraint',e);
      }else if(r.type==='pending-approval'){
        removeEvidence(e,['Review wording']);add('Approval dependency','Constraint',e)
      }
    }
    // Explicit reconciled bounds no longer need generic clarification. If
    // other budget wording remains unclear, preserve its question.
    const budgetRefinements=a.refinements.filter(r=>r.type==='budget'&&r.policy.status!=='unresolved')
    if(budgetRefinements.length){
      // A baseline conflict may have compared only the first amount in a compound
      // clause. Clear it only when every cited clause has safe, compatible bounds.
      const verified=e=>budgetRefinements.some(r=>r.evidence.at===e.at&&r.evidence.quote===e.quote)&&!facts.some(f=>f.id==='Budget'&&f.at===e.at&&f.quote===e.quote&&f.kind==='Unclear')
      const oldConflicts=result.conflicts||[]
      result.conflicts=oldConflicts.filter(c=>c.type!=='Budget'||!c.evidence?.length||!c.evidence.every(verified))
      if(result.conflicts.length<oldConflicts.length&&!facts.some(f=>f.id==='Budget'&&f.kind==='Unclear'))questions=questions.filter(q=>q.id!=='Budget'||q.q!=='The stated budget amounts differ. Which total budget applies?')
      const unresolved=facts.find(f=>f.id==='Budget'&&f.kind==='Unclear')
      questions=questions.flatMap(q=>{
        if(q.id!=='Budget'||!budgetRefinements.some(r=>q.q==='Could you clarify “'+r.evidence.quote+'”?'))return [q]
        return unresolved?[{...q,q:'Could you clarify “'+unresolved.quote.slice(0,100)+'”'+(unresolved.quote.length>100?' (excerpt)':'')+'?'}]:[]
      })
    }
    // Remove obsolete false-positive Store conflict only after every such matched clause was scoped.
    const storageRefinements=a.refinements.filter(r=>r.type==='storage')
    if(storageRefinements.length&&!facts.some(f=>f.id==='Store'&&f.kind==='Unclear')){
      removeQuestions.add('Store')
      // A store-verb conflict is obsolete ONLY if each original evidence
      // span is fully classified as an object-scoped storage policy.
      // Real same-object conflicts remain in scopeIntelligence.issues.
      const oldConflicts=baseline.conflicts||[]
      result.conflicts=oldConflicts.filter(c=>c.type!=='Store'||!c.evidence?.length||
        !c.evidence.every(e=>storageRefinements.some(r=>isIn(e,r.evidence))))
      if(result.conflicts.length<oldConflicts.length&&!result.conflicts.some(c=>c.type==='Store'))clearedLegacyConflicts.add('Store')
    }
    const exportRefinements=a.refinements.filter(r=>r.type==='permission'&&r.policy.action==='export')
    if(exportRefinements.length&&!facts.some(f=>f.id==='Export'&&f.kind==='Unclear')){
      const oldConflicts=result.conflicts||[]
      const fullyScoped=c=>c.type==='Export'&&c.evidence?.length&&c.evidence.every(e=>exportRefinements.some(r=>isIn(e,r.evidence)))
      if(oldConflicts.some(fullyScoped)){
        result.conflicts=oldConflicts.filter(c=>!fullyScoped(c))
        removeQuestions.add('Export')
        if(!result.conflicts.some(c=>c.type==='Export'))clearedLegacyConflicts.add('Export')
      }
    }
    if(a.refinements.some(r=>r.type==='cancellation')){
      const vs=clauses(source).values
      const positive=f=>vs.some(e=>isIn(f,e)&&/^(?:please )?(?:build|create|make|develop|add|implement)\s+(?:an? |the )?(?:booking|reservation)(?:\s+(?:app|system|feature|platform|tool|page))?$/i.test(e.quote))
      const book=facts.filter(f=>f.id==='Booking')
      if(book.length&&book.every(f=>f.kind==='Required'||f.conflict&&positive(f))){
        facts=facts.map(f=>{if(f.id!=='Booking'||!f.conflict)return f;const {conflict,...rest}=f;return {...rest,kind:'Required'}})
        removeQuestions.add('Booking')
      }
    }
    // Restore an explicit build only if *every* classifier conflict span for
    // that target is either an explicit build clause or a recognized release gate.
    // Do not override an actual build prohibition, a conditional request, or Hold.
    const scopedGates=a.refinements.filter(r=>r.type==='scoped-launch-gate')
    // Remove only stale questions tied to this recognized release clause.
    for(const gate of scopedGates)questions=questions.filter(q=>q.id!==gate.target||!q.q.includes('“'+gate.evidence.quote+'”'))
    const approvalFacts=facts.filter(f=>f.id==='Approval dependency'&&f.kind==='Constraint')
    if(scopedGates.length&&approvalFacts.length&&approvalFacts.every(f=>scopedGates.some(g=>isIn(f,g.evidence))))removeQuestions.add('Approval dependency')
    for(const target of new Set(scopedGates.map(r=>r.target))){
      if(heldKeys.has(target))continue
      const gates=scopedGates.filter(r=>r.target===target)
      const oldConflicts=result.conflicts||[]
      const group=oldConflicts.filter(c=>c.type===target)
      const isGate=e=>gates.some(r=>isIn(e,r.evidence))
      const isAffirmative=e=>/^(?:please\s+)?(?:build|create|design|develop|deliver)\b/i.test(e.quote)&&!/(?:\b(?:not|never|maybe|might|if|unless|optional|pending)\b|\bonly after\b|\bsubject to\b)/i.test(e.quote)
      if(group.length&&group.every(c=>c.evidence?.length&&c.evidence.some(isGate)&&c.evidence.every(e=>isGate(e)||isAffirmative(e)))){
        const affirmed=group.flatMap(c=>c.evidence.filter(isAffirmative))
        facts=facts.map(f=>{
          if(f.id!==target||!f.conflict||f.held||!affirmed.some(e=>isIn(f,e)))return f
          const {conflict,...rest}=f;return {...rest,kind:'Required'}
        })
        if(facts.some(f=>f.id===target&&f.kind==='Required')&&!facts.some(f=>f.id===target&&f.conflict)){
          restoredBuilds.add(target)
          removeQuestions.add(target)
          result.conflicts=oldConflicts.filter(c=>c.type!==target)
          clearedLegacyConflicts.add(target)
        }
      }
    }
    const blocked=new Set(a.blockedTasks)
    facts=facts.map(f=>f.kind==='Required'&&blocked.has(f.id)&&f.id!=='Data storage'?{...f,kind:'Unclear',dependency:!f.conflict}:f)
    const tasks=(baseline.tasks||[]).filter(id=>!blocked.has(id)&&facts.some(f=>f.id===id&&f.kind==='Required'))
    for(const id of ['Data storage','Booking','Export',...restoredBuilds])if((id==='Data storage'||!blocked.has(id))&&facts.some(f=>f.id===id&&f.kind==='Required')&&!tasks.includes(id))tasks.push(id)
    questions=questions.filter(q=>!removeQuestions.has(q.id))
    questions.push(...a.questions)
    questions.sort((x,y)=>y.w-x.w||(y.downstreamImpact||0)-(x.downstreamImpact||0))
    result.facts=facts.sort((x,y)=>x.at-y.at)
    result.tasks=tasks
    result.questions=questions
    result.choices=(baseline.choices||[]).filter(k=>k!=='Store'||facts.some(f=>f.id==='Store'))
    for(const f of facts)if(f.id==='Data storage'&&(f.kind==='Required'||f.held)){
      const key=f.id+(f.field?' · '+f.field:'')
      if(!result.choices.includes(key))result.choices.push(key)
    }
    result.semanticGraph=semanticGraph(result.facts,baseline.semanticGraph)
    const originalGraph=baseline.graph||{edges:[],impact:[],cycleNodes:[],blockedTasks:[]}
    // Remove an isolated legacy block only if the conflicting evidence was
    // fully reconciled and no real scoped block or dependency could explain it.
    const graph={...originalGraph,blockedTasks:(originalGraph.blockedTasks||[]).filter(id=>
      !clearedLegacyConflicts.has(id)||blocked.has(id)||(originalGraph.edges||[]).some(e=>e.task===id||e.requires===id)||(originalGraph.cycleNodes||[]).includes(id))}
    result.graph=graph
    const extra=a.edges.filter(e=>!graph.edges?.some(g=>g.task===e.task&&g.requires===e.requires))
    if(extra.length||a.inference.length){
      const combined=new Map((graph.impact||[]).map(e=>[e.prerequisite,{prerequisite:e.prerequisite,affected:[...e.affected]}]))
      for(const i of a.impact){
        if(!combined.has(i.prerequisite))combined.set(i.prerequisite,{prerequisite:i.prerequisite,affected:[]})
        const target=combined.get(i.prerequisite).affected
        for(const item of i.affected)if(!target.some(x=>x.task===item.task))target.push(item)
      }
      const involved=new Set(a.edges.flatMap(e=>[e.task,e.requires]))
      result.graph={...graph,edges:[...(graph.edges||[]),...extra.map(e=>({task:e.task,requires:e.requires,evidence:e.evidence}))],
        impact:[...combined.values()],cycleNodes:[...new Set([...(graph.cycleNodes||[]),...a.cycleNodes])].sort(),
        blockedTasks:[...new Set([...(graph.blockedTasks||[]),...a.blockedTasks.filter(t=>involved.has(t))])].sort()}
      result.inference=[...(baseline.inference||[]),...a.inference.filter(i=>!(baseline.inference||[]).some(x=>x.task===i.task&&x.path.join('|')===i.path.join('|')))]
    }
    return result
  }
  function semanticGraph(facts,previous){
    const nodes=[],edges=[],keys=new Map(),oldNodes=new Map((previous?.nodes||[]).map(n=>[n.id,n]))
    const oldScopes=new Map()
    for(const edge of previous?.edges||[])if(edge.relation==='applies to'&&oldNodes.has(edge.to)){
      const key=edge.at+'\0'+edge.quote
      if(!oldScopes.has(key))oldScopes.set(key,[])
      oldScopes.get(key).push(oldNodes.get(edge.to).label)
    }
    const node=(type,label)=>{
      const key=type+'\0'+label
      if(!keys.has(key)){keys.set(key,'n'+nodes.length);nodes.push({id:keys.get(key),type,label})}
      return keys.get(key)
    }
    facts.forEach((f,i)=>{
      const evidence=node('evidence',String(i)),category=node('category',f.id)
      const base={status:f.kind,at:f.at,quote:f.quote}
      edges.push({from:evidence,to:category,relation:'classifies',...base})
      const labels=new Set([...(oldScopes.get(f.at+'\0'+f.quote)||[]),...(f.field?[f.field]:[]),...(f.policy?.actor?[f.policy.actor]:[])])
      for(const label of labels)edges.push({from:evidence,to:node('scope',label),relation:'applies to',...base})
      if(f.permission){const p=f.permission;edges.push({from:node('actor',p.actor),to:node('resource',p.object),relation:p.mode+' '+p.action,...base})}
      if(f.condition){const c=f.condition;edges.push({from:node('trigger',c.trigger),to:node('action',c.action),relation:'triggers',limit:c.limit,...base})}
    })
    return {nodes,edges}
  }
  return {analyze,reconcile}
})


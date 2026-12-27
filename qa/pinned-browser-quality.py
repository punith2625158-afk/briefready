"""Opt-in release-pinned local browser a11y/performance evidence (no live load)."""
import importlib.metadata,json,math,os,platform,statistics,sys,tempfile,time
from functools import partial
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from pathlib import Path
from threading import Thread
from playwright.sync_api import sync_playwright,expect,TimeoutError as PWTimeout
target=Path(sys.argv[1]).resolve()
pin=sys.argv[2]
axe_path=Path(sys.argv[3])
mode=sys.argv[4] if len(sys.argv)>4 else 'all'
axe_source=axe_path.read_text() if axe_path.is_file() else None
class Local(SimpleHTTPRequestHandler):
 def log_message(self,*args):pass
server=ThreadingHTTPServer(('127.0.0.1',0),partial(Local,directory=str(target/'dist')))
Thread(target=server.serve_forever,daemon=True).start()
url=f'http://127.0.0.1:{server.server_port}/'
simple='Build a website. Add search after login. Add a contact form. Budget ₹50,000.'
conflict='Build a three-page website. Build a five-page website. Add a contact form.'
tags=['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']
AXE_EXPR="""async (tags) => {const r=await window.axe.run(document,{runOnly:{type:'tag',values:tags}});const items=xs=>xs.map(x=>({id:x.id,impact:x.impact,helpUrl:x.helpUrl,nodes:x.nodes.map(n=>({target:n.target,impact:n.impact,summary:n.failureSummary||null}))}));return {version:r.testEngine.version,violations:items(r.violations),incomplete:items(r.incomplete),passedRules:r.passes.length,inapplicableRules:r.inapplicable.length};}"""
def scan(p,width,state):
 result={'width':width,'state':state,'reflow':p.evaluate('document.documentElement.scrollWidth <= innerWidth'),'requestTextboxNamed':p.get_by_role('textbox',name='Client request').count()==1,'statusRegions':p.get_by_role('status').count()}
 if p.locator('#editor').is_visible():
  result['editorRole']=p.locator('#out').aria_snapshot().splitlines()[0][:200]
  result['copyNamed']=p.get_by_role('button',name='Copy section',exact=True).count()==1
  result['nearSaveNamed']=p.get_by_role('button',name='Save editable review',exact=True).count()==1
 if axe_source is None:result['axeUnavailable']='Pinned axe package did not install.'
 else:
  try:
   if not p.evaluate("typeof window.axe==='object'"):
    p.evaluate("() => {"+axe_source+"\n; return window.axe && window.axe.version; }")
   result['axe']=p.evaluate(AXE_EXPR,tags)
  except Exception as e:result['axeUnavailable']=str(e)[:500]
 print('A11Y '+json.dumps(result,ensure_ascii=False),flush=True)
 return result
def generate(p,source):
 p.locator('#raw').fill(source);p.locator('#run').click()
 expect(p.locator('#result')).to_be_visible()
def a11y_states(browser,width,tmp,states):
 context=browser.new_context(viewport={'width':width,'height':850},device_scale_factor=1,accept_downloads=True)
 p=context.new_page();p.on('dialog',lambda d:d.accept())
 errors=[];p.on('pageerror',lambda e:errors.append(str(e)))
 p.goto(url,wait_until='load')
 states.append(scan(p,width,'empty'))
 generate(p,simple);states.append(scan(p,width,'generated'))
 p.reload(wait_until='load');generate(p,conflict);states.append(scan(p,width,'conflict'))
 p.get_by_role('button',name='Resolve page count',exact=True).click()
 p.locator('#reply-text').fill('Make it five pages.')
 p.locator('#preview-reply').click()
 expect(p.locator('#reply-preview')).to_be_visible()
 states.append(scan(p,width,'reply-preview'))
 p.get_by_role('button',name='Accept reply',exact=True).click()
 p.get_by_role('radio',name='Checklist',exact=True).click()
 expect(p.locator('#out')).to_be_visible()
 edited=p.locator('#out').input_value()+'\n[ ] Local accessibility audit addition'
 p.locator('#out').fill(edited)
 states.append(scan(p,width,'edited-checklist'))
 with p.expect_download() as dl:p.get_by_role('button',name='Save editable review',exact=True).click()
 saved=Path(tmp)/f'audit-{width}.json';dl.value.save_as(saved)
 assert json.loads(saved.read_text())['drafts'][2]==edited
 p.reload(wait_until='load')
 p.locator('#load-session').set_input_files(saved)
 expect(p.locator('#result')).to_be_visible()
 p.get_by_role('radio',name='Checklist',exact=True).click()
 expect(p.locator('#out')).to_have_value(edited)
 states.append(scan(p,width,'restored-checklist'))
 print('STATE_CHECK '+json.dumps({'width':width,'restoredEditedDraft':True,'pageErrors':errors}),flush=True)
 context.close()
 return states
def timing(p):
 deadline=time.monotonic()+5
 while time.monotonic()<deadline and not p.evaluate("() => performance.getEntriesByName('first-contentful-paint').length>0"):time.sleep(.02)
 nav=p.evaluate("""() => {const n=performance.getEntriesByType('navigation')[0];const paint=name=>performance.getEntriesByName(name).find(e=>e.entryType==='paint')?.startTime??null;return {responseEnd:n.responseEnd,domContentLoaded:n.domContentLoadedEventEnd,loadEnd:n.loadEventEnd,firstPaint:paint('first-paint'),fcp:paint('first-contentful-paint'),transferSize:n.transferSize,type:n.type};}""")
 p.locator('#raw').fill(conflict)
 p.evaluate("""() => {window.__auditClickMs=null;document.getElementById('run').addEventListener('click',()=>{const t=performance.now();requestAnimationFrame(()=>requestAnimationFrame(()=>{window.__auditClickMs=performance.now()-t}));},{capture:true,once:true});}""")
 p.locator('#run').click()
 expect(p.locator('#result')).to_be_visible()
 deadline=time.monotonic()+5
 while time.monotonic()<deadline and p.evaluate('() => window.__auditClickMs===null'):time.sleep(.02)
 nav['clickToSecondFrame']=p.evaluate('() => window.__auditClickMs')
 assert nav['clickToSecondFrame'] is not None,'interaction frame timestamp missing'
 return nav
def distribution(rows,key):
 vals=sorted(row[key] for row in rows if row.get(key) is not None)
 return {'n':len(vals),'min':round(vals[0],3),'median':round(statistics.median(vals),3),'p95NearestRank':round(vals[math.ceil(.95*len(vals))-1],3),'max':round(vals[-1],3)} if vals else {'n':0}
def perf(browser,width):
 cold,warm=[],[]
 for index in range(6):
  cx=browser.new_context(viewport={'width':width,'height':850},device_scale_factor=1)
  p=cx.new_page();p.on('dialog',lambda d:d.accept())
  p.goto(url,wait_until='load');cold.append(timing(p))
  p.reload(wait_until='load');warm.append(timing(p))
  cx.close()
 result={'width':width,'cold':cold,'warm':warm,'distributions':{g:{k:distribution(rows,k) for k in ('responseEnd','domContentLoaded','loadEnd','firstPaint','fcp','clickToSecondFrame')} for g,rows in (('cold',cold),('warm',warm))}}
 print('PERF '+json.dumps(result),flush=True)
 return result
with tempfile.TemporaryDirectory() as tmp,sync_playwright() as w:
 b=w.chromium.launch()
 print('ENV '+json.dumps({'pin':pin,'browser':b.version,'playwright':importlib.metadata.version('playwright'),'python':platform.python_version(),'platform':platform.platform(),'cpuCount':os.cpu_count(),'axeRequested':'4.10.3','origin':'loopback static server; ordinary browser context; axe evaluated only during scan states'}),flush=True)
 all_states=[];all_perf=[]
 for width in (360,1280):
  if mode!='perf-only':
   try:a11y_states(b,width,tmp,all_states)
   except Exception as e:print('STATE_ERROR '+json.dumps({'width':width,'error':str(e)[:500]}),flush=True)
  try:all_perf.append(perf(b,width))
  except Exception as e:print('PERF_ERROR '+json.dumps({'width':width,'error':str(e)[:500]}),flush=True)
 b.close()
 scanned=[s for s in all_states if 'axe' in s]
 print('SUMMARY '+json.dumps({'pin':pin,'statesCompleted':len(all_states),'statesExpected':0 if mode=='perf-only' else 12,'axeScans':len(scanned),'axeViolationsRuleInstances':sum(len(s['axe']['violations']) for s in scanned),'axeViolationNodeInstances':sum(len(v['nodes']) for s in scanned for v in s['axe']['violations']),'axeIncompleteRuleInstances':sum(len(s['axe']['incomplete']) for s in scanned),'perfViewports':len(all_perf),'perfExpectedViewports':2,'navigationSamples':sum(len(p['cold'])+len(p['warm']) for p in all_perf)},ensure_ascii=False),flush=True)
server.shutdown()

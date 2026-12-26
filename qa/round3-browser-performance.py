import json, sys, tempfile
from pathlib import Path
from threading import Thread
from functools import partial
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from playwright.sync_api import sync_playwright
class Quiet(SimpleHTTPRequestHandler):
 def log_message(self,*args): pass
def serve(folder):
 s=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=folder));Thread(target=s.serve_forever,daemon=True).start()
 return 'http://127.0.0.1:'+str(s.server_port)
paths={'round2':str(Path(sys.argv[1])/'dist'),'round3':'dist'}
sources=[x[1] for file in ('scenarios.json','scope-cases.json','novel-cases.json') for x in json.loads((Path('qa')/file).read_text())]
with sync_playwright() as w:
 b=w.chromium.launch()
 result={}
 for name,folder in paths.items():
  url=serve(folder);ctx=b.new_context();page=ctx.new_page();page.goto(url)
  def measure(s):
   # Synchronous generation + DOM update, excluding network load and navigation.
   return page.evaluate("""s=>{const raw=document.querySelector('#raw'),run=document.querySelector('#run');if(raw.readOnly)run.click();raw.value=s;raw.dispatchEvent(new Event('input'));const t=performance.now();run.click();if(document.querySelector('#result').hidden)throw Error(document.querySelector('#msg').textContent);return performance.now()-t}""",s)
  for s in sources: measure(s)
  samples=sorted(measure(s) for _ in range(3) for s in sources)
  def p(q): return round(samples[max(0,int(len(samples)*q+.999)-1)],3)
  result[name]={'samples':len(samples),'p50_ms':p(.5),'p95_ms':p(.95),'max_ms':p(1)}
  ctx.close()
 b.close()
print(json.dumps({'note':'Chromium warmed synchronous UI generation plus DOM update, identical 90 development requests, 3 repetitions; excludes network, paint and user input.',**result}))

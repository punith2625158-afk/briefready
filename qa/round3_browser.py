import os, tempfile, json, time
from pathlib import Path
from playwright.sync_api import sync_playwright, expect
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from threading import Thread
from functools import partial
class Quiet(SimpleHTTPRequestHandler):
 def log_message(self,*args): pass
server=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory='dist'))
Thread(target=server.serve_forever,daemon=True).start()
url=os.environ.get('BRIEFREADY_TEST_URL',f'http://127.0.0.1:{server.server_port}').rstrip('/')
source='Build a three-page website. Build a five-page website. Add a contact form.'
with sync_playwright() as w, tempfile.TemporaryDirectory() as temp:
 for engine in (w.chromium,w.webkit):
  b=engine.launch()
  for width in (360,1280):
   c=b.new_context(viewport={'width':width,'height':850},accept_downloads=True)
   p=c.new_page();errors=[];traffic=[]
   p.on('pageerror',lambda e:errors.append(str(e)))
   p.on('request',lambda r:traffic.append((r.method,r.url,r.post_data)))
   # Simulate storage unavailable; explicit download/restore must still work.
   p.add_init_script("Object.defineProperty(window,'localStorage',{get(){throw new Error('blocked storage')}});Object.defineProperty(window,'sessionStorage',{get(){throw new Error('blocked storage')}})")
   p.goto(url);p.locator('#run').click()
   expect(p.locator('#msg')).to_contain_text('Enter a project request')
   p.locator('#raw').fill(source);p.locator('#run').focus();p.keyboard.press('Enter')
   expect(p.locator('#facts')).to_contain_text('Page counts')
   p.get_by_role('radio',name='Checklist',exact=True).click()
   before=p.locator('#out').input_value()
   assert '[ ] Build the website' not in before and '[ ] Implement the contact form' in before,before
   p.locator('#client-workflow summary').first.click()
   p.locator('#reply-text').fill('Make it five pages.')
   p.locator('#reply-mode').select_option('pages');p.locator('#preview-reply').click()
   expect(p.locator('#reply-preview')).to_contain_text('Before:')
   expect(p.locator('#reply-preview')).to_contain_text('After:')
   assert p.locator('#out').input_value()==before
   p.get_by_role('button',name='Accept reply',exact=True).click()
   expect(p.locator('#reply-error')).to_contain_text('Reply accepted')
   expect(p.locator('#raw')).to_have_value(source)
   p.get_by_role('radio',name='Checklist',exact=True).click()
   after=p.locator('#out').input_value()
   assert '[ ] Build the website (five pages)' in after,after
   p.get_by_role('radio',name='Findings',exact=True).click()
   p.get_by_role('button',name='Pages · Constraint',exact=False).first.click()
   expect(p.locator('#evidence-location')).to_contain_text('reply-1')
   p.locator('#reply-text').fill('Make it five pages.');p.locator('#preview-reply').click()
   expect(p.locator('#reply-error')).to_contain_text('already')
   p.locator('#reply-text').fill('We will supply the copy and images.')
   # Link answer to current eligible question, then undo independently.
   p.locator('#reply-question').select_option('Content owner')
   p.locator('#preview-reply').click();p.get_by_role('button',name='Accept reply',exact=True).click()
   assert 'Content owner' not in p.locator('#reply-question option').evaluate_all('(xs)=>xs.map(x=>x.value)')
   p.locator('#undo-reply').click()
   assert 'Content owner' in p.locator('#reply-question option').evaluate_all('(xs)=>xs.map(x=>x.value)')
   p.locator('#reply-text').fill('Maybe add a blog.')
   p.locator('#preview-reply').click();p.get_by_role('button',name='Reject reply',exact=True).click()
   p.locator('#reply-history summary').click()
   expect(p.locator('#reply-history-list')).to_contain_text('rejected')
   expect(p.locator('#reply-history-list')).to_contain_text('undone')
   with p.expect_download() as event:p.locator('#save-session').click()
   saved=Path(temp)/f'{engine.name}-{width}.json';event.value.save_as(saved)
   assert json.loads(saved.read_text())['session']['original']==source
   p.reload();expect(p.locator('#raw')).to_have_value('')
   p.locator('#load-session').set_input_files(saved)
   expect(p.locator('#raw')).to_have_value(source)
   p.get_by_role('radio',name='Checklist',exact=True).click()
   assert '[ ] Build the website (five pages)' in p.locator('#out').input_value()
   p.locator('#client-workflow summary').first.click() if not p.locator('#client-workflow').evaluate('(e)=>e.open') else None
   p.locator('#undo-reply').click()
   p.get_by_role('radio',name='Checklist',exact=True).click()
   assert '[ ] Build the website' not in p.locator('#out').input_value()
   with p.expect_download() as event:p.locator('#download').click()
   exported=Path(temp)/'export.txt';event.value.save_as(exported)
   content=exported.read_text();assert source in content and 'reply-1' in content and 'undone' in content
   bad=Path(temp)/'bad.json';bad.write_text('{"format":"briefready-review-v1"}')
   p.locator('#load-session').set_input_files(bad);expect(p.locator('#status')).to_contain_text('Invalid')
   assert p.locator('#raw').input_value()==source
   assert p.evaluate('document.documentElement.scrollWidth <= window.innerWidth')
   assert not errors,errors
   assert all(m=='GET' and u.startswith(url+'/') and body is None for m,u,body in traffic),traffic
   c.close()
   print(f'PASS {engine.name} {width}px: conflict, preview, accept, source, answer, duplicate, reject, undo, save/restore, invalid import, export, blocked storage, local traffic')
  b.close()

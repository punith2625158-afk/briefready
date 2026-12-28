from pathlib import Path
from threading import Thread
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from functools import partial
import re
from playwright.sync_api import sync_playwright, expect
ROOT=Path(__file__).resolve().parents[3]
OUT=Path(__file__).resolve().parent
server=ThreadingHTTPServer(('127.0.0.1',0),partial(SimpleHTTPRequestHandler,directory=str(ROOT/'dist')))
Thread(target=server.serve_forever,daemon=True).start()
url=f'http://127.0.0.1:{server.server_port}'
source='Build a three-page website. Build a five-page website. Add a contact form.'
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=__import__('os').environ.get('CHROMIUM_PATH','/usr/bin/chromium'),args=['--no-sandbox','--disable-dev-shm-usage'])
 errors=[]
 def page(width,height):
  c=b.new_context(viewport={'width':width,'height':height},device_scale_factor=1)
  q=c.new_page();q.on('pageerror',lambda e:errors.append(str(e)))
  assert q.goto(url).ok
  return q
 def request(q,s):
  q.locator('#raw').fill(s);q.locator('#run').click()
 def snap(q,name):
  q.screenshot(path=str(OUT/name),animations='disabled')
  assert q.evaluate('document.documentElement.scrollWidth <= innerWidth')
 q=page(1280,900);request(q,source)
 expect(q.get_by_role('button',name='Resolve page count',exact=True)).to_be_visible()
 q.locator('.first-action').scroll_into_view_if_needed();snap(q,'desktop.png')
 q.get_by_role('button',name='Resolve page count',exact=True).click()
 q.locator('#reply-text').fill('Make it five pages.')
 q.get_by_role('button',name='Preview changes',exact=True).click()
 expect(q.locator('#reply-preview')).to_contain_text('Which 5 pages')
 q.locator('#reply-preview').scroll_into_view_if_needed();snap(q,'preview.png')
 q=page(390,844);request(q,source)
 q.locator('.first-action').scroll_into_view_if_needed();snap(q,'mobile.png')
 q=page(1280,900);q.locator('#quick-launch-demo').click()
 q.get_by_role('radio',name='Brief',exact=True).click()
 expect(q.locator('#output-evidence')).not_to_have_attribute('open','')
 q.locator('#out').scroll_into_view_if_needed();snap(q,'concise.png')
 q=page(1280,900);request(q,'Build a dashboard. Dashboard owner: Alice. Dashboard acceptance: display at least 20 rows.')
 group=q.locator('details.workflow-deliverables').filter(has=q.locator('summary',has_text=re.compile(r'^Dashboard ·')))
 group.locator(':scope > summary').click()
 planner=group.locator('details').filter(has=q.locator('summary',has_text='Acceptance test planner'))
 planner.locator(':scope > summary').click()
 row=planner.locator('.readiness-row').filter(has_text='Expected:')
 row.get_by_label('Observed result',exact=True).fill('19')
 row.get_by_label('Supporting evidence or observation',exact=True).fill('Example observation entered by tester')
 row.get_by_role('button',name='Record observation',exact=True).click()
 expect(row.get_by_role('status')).to_contain_text('outside numerical threshold')
 row.scroll_into_view_if_needed();snap(q,'planner.png')
 assert not errors,errors
 b.close()
print('5/5 actual browser captures and asserted states passed')

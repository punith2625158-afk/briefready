from playwright.sync_api import sync_playwright
import os
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from threading import Thread
from functools import partial
class Quiet(SimpleHTTPRequestHandler):
 def log_message(self,*args): pass
s=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory='dist'))
Thread(target=s.serve_forever,daemon=True).start()
url=f'http://127.0.0.1:{s.server_port}'
cases=[
('Build a website. Store a session cookie for every visitor.',None),
('Build a site. We do not yet know whether the client needs search.','search'),
('Build a booking app. Only staff may create bookings. Customers must be able to create their own bookings.','Booking creation permissions conflict'),
('Build a dashboard. Reports must show at least 20 rows and at most 10 rows.','row count limits'),
('Build a dashboard. Dashboard response time must be below 500 ms. Dashboard response time must be at least 1 second.','response time limits'),
('Build a dashboard. No data may leave the device. Send all analytics data to our cloud.','Local-only data conflicts with cloud transmission'),
('Build an app. It must work offline. All user actions must require an active network connection.','offline operation conflicts'),
('Build a mobile app. All records should be kept for no more than 30 days. Retain records for 90 days.','Retention and deletion deadlines overlap'),
('Build a website. Design is approved but launch approval is still pending.','Release approval is outstanding'),
('Build a dashboard. Access must be limited to managers. Allow all staff to access the dashboard.','Dashboard access permissions conflict')]
with sync_playwright() as w:
 b=w.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'),args=['--no-sandbox'])
 for width in [360,1280]:
  for idx,(source,expected) in enumerate(cases,1):
   p=b.new_page(viewport={'width':width,'height':850}); errors=[];p.on('pageerror',lambda e:errors.append(str(e)))
   p.goto(url);p.locator('#raw').fill(source);p.locator('#run').click()
   p.get_by_role('radio',name='Brief',exact=True).click()
   p.locator('#output-evidence summary').click()
   text=p.locator('#detailed-output').input_value()
   if expected: assert expected.lower() in text.lower(),(idx,expected,text)
   else: assert 'Build the online store' not in text,(idx,text)
   assert not errors,errors
   assert p.evaluate('document.documentElement.scrollWidth <= innerWidth')
   p.close();print(f'PASS {width}px D{idx}',flush=True)
 b.close();s.shutdown()

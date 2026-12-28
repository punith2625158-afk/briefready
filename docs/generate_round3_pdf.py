from reportlab.pdfgen import canvas
from reportlab.lib.pagesizes import A4
from reportlab.lib import colors
from reportlab.lib.styles import ParagraphStyle
from reportlab.platypus import Paragraph
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.lib.utils import ImageReader
from PIL import Image
from pathlib import Path
from xml.sax.saxutils import escape
import os,sys,argparse,io
parser=argparse.ArgumentParser(description='Regenerate the version-pinned Round 3 product report. Requires reportlab, Pillow and Inter fonts.')
parser.add_argument('--screenshots-dir',type=Path,default=Path(__file__).resolve().parent/'evidence'/'0d6aa6b')
parser.add_argument('--output',type=Path,required=True,help='Explicit output path; use a temporary file for reproduction checks')
parser.add_argument('--font-dir',type=Path,default=Path(os.environ.get('BRIEFREADY_FONT_DIR','/usr/share/fonts/truetype/artifacts/inter')))
parser.add_argument('--draft',action='store_true',help=argparse.SUPPRESS)
args=parser.parse_args()
root=args.screenshots_dir
out=args.output
font=str(args.font_dir)+'/'
pdfmetrics.registerFont(TTFont('Inter',font+'Inter_400Regular.ttf'))
pdfmetrics.registerFont(TTFont('InterB',font+'Inter_700Bold.ttf'))
pdfmetrics.registerFontFamily('Inter',normal='Inter',bold='InterB',italic='Inter',boldItalic='InterB')
W,H=A4; M=42; CW=W-2*M
ink=colors.HexColor('#181D2D'); muted=colors.HexColor('#50566A'); violet=colors.HexColor('#155A6D'); light=colors.HexColor('#EAF4F5'); line=colors.HexColor('#DADDEA'); pale=colors.HexColor('#F5F6F9'); green=colors.HexColor('#176B54')
repo='https://github.com/punith2625158-afk/briefready'; web='https://briefready-team-lion.vercel.app/'; sha='0d6aa6b513adf35a5011be386d6451b58d6ad6b6'
replay=repo+'/blob/70f2e36b60d3e6123c722cf84b1e0a2e805f383f/qa/cross-industry-05c436c/replay-28d4c16/README.md'
c=canvas.Canvas(str(out),pagesize=A4,pageCompression=1)
c.setTitle('BriefReady | CodeUnited India 2026 Round 3 product report')
c.setAuthor('Team Lion — Purushothaman R')
c.setSubject('Product guide, verified release evidence, architecture and roadmap')
c.setCreator('Team Lion — AI-assisted technical documentation')
# Title, author and subject metadata are embedded.
def txt(x,y,s,size=11,bold=False,col=ink):
 c.setFillColor(col);c.setFont('InterB' if bold else 'Inter',size);c.drawString(x,H-y-size,s)
def rect(x,y,w,h,fill=pale,stroke=None,r=9):
 c.setFillColor(fill)
 if stroke: c.setStrokeColor(stroke)
 c.roundRect(x,H-y-h,w,h,r,fill=1,stroke=bool(stroke))
def rule(x,y,w,color=line):
 c.setStrokeColor(color);c.setLineWidth(.8);c.line(x,H-y,x+w,H-y)
def para(x,y,s,w=CW,size=11.2,leading=16,col=ink,bold=False,limit=785):
 style=ParagraphStyle('p',fontName='InterB' if bold else 'Inter',fontSize=size,leading=leading,textColor=col,spaceAfter=0,allowWidows=0,allowOrphans=0)
 p=Paragraph(s,style); _,height=p.wrap(w,H)
 if y+height>limit: raise RuntimeError(f'Page {c.getPageNumber()} overflow {y+height:.1f}: {s[:80]}')
 p.drawOn(c,x,H-y-height);return y+height
def link(label,url): return f'<link href="{escape(url)}" color="#155A6D"><u>{escape(label)}</u></link>'
def line_link(x,y,label,url,size=10.1):
 return para(x,y,link(label,url),size=size,leading=14,col=violet)
def title(y,s,subtitle=None):
 y=para(M,y,s,size=25,leading=31,bold=True)
 return para(M,y+8,subtitle,size=11.5,leading=16,col=muted)+16 if subtitle else y+16
def start(section,heading):
 n=c.getPageNumber()
 c.bookmarkPage(f'p{n}');c.addOutlineEntry(heading,f'p{n}',level=0,closed=False)
 txt(M,26,'BRIEFREADY',12,True,violet);txt(M+99,28,'TEAM LION  /  CODEUNITED INDIA 2026',9.2,True,muted)
 rule(M,54,CW)
 txt(M,68,section.upper(),9.4,True,violet)
 return 90
def finish():
 rule(M,801,CW)
 txt(M,810,'Round 3  |  28 Dec 2026  |  Versioned evidence',8.5,False,muted)
 c.setFont('InterB',8.5);c.setFillColor(muted);c.drawRightString(W-M,H-822,f'{c.getPageNumber()} / 10')
 c.showPage()
def bullet(y,label,body,w=CW):
 txt(M,y+2,'•',11,True,violet)
 return para(M+19,y,f'<b>{label}</b> {body}',w-19,size=11.2,leading=15.5)+11
def card(x,y,w,h,kicker,head,body):
 rect(x,y,w,h,light)
 txt(x+15,y+12,kicker,9.5,True,violet)
 ty=para(x+15,y+30,head,w-30,size=16,leading=20,bold=True)
 end=para(x+15,ty+7,body,w-30,size=10.7,leading=14.5,col=muted,limit=y+h-10)
 return end
def shot(name,x,y,w,max_h,allow_missing=False):
 paths=[root/name]
 path=next((p for p in paths if p.exists()),None)
 if path is None:
  if not allow_missing: raise FileNotFoundError(name)
  rect(x,y,w,max_h,pale,line)
  para(x+8,y+8,'DRAFT — screenshot insertion pending',w-16,size=11,leading=14,col=muted)
  return max_h
 im=Image.open(path).convert('RGB');iw,ih=im.size
 scale=min(w/iw,max_h/ih);dw,dh=iw*scale,ih*scale
 # Preserve actual aspect ratio; JPEG encoding only, no edits.
 jpg=io.BytesIO();im.save(jpg,format='JPEG',quality=88,optimize=True);jpg.seek(0)
 rect(x,y,dw,dh,colors.white,line,4)
 c.drawImage(ImageReader(jpg),x,H-y-dh,width=dw,height=dh,mask='auto')
 return dh
draft=args.draft
# Page 1
y=start('Product summary','01 Product summary')
y=para(M,105,'Resolve client scope<br/>before work begins.',size=33,leading=39,bold=True)+17
y=para(M,y,'BriefReady turns a vague English client request into a reviewed, editable project brief — with exact evidence, unresolved questions, dependencies and readiness checks.',size=13,leading=19,col=muted)+21
txt(M,y,'Purushothaman R  •  Solo finalist  •  Round 3: The Finish',10.5,True);y+=31
rect(M,y,CW,76,light)
txt(M+14,y+12,'OPEN AND TRY',9.5,True,violet)
para(M+14,y+29,link('briefready-team-lion.vercel.app',web),CW-28,size=16,leading=20,bold=True)
txt(M+14,y+53,'No account, model key or setup needed.',10.2,False,muted);y+=92
para(M,y,link('Public source repository',repo)+'   ·   '+link('Original Round 2 report',repo+'/blob/main/docs/BriefReady_Round2.pdf')+'   ·   '+link('Current release evidence',repo+'/blob/main/docs/ROUND3_CURRENT.md'),size=11,leading=15);y+=34
boxw=(CW-18)/3
for i,(n,v,lbl) in enumerate([('01','2,194/2,194','Node regression entries'),('02','5/5','Exact release gates'),('03','Local','Browser-side analysis')]):
 x=M+i*(boxw+9);rect(x,y,boxw,81,pale);txt(x+11,y+10,n,9,True,violet);txt(x+11,y+28,v,17,True);para(x+11,y+51,lbl,boxw-22,size=9.4,leading=12,col=muted,limit=y+78)
y+=104
y=para(M,y,'The outcome',size=18,leading=22,bold=True)+8
y=para(M,y,'A freelancer can distinguish confirmed commitments from uncertain scope before quoting or beginning implementation. Client replies are reviewed, not silently accepted; unresolved dependencies remain visible.',size=11.5,leading=16.5)+16
para(M,y,'<b>Release snapshot:</b> '+link('f4445f7 source',repo+'/commit/f4445f7ee9ac523d03d3a0730101fe44551120e7')+' passed all five release gates; see page 10. The illustrated workflow and page 8 measurements remain pinned to 0d6aa6b. Competition window: 26 Dec 23:59 to 29 Dec 23:59 IST.',size=10.5,leading=14.5,col=muted)
finish()
# Page 2
y=start('Judge guide','02 Judge guide — review')
y=title(y,'Try the core workflow','Use this request or paste unfamiliar wording. Test a genuine contradiction, not a scripted result.')
rect(M,y,CW,54,light);para(M+14,y+10,'Build a three-page website. Build a five-page website. Add a contact form.',CW-28,size=13,leading=17,bold=True,limit=y+51);y+=68
h=shot('desktop.png',M,y,CW,360,draft);y+=h+6
y=para(M,y,'<b>Figure 1.</b> Actual desktop review of the fictional request, captured in Chromium at 1280 × 900 from runtime 0d6aa6b. The conflicting page counts hold Website; Contact form stays independent. '+link('Capture evidence',repo+'/blob/main/docs/evidence/0d6aa6b/README.md')+'.',size=9.7,leading=13.1,col=muted)+14
y=bullet(y,'1. Review request.', 'Inspect the confirmed scope, held work and exact supporting quotations.')
y=bullet(y,'2. Resolve page count.', 'Enter “Make it five pages.” Choose Replace previous page count and Preview changes.')
y=bullet(y,'3. Review before accepting.', 'The original stays intact; the proposed result is displayed separately.')
finish()
# Page 3
y=start('Judge guide','03 Judge guide — resolve and share')
y=title(y,'Resolve, then export','The reviewer controls when a new client decision becomes part of the brief.')
mobilew=190; rx=M+mobilew+18
h=shot('mobile.png',M,y,mobilew,398,draft)
para(M,y+h+6,'<b>Figure 2.</b> Actual mobile review, 390 × 844 Chromium viewport; same source and fictional request.',mobilew,size=9.4,leading=12.5,col=muted)
rh=shot('preview.png',rx,y,CW-mobilew-18,221,draft)
ry=para(rx,y+rh+6,'<b>Figure 3.</b> Actual desktop preview of the proposed count change; runtime 0d6aa6b.',CW-mobilew-18,size=9.4,leading=12.7,col=muted)+14
ry=para(rx,ry,'<b>Accept only after inspecting the changes.</b> Then answer the next eligible question with the real five page names. Undo the last accepted reply to reopen that decision.',CW-mobilew-18,size=11,leading=15)+10
ry=para(rx,ry,'<b>Share carefully.</b> Edit a section, copy the selected content, or save the full review. The editable JSON can be restored later; copied text cannot restore a workspace.',CW-mobilew-18,size=11,leading=15)
y=max(y+h+47,ry)+17
rect(M,y,CW,78,light)
para(M+13,y+12,'<b>Privacy note:</b> Full review exports may include rejected and undone replies and archived drafts. Check the content before sharing. JSON exports are not encrypted and redaction is best-effort.',CW-26,size=11.2,leading=15.6,limit=y+73)
finish()
# Page 4
y=start('Client-ready output','04 Concise output, detailed evidence')
y=title(y,'Less reading, same decisions','Default briefs emphasize confirmed work, blockers and the next decisions. Supporting evidence stays available.')
h=shot('concise.png',M,y,CW,315,draft);y+=h+6
y=para(M,y,'<b>Figure 4.</b> Actual Chromium capture of the concise release-blocker brief with detailed evidence collapsed; runtime 0d6aa6b. '+link('Capture evidence',repo+'/blob/main/docs/evidence/0d6aa6b/README.md')+'.',size=9.7,leading=13.1,col=muted)+13
rect(M,y,CW,92,light)
txt(M+14,y+11,'78% fewer brief words',20,True,violet);txt(M+14,y+38,'50% fewer checklist words',14,True)
para(M+14,y+60,'1,030 disclosed development requests: 406,388 → 89,521 brief words; 74,159 → 36,809 checklist words.',CW-28,size=10.5,leading=14,limit=y+89)
y+=106
y=bullet(y,'No removed actionable tasks.', 'All 1,030 actionable checklist line sets and full question lists are unchanged; all 414 critical questions stay visible in concise briefs.')
y=bullet(y,'Detail remains available.', 'Expand and copy the detailed evidence when needed. Edit the brief and checklist, copy the latest changes, or save the full editable history.')
para(M,y,'Automated comparison of the full and compact projections on b49b527. No independent human time savings or general semantic accuracy claim.',size=10.1,leading=13.9,col=muted)
finish()
# Page 5
y=start('Delivered features','05 Round 2 commitments')
y=title(y,'The three promised improvements','Exact short titles below come from page 4 of the repository’s Round 2 report.')
for num,name,long,body in [
 ('01','Client replies and approval','Interactive Client Clarification & Requirement Resolution Engine','A client reply is retained independently with exact evidence. Preview additions or explicit replacements, accept/reject, inspect history and undo. Stale previews and duplicates are refused.'),
 ('02','Cross-requirement conflict review','Requirement Dependency & Scope Conflict Intelligence','Detect scoped numerical, date, permission and checkout contradictions, multi-party approval prerequisites, restricted data export, calendar buffers, offline/API conflicts and dependency cycles. Keep unrelated work actionable; compare changes without silently replacing scope.'),
 ('03','Readiness by deliverable','Explainable Brief Readiness & Acceptance Validation System','Check explicit scope, mapped acceptance wording, testability, delivery accountability and prerequisites. Detect contradictory acceptance bounds. Propose evidence-linked acceptance checks, compare supported measurements and retain user-recorded observations. Limited analyses withhold coverage.')]:
 rect(M,y,CW,142,pale)
 txt(M+14,y+12,num,11,True,violet);txt(M+46,y+12,name,16,True)
 yy=para(M+14,y+37,long,CW-28,size=10.1,leading=13.5,col=violet,bold=True)+7
 para(M+14,yy,body,CW-28,size=11.2,leading=15.5,limit=y+132)
 y+=155
y=para(M,y,'<b>Additional completed functionality:</b> editable brief/checklist/questions, risk-first clarification ranking, manual holds, exact source navigation, commercial stage readiness, user-entered estimate comparison, validated save/restore, text/print/copy, opt-in best-effort redaction and fingerprint, responsive keyboard-accessible review.',size=10.9,leading=15.1)
finish()
# Page 6
y=start('Delivery verification','06 Evidence-linked acceptance verification')
y=title(y,'Make acceptance testable','A proposed verification plan helps reviewers distinguish a requirement from an observed result.')
rect(M,y,CW,58,light)
para(M+13,y+8,'Build a dashboard. Dashboard owner: Alice. Dashboard acceptance: display at least 20 rows.',CW-26,size=12,leading=16,bold=True,limit=y+55)
y+=72
h=shot('planner.png',M,y,CW,326,draft);y+=h+6
y=para(M,y,'<b>Figure 5.</b> Actual Chromium capture of the 0d6aa6b planner. The fictional observation of 19 rows fails the stated minimum of 20. It is user-recorded, not proof of delivered software.',size=9.7,leading=13.1,col=muted)+13
y=bullet(y,'Check the boundary.', 'Open Dashboard in Implementation readiness, expand Acceptance test planner and record 19 with an observation; then record 20. The threshold result changes.')
y=bullet(y,'Preserve the evidence.', 'Restore the review safely. Invalid observations are rejected; saving guides the reviewer to record or discard unfinished inputs.')
y=bullet(y,'Review changes safely.', 'Review a change to at least 30 rows. The old observation stays historical, never a current test result.')
finish()
# Page 7
y=start('Technical architecture','07 Technical architecture')
y=title(y,'Local processing, traceable decisions','Plain HTML / CSS / JavaScript • Vercel static hosting • Node and Playwright test suites')
# flow diagram, 2 cols x3
cols=[M,M+CW/2+8]; bw=CW/2-8; bh=65; gap=16
boxes=[
 (cols[0],y,'01 Input','Immutable original and client reply'),
 (cols[1],y,'02 Extract','Rules, scoped facts and exact spans'),
 (cols[1],y+bh+gap,'03 Reconcile','Contradictions, explicit dependency graph'),
 (cols[0],y+bh+gap,'04 Assess','Five checks, blockers and questions'),
 (cols[0],y+2*(bh+gap),'05 Review','Preview, validated ledger, undo'),
 (cols[1],y+2*(bh+gap),'06 Handoff','Editable brief and explicit exports')
]
for x,yy,hdr,desc in boxes:
 rect(x,yy,bw,bh,light);txt(x+11,yy+9,hdr,12.5,True,violet);para(x+11,yy+27,desc,bw-22,size=10.4,leading=13,col=muted,limit=yy+bh-3)
def arrow(x1,y1,x2,y2):
 c.setStrokeColor(violet);c.setLineWidth(1.4);c.line(x1,H-y1,x2,H-y2)
 import math
 angle=math.atan2(y2-y1,x2-x1);d=5
 p=c.beginPath();p.moveTo(x2,H-y2);p.lineTo(x2-d*math.cos(angle-.45),H-(y2-d*math.sin(angle-.45)));p.lineTo(x2-d*math.cos(angle+.45),H-(y2-d*math.sin(angle+.45)));p.close()
 c.setFillColor(violet);c.drawPath(p,fill=1,stroke=0)
arrow(cols[0]+bw,y+bh/2,cols[1],y+bh/2);arrow(cols[1]+bw/2,y+bh,cols[1]+bw/2,y+bh+gap);arrow(cols[1],y+bh+gap+bh/2,cols[0]+bw,y+bh+gap+bh/2);arrow(cols[0]+bw/2,y+2*bh+gap,cols[0]+bw/2,y+2*(bh+gap));arrow(cols[0]+bw,y+2*(bh+gap)+bh/2,cols[1],y+2*(bh+gap)+bh/2)
y+=3*bh+2*gap+15
y=para(M,y,'Accepted replies re-enter extraction and reconciliation using the updated effective source; the original request remains unchanged.',size=10.4,leading=14,col=muted)+12
for lab,body in [('review.js','Deterministic extraction; scoped facts and source spans.'),('scope-intelligence.js / integrated-review.js','Conflict and graph reasoning; validate exact source offsets.'),('readiness.js / requirement-state.js','Evidence-backed checks, lifecycle and change comparison.'),('workflow.js / drafts.js','Revision ledger, validated preview/replay and editable exports.'),('acceptance-planner.js','Bounded checks, exact numeric comparisons, validated observation restore.'),('index.html / app.js / app.css / vercel.json','Responsive interface, explicit recovery and static security headers.')]:
 yy=para(M,y,f'<b>{lab}</b> — {body}',size=10.8,leading=14.6);y=yy+7
y+=5
rect(M,y,CW,79,pale)
para(M+13,y+12,'<b>Security boundaries:</b> no client text leaves the app for analysis. CSP disallows outbound app connections. Untrusted text is rendered as text. Imports, reply history and generated drafts have size/replay guards. Explicit files remain unencrypted.',CW-26,size=10.8,leading=15,limit=y+75)
finish()
# Page 8
y=start('Verification','08 Testing and measured evidence')
y=title(y,'Earlier release qualification','Exact source runtime 0d6aa6b; the latest qualification is on page 10. Counts are not additive.')
rect(M,y,CW,79,light)
txt(M+14,y+10,'2,143 / 2,143',24,True,violet);para(M+14,y+43,'Node regression entries<br/>0 failures • 0 skipped',220,size=10.5,leading=14,limit=y+76)
para(M+262,y+10,'<b>5/5 exact release gates passed</b><br/>'+link('Logic / browsers',repo+'/actions/runs/52294436150')+' · '+link('Security',repo+'/actions/runs/52294436130')+'<br/>'+link('Byte parity',repo+'/actions/runs/52294436165')+' · '+link('Public journey',repo+'/actions/runs/52294436183')+'<br/>'+link('Planner and docs',repo+'/actions/runs/52294436084'),CW-276,size=10.2,leading=14,col=muted,limit=y+74)
y+=96
y=para(M,y,'Browser validation on 0d6aa6b',size=15.5,leading=20,bold=True)+5
y=para(M,y,'Chromium and WebKit at 360 and 1280 px: review, scope resolution, planner observations, invalid imports, recovery of unfinished inputs, and history. Public and local browser runs passed. Fresh audit: ten previously failing scenarios now pass; 42 focused tests (included in the Node total), 10,000 generated checks and 20 additional Chromium desktop/mobile journeys passed. Repairs cover false scope, permissions, privacy, offline rules, numeric limits, retention and release approval.',size=10.6,leading=14.5)+11
y=para(M,y,'Historical disclosed development replay',size=15.5,leading=20,bold=True)+9
metrics=[('Targeted states','2,042 / 2,098','2,098 / 2,098'),('Expected blocker hits','408 / 410','410 / 410')]
for label,old,new in metrics:
 rect(M,y,CW,49,pale);txt(M+12,y+9,label,10.5,True);txt(M+12,y+27,old,10.6,False,muted);txt(M+182,y+24,'→',16,True,violet);txt(M+206,y+23,new,15,True,green);y+=58
y=para(M,y,'Exact 87a7318 → b49b527 comparison: 30 authored briefs and 1,000 generated variants. Extra blocker labels 54 → 0; all 13,693 references exact; no execution errors or new targeted regressions. '+link('Reproducible replay and limits',repo+'/blob/main/docs/ROUND3_CURRENT.md')+'. Disclosed development cases, not independently annotated truth or general accuracy.',size=10.8,leading=14.7)+16
y=para(M,y,'Other historical evidence',size=15.5,leading=20,bold=True)+8
y=bullet(y,'10 million generated property checks.', 'Historical fbd319e, 20 shards, no failures. Not 10 million unique briefs or real user journeys. '+link('Audit record',repo+'/blob/30d34b154797c29bad41d46c18ae8510b361f77c/qa/GENERATED_10M_RESULTS.md'))
y=bullet(y,'Automated accessibility and timing.', 'Historical 6052725: 12 axe states, zero detected violations; nine node instances still need manual contrast review. Local timing pilot ≈51 ms median click-to-second-frame. '+link('Pilot evidence',repo+'/blob/audit/pinned-browser-quality/qa/PINNED_BROWSER_QUALITY_RESULTS.md'))
para(M,y,'Scope: Chromium/WebKit journeys, local replay and production parity are automated evidence. They do not establish human task success, penetration-test results, WCAG conformance or guaranteed judging marks.',size=10.2,leading=14,col=muted)
finish()
# Page 9
y=start('Limitations and submission','09 Limitations, roadmap and submission')
y=title(y,'What remains and what comes next','Product decisions and evidence must stay distinct from future targets.')
y=para(M,y,'<b>Known limits.</b> English rule grammar may miss indirect intent, ambiguous roles, dependencies and complex exceptions. All defined labels and blockers passed on historical b49b527; unseen wording can still fail. These tests do not establish general accuracy. Readiness is not performed acceptance testing or authenticated sign-off. Combined input: 8,000 UTF-16 units; 24 reply-history events; over-limit coverage is withheld. No independent customer study or security/accessibility certification.',size=11,leading=15.2)+14
for days,head,body in [('30 days','Real customer usability','Approx. 20 target users; aim ≥95% task completion, SUS ≥90; compare clarification time and errors with manual work.'),('60 days','Generalization and accessibility','Freeze 1,000 independently annotated briefs; target 99% on that bank and exact evidence; manually review WCAG 2.2 AA criteria.'),('90 days','Privacy-first collaboration','Threat-model and test opt-in encrypted persistence and multi-reviewer audit trails. Preserve local/offline mode.')]:
 rect(M,y,CW,71,pale);txt(M+12,y+12,days,10.5,True,violet);txt(M+90,y+10,head,13,True);para(M+90,y+30,body,CW-104,size=10.4,leading=13.6,limit=y+68);y+=79
y=para(M,y,'Submission handoff',size=16,leading=20,bold=True)+8
y=para(M,y,link('Working product',web)+' • '+link('Public repository',repo)+' • '+link('Product PDF',repo+'/blob/main/docs/BriefReady_Round3.pdf')+' • '+link('Current release checklist',repo+'/blob/main/docs/ROUND3_CURRENT.md')+'<br/>Core workflow and commitments: pp. 2–6. Technical implementation: p. 7. Testing: pp. 8 and 10. Roadmap: this page.',size=10.8,leading=14.6)+12
y=para(M,y,'<b>Window audit:</b> Historical 90815eb audit: 271/271 new runtime commits inside the Round 3 window; 16 early commits excluded. The tested repair 0d6aa6b was merged 28 Dec at 17:54 IST (both author and committer timestamps). This is source evidence, not an organizer eligibility ruling.',size=10.4,leading=14.2)+10
para(M,y,'<b>Team and contribution:</b> Purushothaman R is the solo registered product owner. ChatGPT/Codex substantially assisted design, implementation, tests, deployment and documentation. Participant must provide both certificate contribution lines in their own words. Team leader files once; this report is not a submission receipt.',size=10.4,leading=14.2,col=muted)
finish()
# Page 10: current qualified runtime; do not transfer earlier measurements.
y=start('Final release evidence','10 Final runtime qualification')
y=title(y,'Verified final runtime','28 Dec 2026 • f4445f7 • exact GitHub main and Vercel production qualification')
rect(M,y,CW,80,light)
txt(M+14,y+10,'2,194 / 2,194',24,True,violet)
para(M+14,y+43,'Node test entries<br/>0 failed, cancelled or skipped',225,size=10.5,leading=14,limit=y+77)
para(M+262,y+10,'<b>All five push gates passed</b><br/>'+link('Full logic / browser CI',repo+'/actions/runs/52317559032')+'<br/>'+link('Security',repo+'/actions/runs/52317559049')+' · '+link('Planner / docs',repo+'/actions/runs/52317559008')+'<br/>'+link('Public journey',repo+'/actions/runs/52317559024')+' · '+link('Asset parity',repo+'/actions/runs/52317559020'),CW-276,size=10.2,leading=14,col=muted,limit=y+77)
y+=99
y=para(M,y,'Release identity',size=15.5,leading=20,bold=True)+7
y=para(M,y,'Exact source: '+link('f4445f7ee9ac523d03d3a0730101fe44551120e7',repo+'/commit/f4445f7ee9ac523d03d3a0730101fe44551120e7')+'. Vercel deployment dpl_7dRCDnkfmJUgGEcxUGoG7tVdeeXL was READY with matching Git metadata at the canonical public alias. Public browser and asset parity runs passed on that source. The report-only packaging revision is verified separately.',size=10.6,leading=14.6)+15
y=para(M,y,'What changed after the illustrated runtime',size=15.5,leading=20,bold=True)+7
y=bullet(y,'Numerical consistency.', 'PR #136 detects contradictory uptime percentages and pixel bounds. New scoped capacity and kickoff-relative schedule checks compare only supported, compatible terms.')
y=bullet(y,'Scope exclusions.', 'The integrated correction recognizes explicit coordinated exclusions and named legacy migration sources; conditions remain unresolved rather than confirmed.')
y=bullet(y,'Evidence and QA.', 'The release validates evidence occurrence and downstream association, adds adversarial label and integrity regressions, and pins the full CI runner to Ubuntu 24.04.')
y=para(M,y,'Reproduce: <b>node --test measurement-alias-regressions.cjs coordinated-exclusion-regressions.cjs semantic-boundary-regressions.cjs n8n-adversarial-regressions.cjs</b> from the exact source. The linked full run records all executed checks; 2,194 is not additive to earlier totals.',size=10.2,leading=14,col=muted)+15
y=para(M,y,'Evidence boundaries',size=15.5,leading=20,bold=True)+7
para(M,y,'Earlier screenshots, development replay, generated stress audit and accessibility pilot retain their own version labels. Their results are not claims about all English inputs or independent human use. No client data leaves the product for analysis; n8n is an engineering QA aid, not a runtime dependency. No guarantee of rank, general semantic accuracy, manual WCAG conformance or independent penetration testing. '+link('Current evidence index',repo+'/blob/main/docs/ROUND3_CURRENT.md')+'.',size=10.5,leading=14.5,col=muted)
finish();c.save();print(out)

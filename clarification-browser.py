"""Real browser smoke: independent reviewer flow, including pending/approved evidence."""
import os, re
from functools import partial
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from threading import Thread
from playwright.sync_api import sync_playwright, expect

class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *args): pass

server = ThreadingHTTPServer(("127.0.0.1", 0), partial(Quiet, directory="dist"))
Thread(target=server.serve_forever, daemon=True).start()
url = f"http://127.0.0.1:{server.server_port}"
original = "Build a three-page website. Launch date must be January 4, 2027. Launch requires approved page copy from Priya. Priya will deliver approved page copy January 8, 2027."
reply = "Build a five-page website. Launch date must be January 10, 2027. Each page must have a unique title."
def dirty(page):
    return not page.evaluate("window.dispatchEvent(new Event('beforeunload',{cancelable:true}))")

with sync_playwright() as playwright:
    chromium = playwright.chromium.launch(executable_path=os.environ.get("CHROMIUM_PATH"), args=["--no-sandbox"])
    for width in (360,1280):
        context=chromium.new_context(viewport={"width":width,"height":800}, permissions=["clipboard-read","clipboard-write"])
        page=context.new_page()
        errors=[]; traffic=[]
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.on("request", lambda r: traffic.append(r.url))
        page.goto(url); page.locator("#raw").fill(original); page.locator("#run").click()
        strip=page.get_by_role("region",name="Start here",exact=True)
        quote="Launch requires approved page copy from Priya"
        expect(strip.get_by_role("button",name="Show source: "+quote,exact=True)).to_have_count(1)
        supplemental=strip.get_by_role("button",name=re.compile(r"^Show source for .+: "+re.escape(quote)+r" \(character "))
        assert supplemental.count()>=1
        panel=page.get_by_role("region", name="Resolve client questions",exact=True)
        strip.get_by_role("button",name="Record a client reply",exact=True).click()
        panel.get_by_role("textbox",name="Client reply",exact=True).fill(reply)
        panel.locator("summary").filter(has_text=re.compile(r"^Explicitly supersede earlier wording$")).click()
        panel.get_by_role("checkbox", name="Build a three-page website.", exact=True).check()
        panel.get_by_role("checkbox", name="Launch date must be January 4, 2027.", exact=True).check()
        panel.get_by_role("button",name="Preview reply",exact=True).click()
        expect(panel).to_contain_text("Not applied")
        expect(panel).to_contain_text("Build a five-page website")
        compare=panel.get_by_role("region",name="Generated checklist comparison",exact=True)
        expect(compare).to_contain_text("Current generated checklist")
        expect(compare).to_contain_text("[ ] Build the website (three pages)")
        expect(compare).to_contain_text("Proposed generated checklist")
        expect(compare).to_contain_text("[ ] Build the website (five pages)")
        expect(compare).to_contain_text("Changed constraints and decisions")
        expect(compare).to_contain_text("Launch date must be January 4, 2027")
        expect(compare).to_contain_text("Launch date must be January 10, 2027")
        expect(panel).to_contain_text("Prior scope issue no longer detected: Launch precedes required approved content")
        expect(panel).to_contain_text("New detected scope issue: Approved content is still required")
        expect(panel.get_by_role("button",name="Apply reviewed reply",exact=True)).to_be_disabled()
        panel.get_by_role("button",name="Cancel preview",exact=True).click()
        expect(panel).not_to_contain_text("Not applied")
        expect(page.locator("#raw")).to_have_value(original)
        page.get_by_role("radio",name="Brief",exact=True).click()
        assert "three pages" in page.locator("#out").input_value().lower() or "three-page" in page.locator("#out").input_value().lower()
        panel.get_by_role("button",name="Preview reply",exact=True).click()
        panel.get_by_role("checkbox",name="I verified these are the client's agreed words and changes.",exact=True).check()
        panel.get_by_role("button",name="Apply reviewed reply",exact=True).click()
        expect(panel).to_contain_text("Decision 1")
        page.get_by_role("radio",name="Findings",exact=True).click()
        expect(page.get_by_role("region",name="Implementation readiness",exact=True)).to_contain_text("readiness checks met")
        inputs=page.get_by_role("region",name="Required input responsibility",exact=True)
        expect(inputs).to_contain_text("separate from delivery accountability")
        expect(inputs).to_contain_text("Priya will deliver approved page copy January 8, 2027")
        expect(inputs).to_contain_text(re.compile(r"no delivery owner is inferred|does not establish who owns implementation"))
        expect(page.locator("#raw")).to_have_value(original)
        page.get_by_role("radio",name="Brief",exact=True).click()
        text=page.locator("#out").input_value()
        assert "five pages" in text.lower() or "five-page" in text.lower(),text
        assert "January 4, 2027" not in text,text
        page.locator("#out").fill(text+"\nManual draft note for judge.")
        page.locator("#all").click()
        expect(page.locator("#status")).to_contain_text("Copied to clipboard")
        copied=page.evaluate("navigator.clipboard.readText()")
        assert original in copied and reply in copied and "Explicitly superseded clauses" in copied and "Manual draft note for judge." in copied,copied
        assert not dirty(page)
        panel.get_by_role("textbox",name="Client reply",exact=True).fill("Add a contact form.")
        assert dirty(page)
        panel.get_by_role("textbox",name="Client reply",exact=True).clear()
        page.once("dialog", lambda d:d.accept())
        panel.get_by_role("button",name="Undo last decision",exact=True).click()
        expect(panel).not_to_contain_text("Decision 1")
        page.get_by_role("radio",name="Brief",exact=True).click()
        assert "January 4, 2027" in page.locator("#out").input_value()
        page.locator("#all").click()
        expect(page.locator("#status")).to_contain_text("Copied to clipboard")
        copied=page.evaluate("navigator.clipboard.readText()")
        assert original in copied and reply not in copied and "Reviewed client replies" not in copied
        assert page.evaluate("document.documentElement.scrollWidth")==width
        assert all(u.startswith(url+"/") for u in traffic),traffic
        assert not errors,errors
        context.close()
        print(f"PASS clarification browser {width}px")
    chromium.close()
server.shutdown()

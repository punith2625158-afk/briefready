"""Repeatable accessibility audit of local UI; automated checks are not WCAG certification."""
import os
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread

from playwright.sync_api import expect, sync_playwright


class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *_args):
        pass


server = ThreadingHTTPServer(("127.0.0.1", 0), partial(Quiet, directory="dist"))
Thread(target=server.serve_forever, daemon=True).start()
url = f"http://127.0.0.1:{server.server_port}"
axe = Path("node_modules/axe-core/axe.min.js").resolve()
sample = (
    "Build a dashboard. Dashboard owner: Alice. Dashboard acceptance: display at least 20 rows. "
    "Add a contact form. No blog. Add search. Do not add search."
)
states = 0
incomplete = 0

try:
    with sync_playwright() as w:
        executable = os.environ.get("BRIEFREADY_AXE_CHROMIUM")
        browser = w.chromium.launch(**({"executable_path": executable} if executable else {}))
        for width in (320, 360, 1280):
            # The test-only context bypasses the CSP to inject the pinned axe library.
            # The production app's CSP remains unchanged and is checked separately.
            page = browser.new_page(viewport={"width": width, "height": 850},
                                    reduced_motion="reduce", bypass_csp=True)
            errors = []
            page.on("pageerror", lambda error: errors.append(str(error)))
            assert page.goto(url).ok
            page.add_script_tag(path=str(axe))

            def scan(state):
                global states, incomplete
                report = page.evaluate("""async () => {
                    const r = await axe.run({runOnly:{type:'tag',values:[
                      'wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa','best-practice']}});
                    return {violations:r.violations.map(v=>({id:v.id,impact:v.impact,
                      nodes:v.nodes.map(n=>({target:n.target,summary:n.failureSummary}))})),
                      incomplete:r.incomplete.map(v=>({id:v.id,count:v.nodes.length,
                        nodes:v.nodes.map(n=>({target:n.target,summary:n.failureSummary,
                          checks:[...n.any,...n.all,...n.none].map(c=>({id:c.id,message:c.message,data:c.data}))}))})),
                      overflow:document.documentElement.scrollWidth>innerWidth};
                }""")
                print(width, state, report, flush=True)
                assert not report["violations"], report
                assert not report["overflow"], report
                for rule in report["incomplete"]:
                    if rule["id"] != "color-contrast":
                        continue
                    for node in rule["nodes"]:
                        target = node["target"]
                        if len(target) != 1 or not isinstance(target[0], str):
                            continue
                        result = page.locator(target[0]).first.evaluate("""el => {
                            const c = getComputedStyle(el);
                            const rgb = s => (s.match(/[\\d.]+/g)||[]).map(Number);
                            const fg = rgb(c.color);
                            let bg = rgb(c.backgroundColor);
                            let parent = el.parentElement;
                            while (bg.length === 4 && bg[3] === 0 && parent) {
                                bg = rgb(getComputedStyle(parent).backgroundColor);
                                parent = parent.parentElement;
                            }
                            if (fg.length !== 3 || (bg.length !== 3 && !(bg.length === 4 && bg[3] === 1)))
                                return {verified:false};
                            const lum = a => a.slice(0,3).map(v=>v/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4)
                                .reduce((s,v,i)=>s+v*[.2126,.7152,.0722][i],0);
                            const a=lum(fg), b=lum(bg);
                            return {verified:true,ratio:(Math.max(a,b)+.05)/(Math.min(a,b)+.05)};
                        }""")
                        print(width, state, "computed text contrast", target, result, flush=True)
                        if result["verified"]:
                            assert result["ratio"] >= 4.5, (target, result)
                states += 1
                incomplete += len(report["incomplete"])

            scan("landing")
            page.locator("#run").click()
            expect(page.locator("#raw")).to_be_focused()
            expect(page.locator("#raw")).to_have_attribute("aria-invalid", "true")
            scan("empty validation")
            page.locator("#help-btn").focus()
            page.keyboard.press("Enter")
            scan("help")
            page.keyboard.press("Escape")
            expect(page.locator("#help-btn")).to_be_focused()

            page.locator("#raw").fill(sample)
            page.locator("#run").click()
            scan("findings")
            page.evaluate("document.querySelectorAll('#facts details').forEach(x=>x.open=true)")
            scan("expanded findings")
            observation = page.get_by_label("Observed result", exact=True)
            evidence = page.get_by_label("Supporting evidence or observation", exact=True)
            row = page.locator(".readiness-row").filter(has=observation)
            expect(observation).to_be_visible()
            assert observation.bounding_box()["height"] >= 44
            assert evidence.bounding_box()["height"] >= 44
            assert all(a.bounding_box()["height"] >= 44 for a in page.locator("footer a").all())
            status_id = observation.get_attribute("aria-describedby")
            assert status_id and evidence.get_attribute("aria-describedby") == status_id
            expect(page.locator("#" + status_id)).to_have_count(1)
            expect(page.locator("#" + status_id)).to_have_attribute("role", "status")
            observation.focus()
            colors = observation.evaluate("""el=>{
                const c=getComputedStyle(el);
                const l=color=>{const rgb=color.match(/\\d+(?:\\.\\d+)?/g).slice(0,3).map(Number).map(v=>v/255)
                    .map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);
                    return .2126*rgb[0]+.7152*rgb[1]+.0722*rgb[2]};
                const ratio=(a,b)=>(Math.max(l(a),l(b))+.05)/(Math.min(l(a),l(b))+.05);
                return {text:ratio(c.color,c.backgroundColor),border:ratio(c.borderColor,c.backgroundColor),
                    focus:ratio(c.outlineColor,c.backgroundColor),outline:c.outlineStyle,thickness:parseFloat(c.outlineWidth)};
            }""")
            assert colors["text"] >= 4.5 and colors["border"] >= 3, colors
            assert colors["focus"] >= 3 and colors["outline"] == "solid" and colors["thickness"] >= 2, colors
            # Focus via keyboard below; the palette and border must remain visible.
            print(width, "observation contrast sample", colors, flush=True)
            page.keyboard.press("Tab")
            expect(evidence).to_be_focused()
            observation.fill("19.5")
            evidence.fill("Example observation")
            row.get_by_role("button", name="Record observation", exact=True).click()
            expect(observation).to_be_focused()
            expect(observation).to_have_attribute("aria-invalid", "true")
            expect(page.locator("#" + status_id)).to_contain_text("whole number")
            # Keyboard users must be able to discard an invalid pending value.
            row.get_by_role("button", name="Discard unrecorded changes", exact=True).click()
            expect(observation).to_have_value("")
            expect(observation).to_be_focused()

            page.get_by_role("radio", name="Findings", exact=True).focus()
            for section in ("Brief", "Checklist", "Questions"):
                page.keyboard.press("ArrowRight")
                expect(page.get_by_role("radio", name=section, exact=True)).to_be_focused()
                expect(page.get_by_role("radio", name=section, exact=True)).to_have_attribute("aria-checked", "true")
                scan(section.lower())
            page.keyboard.press("Home")
            expect(page.get_by_role("radio", name="Findings", exact=True)).to_be_focused()
            page.locator("#client-handoff").focus()
            page.keyboard.press("Enter")
            scan("handoff")
            page.keyboard.press("Escape")
            expect(page.locator("#client-handoff")).to_be_focused()

            page.locator("#client-workflow > summary").click()
            page.locator("#reply-text").fill("Please add a gallery.")
            page.locator("#preview-reply").click()
            scan("reply preview")
            page.evaluate("document.documentElement.style.fontSize='200%'")
            assert page.evaluate("document.documentElement.scrollWidth<=innerWidth"), width
            assert not errors, errors
            page.close()
        browser.close()
    print(f"PASS {states} axe page-state scans; {incomplete} incomplete rule instances require review.")
finally:
    server.shutdown()

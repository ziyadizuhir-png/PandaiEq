"""Test actual retrieval of already-hosted originals, then offline and manual fallback.
No reference TXT is shipped in the public-safe shell artifact.
"""
import pathlib,subprocess,time
from playwright.sync_api import sync_playwright,expect
root=pathlib.Path(__file__).resolve().parents[2]
source="https://raw.githubusercontent.com/ziyadizuhir-png/PandaiEq/a4f7f2a43e1700e4987510921dad5ab1ff2eb2bd/references/jm1-df-pilot-v1/"
names={r:f"jm1-df-{r}-tilt-n1-b105-p2.txt" for r in ["5128","711"]}
base="http://127.0.0.1:4173/"
server=subprocess.Popen(["node","scripts/serve.mjs"],cwd=root)
try:
 time.sleep(.8)
 with sync_playwright() as p:
  b=p.chromium.launch(args=["--no-sandbox"])
  ctx=b.new_context();page=ctx.new_page();responses={}
  page.on("response",lambda r:responses.update({r.url:r.status}) if r.url.startswith(source) else None)
  page.goto(base)
  page.locator("html[data-ready=true]").wait_for(state="attached",timeout=25000)
  assert all(responses.get(source+n)==200 for n in names.values()),responses
  assert page.locator("#sliders input[type=range]").count()==7
  expect(page.locator("#reference-setup")).to_be_hidden()
  page.wait_for_function("!!navigator.serviceWorker.controller")
  ctx.set_offline(True);page.reload();page.locator("html[data-ready=true]").wait_for(state="attached")
  assert page.locator("#sliders input[type=range]").count()==7
  ctx.close()
  # Force only one original network failure; manual fallback requires only the missing rig.
  ctx=b.new_context();page=ctx.new_page()
  ctx.route(source+names["711"],lambda route:route.abort())
  page.goto(base)
  expect(page.locator("#reference-fallback")).to_be_visible(timeout=25000)
  expect(page.locator("#reference-file-5128")).to_be_hidden()
  expect(page.locator("#reference-file-711")).to_be_visible()
  page.locator("#local-ref-711").set_input_files({"name":"wrong.txt","mimeType":"text/plain","buffer":b"20 0\n1000 0\n"})
  page.locator("#reference-continue").click()
  expect(page.locator("#reference-status")).to_contain_text("hash mismatch")
  page.locator("#local-ref-711").set_input_files(str(root/"references/jm1-df-pilot-v1"/names["711"]))
  page.locator("#reference-continue").click()
  page.locator("html[data-ready=true]").wait_for(state="attached")
  assert page.locator("#sliders input[type=range]").count()==7
  ctx.close();b.close()
  print("PUBLIC_SHELL_PASS actual pinned GitHub originals (both HTTP 200), hash verification, offline reopen, single missing rig fallback, bad hash rejection; seven sliders")
finally:
 server.terminate();server.wait(timeout=10)

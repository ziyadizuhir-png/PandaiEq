"""Test the public-safe shell without redistributing reference data.
Original pilot fixtures are provided locally only to the ephemeral browser context."""
import pathlib,subprocess,time,json
from playwright.sync_api import sync_playwright,expect
root=pathlib.Path(__file__).resolve().parents[2]
server=subprocess.Popen(["node","scripts/serve.mjs"],cwd=root)
try:
 time.sleep(.8)
 with sync_playwright() as p:
  b=p.chromium.launch(args=["--no-sandbox"]);ctx=b.new_context();page=ctx.new_page()
  page.goto("http://127.0.0.1:4173/")
  expect(page.locator("#reference-setup")).to_be_visible()
  for f in ["5128","711"]:page.locator("#local-ref-"+f).set_input_files(str(root/"references/jm1-df-pilot-v1"/f"jm1-df-{f}-tilt-n1-b105-p2.txt"))
  page.locator("#reference-continue").click();page.locator("html[data-ready=true]").wait_for(state="attached")
  assert page.locator("#sliders input[type=range]").count()==7
  page.wait_for_function("!!navigator.serviceWorker.controller")
  ctx.set_offline(True);page.reload();page.locator("html[data-ready=true]").wait_for(state="attached")
  assert page.locator("#sliders input[type=range]").count()==7
  print("PUBLIC_SHELL_PASS local hash-verified reference setup; offline reopen; seven sliders")
  b.close()
finally:
 server.terminate();server.wait(timeout=10)

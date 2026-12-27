"""Run an extracted test shell locally; no network download or outbound requests."""
import argparse, hashlib, http.server, json, pathlib, shutil, functools
root=pathlib.Path(__file__).resolve().parent
parser=argparse.ArgumentParser(description=__doc__)
parser.add_argument("--5128",dest="f5128",type=pathlib.Path,help="Original authorized 5128 TXT file")
parser.add_argument("--711",dest="f711",type=pathlib.Path,help="Original authorized 711 TXT file")
parser.add_argument("--reference-dir",type=pathlib.Path,help="Folder containing authorized original reference TXT files (matched by SHA-256)")
parser.add_argument("--port",type=int,default=4173)
a=parser.parse_args()
refroot=root/"references"/"jm1-df-pilot-v1"
manifest=json.loads((refroot/"manifest.json").read_text())
for row in manifest["curves"]:
    family=row["id"].split("-")[-1]
    dst=refroot/row["path"]; src=getattr(a,"f"+family) or dst
    def matches(p):
        return p.is_file() and p.stat().st_size<=4*1024*1024 and hashlib.sha256(p.read_bytes()).hexdigest()==row["sha256"]
    if not getattr(a,"f"+family) and not matches(src) and a.reference_dir and a.reference_dir.is_dir():
        src=next((f for f in list(a.reference_dir.glob("*.txt"))[:500] if matches(f)),dst)
    if not matches(src):
        parser.error(f"{family}: missing or wrong original reference bytes. Supply --{family} PATH; do not synthesize or change metadata.")
    if src.resolve()!=dst.resolve(): shutil.copyfile(src,dst)
class Handler(http.server.SimpleHTTPRequestHandler):
    extensions_map={**http.server.SimpleHTTPRequestHandler.extensions_map,".js":"text/javascript",".webmanifest":"application/manifest+json"}
    def end_headers(self):
        self.send_header("Cache-Control","no-store")
        self.send_header("X-Content-Type-Options","nosniff")
        super().end_headers()
    def list_directory(self,path):
        self.send_error(403,"Directory listing disabled")
        return None
print(f"Open http://127.0.0.1:{a.port}/ in Chrome. Activate Owner Testing explicitly in app; low hardware volume. Ctrl+C stops server.",flush=True)
with http.server.ThreadingHTTPServer(("127.0.0.1",a.port),functools.partial(Handler,directory=str(root))) as server:
    try:server.serve_forever()
    except KeyboardInterrupt:pass

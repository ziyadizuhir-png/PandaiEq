import {createServer} from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('../dist/',import.meta.url));
const mime={'.webmanifest':'application/manifest+json','.svg':'image/svg+xml','.png':'image/png','.ico':'image/x-icon','.woff2':'font/woff2','.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json; charset=utf-8','.txt':'text/plain; charset=utf-8'};
createServer(async(req,res)=>{
 try{
  if(req.method!=='GET'&&req.method!=='HEAD'){res.writeHead(403).end();return}
  const name=decodeURIComponent(new URL(req.url,'http://127.0.0.1').pathname);
  const p=path.resolve(root,'.'+(name==='/'?'/index.html':name));
  if(!p.startsWith(root)){res.writeHead(403).end();return}
  const data=await fs.readFile(p);res.writeHead(200,{'Content-Type':mime[path.extname(p)]||'application/octet-stream','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});res.end(req.method==='HEAD'?undefined:data);
 }catch{res.writeHead(404).end('Not found')}
}).listen(Number(process.env.PORT||4173),'127.0.0.1',()=>console.log('Pandai EQ http://127.0.0.1:'+ (process.env.PORT||4173)));

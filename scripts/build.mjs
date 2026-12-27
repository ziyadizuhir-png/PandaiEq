import fs from 'node:fs/promises';
import path from 'node:path';
import {stripTypeScriptTypes} from 'node:module';
const root=new URL('../',import.meta.url);
await fs.rm(new URL('dist',root),{recursive:true,force:true});
await fs.mkdir(new URL('dist',root));
async function build(dir){
 for(const item of await fs.readdir(new URL(dir,root),{withFileTypes:true})){
   const name=dir+'/'+item.name;
   if(item.isDirectory()){await build(name);continue}
   const dest='dist/'+name.replace(/\.ts$/,'.js');await fs.mkdir(new URL(path.dirname(dest),root),{recursive:true});
   const s=await fs.readFile(new URL(name,root),'utf8');
   await fs.writeFile(new URL(dest,root),name.endsWith('.ts')?stripTypeScriptTypes(s,{mode:'strip'}).replace(/(from\s+["']|new URL\(["'])([^"']+)\.ts(["'])/g,'$1$2.js$3'):s);
 }
}
await build('src');
await fs.copyFile(new URL('index.html',root),new URL('dist/index.html',root));
const publicShell=process.env.PANDAI_PUBLIC_SHELL==='1';
await fs.cp(new URL('references',root),new URL('dist/references',root),{recursive:true,filter:src=>!publicShell||!src.endsWith('.txt')});
console.log('Built dist/ (zero runtime dependencies)');
// Content-addressed app shell. Only built public assets are cached.
import {createHash} from 'node:crypto';
if(!publicShell)await fs.copyFile(new URL('scripts/owner-start.py',root),new URL('dist/owner-start.py',root));
await fs.writeFile(new URL('dist/build-info.json',root),JSON.stringify({commit:process.env.GITHUB_SHA??'local-unverified',basis:'tune-seven-v1',audio:'personal-listening-runtime-checked',experimentalBody:'body-experiment-v1',publicShell},null,2));
for(const f of ['manifest.webmanifest','icon.svg'])await fs.copyFile(new URL(f,root),new URL('dist/'+f,root));
const {writeIcons}=await import('./pwa-icons.mjs');await writeIcons(new URL('dist/',root));
const collect=async(dir)=>{const names=[];for(const e of await fs.readdir(new URL('dist/'+dir,root),{withFileTypes:true})){const p=dir+e.name;if(e.isDirectory())names.push(...await collect(p+'/'));else names.push(p)}return names};
const shell=(await collect('')).sort();
const hash=createHash('sha256');for(const p of shell)hash.update(p).update(await fs.readFile(new URL('dist/'+p,root)));
const version='pandai-mvp-'+hash.digest('hex').slice(0,20);
await fs.writeFile(new URL('dist/sw.js',root),`const version=${JSON.stringify(version)}, files=${JSON.stringify(shell.map(p=>'./'+p))};
self.addEventListener('install',e=>e.waitUntil(caches.open(version).then(c=>c.addAll(files))));
self.addEventListener('message',e=>{if(e.data?.type==='activate-update')self.skipWaiting()});
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('pandai-mvp-')&&k!==version).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
const urls=new Set(files.map(p=>new URL(p,self.registration.scope).href));
self.addEventListener('fetch',e=>{if(e.request.method!=='GET')return;const url=e.request.url;
if(urls.has(url))e.respondWith(caches.open(version).then(c=>c.match(url)).then(r=>r||fetch(e.request)));
else if(e.request.mode==='navigate'&&url.split('#')[0]===self.registration.scope)e.respondWith(caches.open(version).then(c=>c.match(new URL('index.html',self.registration.scope).href)).then(r=>r||fetch(e.request)));
});`);

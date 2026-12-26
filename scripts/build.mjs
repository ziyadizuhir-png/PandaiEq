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
await fs.cp(new URL('references',root),new URL('dist/references',root),{recursive:true});
console.log('Built dist/ (zero runtime dependencies)');

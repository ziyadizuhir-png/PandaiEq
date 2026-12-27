// Original geometric icon; no third-party font or brand asset.
import {deflateSync} from "node:zlib";
import {writeFile} from "node:fs/promises";
function crc(bytes){let c=0xffffffff;for(const b of bytes){c^=b;for(let i=0;i<8;i++)c=(c>>>1)^((c&1)?0xedb88320:0)}return (c^0xffffffff)>>>0}
function chunk(type,data){const body=Buffer.concat([Buffer.from(type),data]),a=Buffer.alloc(4),b=Buffer.alloc(4);a.writeUInt32BE(data.length);b.writeUInt32BE(crc(body));return Buffer.concat([a,body,b])}
export async function writeIcons(out){
 for(const n of [192,512]){
  const pixels=Buffer.alloc(n*(n*3+1)),header=Buffer.alloc(13);header.writeUInt32BE(n);header.writeUInt32BE(n,4);header[8]=8;header[9]=2;
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
   const u=x/n,v=y/n,i=y*(3*n+1)+1+3*x;let c=[17,17,17];
   // central geometric seven-band instrument motif, inside maskable safe area
   for(let k=0;k<7;k++){const cx=.32+k*.06,top=.44-.12*Math.sin(k*.68),bottom=.63;if(Math.abs(u-cx)<.015&&v>top&&v<bottom)c=k===3?[237,62,66]:[235,235,230]}
   pixels.set(c,i)
  }
  await writeFile(new URL("icon-"+n+".png",out),Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk("IHDR",header),chunk("IDAT",deflateSync(pixels)),chunk("IEND",Buffer.alloc(0))]));
 }
}

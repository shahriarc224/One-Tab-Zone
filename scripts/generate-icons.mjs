import { mkdir, writeFile } from 'node:fs/promises';
import { deflateSync } from 'node:zlib';
import { join } from 'node:path';
const sizes = [16,32,48,128];
function crc32(buf){let c=~0;for(const b of buf){c^=b;for(let k=0;k<8;k++)c=(c>>>1)^((c&1)?0xedb88320:0)}return (~c)>>>0}
function chunk(type,data){const t=Buffer.from(type), len=Buffer.alloc(4), crc=Buffer.alloc(4);len.writeUInt32BE(data.length);crc.writeUInt32BE(crc32(Buffer.concat([t,data])));return Buffer.concat([len,t,data,crc])}
function png(n){const raw=Buffer.alloc(n*(1+n));for(let y=0;y<n;y++){let o=y*(n+1);raw[o++]=0;for(let x=0;x<n;x++){const dx=x-n/2,dy=y-n/2,r=n*.38,ring=Math.abs(Math.hypot(dx,dy)-r)<n*.075, center=Math.hypot(dx,dy)<n*.14;const on=ring||center;raw[o++]=on?86:20;raw[o++]=on?218:30;raw[o++]=on?170:39;raw[o++]=255}}const h=Buffer.alloc(13);h.writeUInt32BE(n,0);h.writeUInt32BE(n,4);h[8]=8;h[9]=6;return Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk('IHDR',h),chunk('IDAT',deflateSync(raw)),chunk('IEND',Buffer.alloc(0))])}
const dir=new URL('../icons/',import.meta.url);await mkdir(dir,{recursive:true});for(const n of sizes)await writeFile(new URL(`icon${n}.png`,dir),png(n));console.log('Generated 16, 32, 48, and 128 px icons.');

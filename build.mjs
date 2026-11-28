import { cp, mkdir, rm, writeFile } from 'node:fs/promises';
import { createWriteStream } from 'node:fs';
import { resolve, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const root = fileURLToPath(new URL('.', import.meta.url));
const require = createRequire(import.meta.url);
const archiver = (() => { try { return require('archiver'); } catch { return null; } })();
const sourceFiles = ['background.js','shared.js','page-guard.js','popup.html','popup.js','popup.css','blocked.html','blocked.js'];

async function zipDirectory(source, output) {
  if (archiver) return new Promise((resolvePromise, reject) => {
    const out = createWriteStream(output); const archive = archiver('zip', { zlib: { level: 9 } });
    out.on('close', resolvePromise); archive.on('error', reject); archive.pipe(out); archive.directory(source, false); archive.finalize();
  });
  const { execFile } = await import('node:child_process');
  await new Promise((res, rej) => execFile(process.platform === 'win32' ? 'powershell.exe' : 'python3', process.platform === 'win32' ? ['-NoProfile','-Command',`Compress-Archive -Path '${source}/*' -DestinationPath '${output}' -Force`] : ['-c',"import os,sys,zipfile\nsrc,out=sys.argv[1:]\nwith zipfile.ZipFile(out,'w',zipfile.ZIP_DEFLATED) as z:\n for root,dirs,files in os.walk(src):\n  for f in files:\n   p=os.path.join(root,f); z.write(p,os.path.relpath(p,src))",source,output], (err) => err ? rej(err) : res()));
}

await rm(join(root, 'dist'), { recursive: true, force: true });
for (const [target, manifest] of [['chromium','manifest.chromium.json'],['firefox','manifest.firefox.json']]) {
  const out = join(root, 'dist', target); await mkdir(out, { recursive: true });
  await Promise.all(sourceFiles.map(file => cp(join(root,file), join(out,file))));
  await cp(join(root,'icons'), join(out,'icons'), { recursive: true });
  await cp(join(root,manifest), join(out,'manifest.json'));
  await zipDirectory(out, join(root,`one-tab-zone-${target}.zip`));
}
console.log('Built dist/chromium, dist/firefox, and store ZIPs.');

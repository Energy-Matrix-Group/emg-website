// npm run export:pages [-- /emg-website]. Makes dist/pages from the built site: a copy with no server, for GitHub Pages.
// The spot market page is saved as it stands, so it needs exporting again when a month is added. Pages serves the site
// under the repository's name, so every address on it gets that in front. The enquiry forms cannot send from there.
import { spawn } from 'node:child_process';
import { cp, readFile, readdir, rm, mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';

const base = (process.argv[2] ?? '/emg-website').replace(/\/$/, '');
const PORT = '4399';
const OUT = 'dist/pages';

await rm(OUT, { recursive: true, force: true });
await cp('dist/client', OUT, { recursive: true });

const server = spawn(process.execPath, ['dist/server/entry.mjs'], { env: { ...process.env, PORT, HOST: '127.0.0.1' }, stdio: 'ignore' });
try {
  const address = `http://127.0.0.1:${PORT}/gas-spot-market/`;
  let response;
  for (let attempt = 0; !response && attempt < 40; attempt += 1) {
    response = await fetch(address).catch(() => new Promise((resolve) => { setTimeout(resolve, 250); }));
  }
  if (!response?.ok) throw new Error(`The spot market page answered ${response?.status ?? 'nothing'}.`);
  await mkdir(`${OUT}/gas-spot-market`, { recursive: true });
  await writeFile(`${OUT}/gas-spot-market/index.html`, await response.text());
} finally {
  server.kill();
}

const FOLDERS = '(?:uploads|vendor|_astro|api)/';
function rebase(text, type) {
  let out = text
    .replace(/(url\((?:["']|&quot;|&#0?39;)?)\/(?!\/)/g, `$1${base}/`)
    .replace(new RegExp(`(["'\`])/(?=${FOLDERS})`, 'g'), `$1${base}/`);
  if (type === '.html') {
    out = out
      .replace(/(\s(?:href|src|poster|action|data-[\w-]+)=["'])\/(?!\/|(?:uploads|vendor|_astro|api)\/)/g, (all, start, at, whole) => (whole.startsWith(`${base}/`, at + start.length) ? all : `${start}${base}/`))
      .replace(/(\ssrcset=")([^"]+)"/g, (all, start, list) => `${start}${list.split(',').map((item) => item.replace(/^(\s*)\/(?!\/)/, (m, space, at, whole) => (whole.trimStart().startsWith(`${base}/`) ? m : `${space}${base}/`))).join(',')}"`);
  }
  return out;
}
for (const entry of await readdir(OUT, { recursive: true, withFileTypes: true })) {
  const type = path.extname(entry.name);
  const file = path.join(entry.parentPath, entry.name);
  const relative = path.relative(OUT, file);
  if (!entry.isFile() || !['.html', '.css', '.js'].includes(type) || /^(vendor|uploads)[\\/]/.test(relative)) continue;
  await writeFile(file, rebase(await readFile(file, 'utf8'), type));
}
console.log(`Made ${OUT} for ${base || '/'}.`);

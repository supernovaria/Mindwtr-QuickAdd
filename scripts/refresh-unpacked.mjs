// Puts the last build (`npm run build`) into release/win-unpacked without
// rebuilding Mindwtr QuickAdd.exe: Smart App Control blocks a changed exe, so
// only resources/app.asar (and the unpacked icon) are replaced. Quit QuickAdd
// first (tray → Quit); the old asar is kept as app.asar.bak.
import { createPackageWithOptions } from '@electron/asar';
import { cpSync, existsSync, mkdtempSync, renameSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(fileURLToPath(new URL('..', import.meta.url)));
const resources = join(root, 'release', 'win-unpacked', 'resources');
if (!existsSync(resources)) throw new Error(`No ${resources}; run electron-builder --dir once first.`);
if (!existsSync(join(root, 'out', 'main', 'index.cjs'))) throw new Error('No build in out/; run npm run build first.');

const stage = mkdtempSync(join(tmpdir(), 'quickadd-asar-'));
cpSync(join(root, 'out'), join(stage, 'out'), { recursive: true });
cpSync(join(root, 'package.json'), join(stage, 'package.json'));

const asar = join(resources, 'app.asar');
const fresh = join(resources, 'app.asar.new');
await createPackageWithOptions(stage, fresh, { unpack: '**/icon.ico' });
if (existsSync(asar)) {
  rmSync(`${asar}.bak`, { force: true });
  renameSync(asar, `${asar}.bak`); // fails here if QuickAdd is still running
}
renameSync(fresh, asar);
rmSync(`${asar}.unpacked`, { recursive: true, force: true });
renameSync(`${fresh}.unpacked`, `${asar}.unpacked`);
rmSync(stage, { recursive: true, force: true });
console.log(`updated ${asar}`);

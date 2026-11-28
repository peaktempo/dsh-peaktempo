import assert from 'node:assert/strict';
import { readFileSync, statSync, existsSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { spawnSync } from 'node:child_process';
const locales=['en','zh','es','de','fr','ja','ko','pt','ru','id'];
const manifest=JSON.parse(readFileSync('package.json','utf8'));
for (const [key,file] of Object.entries(manifest.exports)) {
  if(key.includes('*')) for(const lang of locales) assert.ok(existsSync(file.replaceAll('*',lang)));
  else assert.ok(statSync(file).isFile(), `Missing export ${key}`);
}
assert.equal(manifest.name,'dsh-peaktempo');
assert.equal(manifest.version,'1.0.0-rc.1');
assert.equal(manifest.private, !process.argv.includes('--public'), 'Publication guard: use --public only after approval');
assert.equal(manifest.license,'MIT');
assert.equal(manifest.author,'PeakTempo');
assert.equal(JSON.parse(readFileSync('package-lock.json','utf8')).packages[''].license, 'MIT');
assert.ok(readFileSync('LICENSE','utf8').includes('Copyright (c) 2026 PeakTempo'));
for (const file of ['PRIVACY.md','SECURITY.md','LICENSE']) assert.ok(statSync(file).isFile());
assert.equal(manifest.dsh.bundle.patch,'./cordis.patch.yml');
assert.deepEqual(manifest.dsh.client.inject,['@deepseek-ai/dsh-client-ui-conversation','@deepseek-ai/dsh-client-locale']);
assert.ok(!manifest.dependencies?.react && !manifest.dependencies, 'No bundled runtime dependencies');
assert.equal(manifest.scripts.postinstall,undefined);
const bundle=readFileSync('dist/client.js','utf8');
assert.ok(bundle.includes("id:'dsh-peaktempo'"));
const legacyBrand=['Peak','wise'].join('');
assert.ok(!bundle.includes(legacyBrand), 'Legacy pre-rebrand branding remains in the client');
assert.ok(gzipSync(bundle).length<100_000,'Client gzip budget');
assert.ok(!/\b(?:fetch|XMLHttpRequest|WebSocket|sendBeacon)\s*\(/.test(bundle), 'No network clients');
for(const path of ['index.js','dist/client.js']) {
  const result=spawnSync(process.execPath,['--check',path],{stdio:'inherit'});
  assert.equal(result.status,0,result.stderr);
}
for(const lang of locales) {
  const locale=JSON.parse(readFileSync(`locale/${lang}.json`,'utf8'));
  assert.equal(locale.meta.title,'PeakTempo');
  assert.ok(locale.meta.description && !locale.meta.detail);
}
for(const path of ['README.md','CHANGELOG.md']) {
  assert.ok(!/C:\\Users\\/i.test(readFileSync(path,'utf8')), `Absolute user path in ${path}`);
}
const svg=readFileSync('icon.svg','utf8');
assert.equal((svg.match(/<path\b/g)??[]).length,2);
assert.ok(svg.includes('#CF5865')&&svg.includes('#5085C4'));
assert.ok(svg.startsWith('<svg ') && svg.includes('viewBox="0 0 36 36"'));
assert.ok(!/<script|<style|<image|foreignObject|onload|href=/i.test(svg));
assert.ok(statSync('icon.svg').size<256*1024);
// This is resource/syntax verification, not a browser image-decode/visual claim.
console.log(`Package paths, loader syntax, locales, icon structure, no-network check passed; ${gzipSync(bundle).length} bytes gzip.`);

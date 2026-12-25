import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { icon, iconPaths, ascendingLedger } from '../js/icons.js';

async function readAppSources(dir) {
  const entries = await readdir(dir, { withFileTypes: true });
  const parts = [];
  for (const entry of entries) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) {
      parts.push(await readAppSources(full));
    } else if (entry.name.endsWith('.js') && entry.name !== 'icons.js' && entry.name !== 'service-worker.js') {
      parts.push(await readFile(full, 'utf8'));
    }
  }
  return parts.join('\n');
}

test('registered WealthNest icons render locally and remain referenced by the app', async () => {
  const app = await readAppSources(fileURLToPath(new URL('../js', import.meta.url)));
  const serviceWorker = await readFile(new URL('../js/service-worker.js', import.meta.url), 'utf8');
  for (const name of Object.keys(iconPaths)) {
    assert.ok(app.includes(`'${name}'`) || app.includes(`"${name}"`), `Unused icon ${name}`);
    assert.match(icon(name), /<svg[^>]*aria-hidden="true"/);
  }
  assert.match(icon('category'), /<svg[^>]*viewBox="0 0 24 24"/);
  assert.match(icon('category'), /<rect/);
  assert.equal(icon('unknown'), '');
  assert.match(ascendingLedger, /src="(?:file:\/\/\/.*\/)?wealthnest-logo\.png\?v=12"/);
  assert.ok(serviceWorker.includes("'./wealthnest-logo.png?v=12'"),'The worker precaches the exact root logo URL imported by icons.js');
});

test('favicon SVG embeds a small PNG and the generator keeps it favicon-sized', async () => {
  const favicon=await readFile(new URL('../favicon.svg',import.meta.url));
  const generator=await readFile(new URL('../scripts/generate-icons.ps1',import.meta.url),'utf8');
  assert.ok(favicon.byteLength<10000,`favicon.svg is lightweight (${favicon.byteLength} bytes)`);
  assert.match(favicon.toString('utf8'),/<svg[^>]*viewBox="0 0 512 512"/);
  assert.match(generator,/\$faviconPng = \[Convert\]::ToBase64String\(\(New-IconPng 64\)\)/);
});

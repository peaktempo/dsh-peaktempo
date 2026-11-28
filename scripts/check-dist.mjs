import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { clientBundle } from './client-bundle.mjs';

const expected = clientBundle();
const current = readFileSync('dist/client.js', 'utf8');
const hash = createHash('sha256').update(current).digest('hex').toUpperCase();
assert.equal(current, expected, 'dist/client.js is stale; run npm run build');
console.log(`dist/client.js matches compiled sources; ${Buffer.byteLength(current)} bytes; SHA256 ${hash}.`);

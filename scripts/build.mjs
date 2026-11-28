import { mkdirSync, writeFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { clientBundle } from './client-bundle.mjs';
import './prepare-tests.mjs';

const output = clientBundle();
mkdirSync('dist', { recursive: true });
writeFileSync('dist/client.js', output);
console.log(`Client built: ${Buffer.byteLength(output)} bytes; ${gzipSync(output).length} bytes gzip; host React external.`);

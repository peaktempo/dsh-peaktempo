import { mkdirSync, writeFileSync } from 'node:fs';
mkdirSync('.build', { recursive: true });
writeFileSync('.build/package.json', '{"type":"commonjs"}\n');

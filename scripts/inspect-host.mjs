// Read-only, targeted inspection of the installed Electron ASAR. Never extracts host code.
import { openSync, readSync, closeSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { homedir } from 'node:os';
import { createHash } from 'node:crypto';
const archive = process.env.DSH_ASAR ?? join(homedir(), 'AppData/Local/Programs/DeepSeek Harness/resources/app.asar');
const fd = openSync(archive, 'r');
try {
  const prefix = Buffer.alloc(16);
  readSync(fd, prefix, 0, 16, 0);
  const header = Buffer.alloc(prefix.readUInt32LE(12));
  readSync(fd, header, 0, header.length, 16);
  const root = JSON.parse(header.toString());
  const base = 8 + prefix.readUInt32LE(4);
  const [mode, path, pattern = ''] = process.argv.slice(2);
  let entry = root;
  for (const part of path.split('/').filter(Boolean)) entry = entry?.files?.[part];
  if (!entry) throw new Error(`Missing ASAR entry: ${path}`);
  function read(item, file) {
    if (item.unpacked) return readFileSync(archive + '.unpacked/' + file, 'utf8');
    const data = Buffer.alloc(item.size);
    readSync(fd, data, 0, data.length, base + Number(item.offset));
    return data.toString();
  }
  if (mode === 'read') process.stdout.write(read(entry, path));
  else if (mode === 'digest') {
    const source = read(entry, path);
    console.log(`${path}: ${createHash('sha256').update(source).digest('hex')}`);
  } else if (mode === 'list') {
    function walk(item, file) {
      for (const [name, child] of Object.entries(item.files ?? {})) {
        const next = file + '/' + name;
        if (child.files) { if (name !== 'node_modules') walk(child, next); }
        else if (next.includes(pattern)) console.log(next);
      }
    }
    walk(entry, path);
  } else if (mode === 'search') {
    read(entry, path).split('\n').forEach((line, i) => {
      if (line.includes(pattern)) console.log(`${i + 1}:${line}`);
    });
  } else throw new Error('Use read|list|search|digest ASAR-path [literal-pattern]');
} finally { closeSync(fd); }

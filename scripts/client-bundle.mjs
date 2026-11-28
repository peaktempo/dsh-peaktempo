import { readdirSync, readFileSync } from 'node:fs';
import { posix } from 'node:path';

/** Deterministic wrapper around the compiled CommonJS client modules. */
export function clientBundle(root = '.build') {
  const modules = [];
  function visit(dir) {
    const entries = readdirSync(`${root}/${dir}`, { withFileTypes: true })
      .sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));
    for (const entry of entries) {
      const path = posix.join(dir, entry.name);
      if (entry.isDirectory()) visit(path);
      else if (path.endsWith('.js')) modules.push(`${JSON.stringify(path)}:function(module,exports,require){\n${readFileSync(`${root}/${path}`, 'utf8')}\n}`);
    }
  }
  visit('');
  return `// Generated from PeakTempo sources. React is supplied by DSH.\nwindow.__ModuleLoader__.load({id:'dsh-peaktempo',factory(hostRequire){\nconst modules={${modules.join(',\n')}};\nconst cache={};\nfunction load(id){if(cache[id])return cache[id].exports;const module={exports:{}};cache[id]=module;\nmodules[id](module,module.exports,(request)=>{if(request==='react')return hostRequire(request);\nif(!request.startsWith('.'))throw new Error('Unexpected external '+request);\nconst parts=id.split('/');parts.pop();for(const p of request.split('/')){if(p==='..')parts.pop();else if(p!=='.')parts.push(p)}return load(parts.join('/'));});return module.exports;}\nreturn load('client.js');}});\n`;
}

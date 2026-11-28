import { rmSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');
// Only the compiler's ignored output directory and the generated browser entry.
for(const relative of ['.build','dist/client.js']) {
  const target=resolve(root,relative);
  if(!target.startsWith(root+'\\') && !target.startsWith(root+'/')) throw Error('Output escaped project');
  rmSync(target,{recursive:relative==='.build',force:true});
}

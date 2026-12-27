import { readdir } from 'node:fs/promises';
import { spawnSync } from 'node:child_process';
for (const file of ['server.mjs','build.mjs',...(await readdir('src')).filter(name=>name.endsWith('.mjs')).map(name=>`src/${name}`)]) {
  const result=spawnSync(process.execPath,['--check',file],{stdio:'inherit',windowsHide:true});
  if(result.status!==0)process.exit(result.status||1);
}
console.log('All LMS portal modules passed syntax checking.');

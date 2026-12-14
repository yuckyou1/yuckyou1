import {existsSync,mkdirSync,readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {strict as assert} from 'node:assert';
import {activityFiles} from './activity.mjs';
import {fetchPublicActivity} from './github.mjs';
import {repository,readSnapshot,writeFiles} from './generate.mjs';

const matching=(root,files)=>Object.entries(files).every(([name,expected])=>{
  const file=resolve(root,name);
  return existsSync(file)&&readFileSync(file,'utf8')===expected;
});

export async function stageActivity(staging,root=repository,collect=fetchPublicActivity){
  assert.notEqual(resolve(staging),resolve(root),'Use a separate staging directory');
  assert.ok(!existsSync(staging),'Staging directory already exists');
  const data=await collect();
  const files=activityFiles(data);
  if(matching(root,files))return false;
  mkdirSync(staging,{recursive:false});
  writeFiles(staging,files);
  assert.ok(matching(staging,files),'Staged verification failed');
  return true;
}

export function applyActivity(staging,root=repository){
  assert.notEqual(resolve(staging),resolve(root),'Use a separate staging directory');
  const files=activityFiles(readSnapshot(staging));
  assert.ok(matching(staging,files),'Staged activity does not match the canonical renderer');
  writeFiles(root,files);
}

if(process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url){
  const [command,location]=process.argv.slice(2);
  assert.ok(['--stage','--apply'].includes(command)&&location,'Use --stage or --apply with a directory.');
  if(command==='--stage'){
    const changed=await stageActivity(resolve(location));
    console.log(changed?'Staged updated repository activity.':'Repository activity is unchanged.');
  }else{
    applyActivity(resolve(location));
    console.log('Applied canonical repository activity.');
  }
}


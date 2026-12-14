import {mkdirSync,readFileSync,writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {dirname,resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {renderHero} from './assembly.mjs';
import {portPlate,pigeonPlate,capabilityPlate} from './plates.mjs';
import {activityFiles,snapshotPath} from './activity.mjs';
import {palettes} from './svg.mjs';

export const repository=fileURLToPath(new URL('../',import.meta.url));

export function generatedArt(){
  const templates={hero:renderHero,portsweep:portPlate,pigeon:pigeonPlate,capabilities:capabilityPlate};
  const assets={};
  for(const [key,render] of Object.entries(templates)){
    for(const theme of Object.keys(palettes)){
      for(const compact of [false,true]) assets['assets/art/'+key+'-'+theme+(compact?'-compact':'')+'.svg']=render(theme,compact);
    }
  }
  return assets;
}

export function readSnapshot(root=repository){
  return JSON.parse(readFileSync(resolve(root,snapshotPath),'utf8'));
}

export function writeFiles(root,files){
  for(const [rel,value] of Object.entries(files)){
    const file=resolve(root,rel);
    mkdirSync(dirname(file),{recursive:true});
    writeFileSync(file,value);
  }
}

if(process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url){
  writeFiles(repository,{...generatedArt(),...activityFiles(readSnapshot())});
  console.log('Generated 20 SVGs and the repository activity table.');
}


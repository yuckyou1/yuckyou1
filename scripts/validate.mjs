import {readFileSync,statSync} from 'node:fs';
import {resolve} from 'node:path';
import {strict as assert} from 'node:assert';
import {generatedArt,repository,readSnapshot} from './generate.mjs';
import {activityFiles,dataTablePath} from './activity.mjs';
import {palettes} from './svg.mjs';
import {renderHero} from './assembly.mjs';

const bytes=file=>readFileSync(resolve(repository,file));
const content=file=>bytes(file).toString('utf8');
const generated={...generatedArt(),...activityFiles(readSnapshot())};
const publicDraft=/\b(?:TODO|TBD|placeholder|coming soon|pending|awaiting confirmation|data unavailable|information not verified|internal audit|implementation notes?|verification (?:required|failed)|failed to fetch|artificial system status)\b/i;
const literalSecrets=/(?:gh[pousr]_[a-zA-Z0-9]{30,}|github_pat_[a-zA-Z0-9_]{20,}|-----BEGIN (?:RSA |OPENSSH )?PRIVATE KEY-----)/;

function cleanText(name,source){
  assert.doesNotMatch(source,publicDraft,'Unfinished copy in '+name);
  assert.doesNotMatch(source,literalSecrets,'Unexpected credential-like text in '+name);
}

function luminance(hex){
  const [red,green,blue]=hex.slice(1).match(/../g).map(part=>{
    const channel=Number.parseInt(part,16)/255;
    return channel<=.04045?channel/12.92:((channel+.055)/1.055)**2.4;
  });
  return .2126*red+.7152*green+.0722*blue;
}
const contrast=(a,b)=>(Math.max(a,b)+.05)/(Math.min(a,b)+.05);
const labelContrasts=Object.values(palettes).flatMap(p=>[p.base,p.field,p.panel].map(bg=>contrast(luminance(p.secondary),luminance(bg))));
const minimumContrast=Math.min(...labelContrasts);
assert.ok(minimumContrast>=4.5);
for(const keyFrame of [0,1.5,3,4.5,6,8,9.5,10.95])cleanText('motion at '+keyFrame+' seconds',renderHero('dark',false,keyFrame));

for(const [file,value] of Object.entries(generated)){
  assert.equal(content(file),value,'Regeneration differs for '+file);
  if(file.endsWith('.svg')){
    assert.ok(bytes(file).length<48_000,'SVG exceeds budget: '+file);
    assert.doesNotMatch(value,/<(?:script|foreignObject|image|animate|use)\b|https?:\/\/(?!www\.w3\.org\/2000\/svg)/i);
    const elements=[...value.matchAll(/<(title|desc|text)\b[^>]*>([^<]*)<\/\1>/g)];
    assert.ok(elements.length>2,'Expected accessible SVG copy in '+file);
    cleanText(file,elements.map(match=>match[2]).join(' '));
  }
}

const readme=content('README.md');
const authored=readme.match(/<\/?([a-z-]+)\b/g).map(value=>value.replace(/^<\/?/,''));
assert.ok(authored.every(tag=>['picture','source','img','details','summary'].includes(tag)),'Unsupported README HTML');
assert.doesNotMatch(readme,/\s(?:style|on[a-z]+)\s*=/i);
cleanText('README.md',readme);
cleanText(dataTablePath,content(dataTablePath));
const sources=[...readme.matchAll(/\b(?:src|srcset)="\.\/([^"]+)"/g)].map(x=>x[1]);
assert.equal(new Set(sources).size,21);
for(const asset of sources)assert.ok(statSync(resolve(repository,asset)).isFile());
for(const [,picture] of readme.matchAll(/<picture>([\s\S]*?)<\/picture>/g)){
  const alt=picture.match(/<img\b[^>]*\balt="([^"]+)"/)?.[1]??'';
  assert.ok(alt.length>=60);
}
const links=[...readme.matchAll(/\]\(\.\/([^)]+)\)/g)].map(x=>x[1]);
for(const target of links)assert.ok(statSync(resolve(repository,target)).isFile());

const gif=bytes('assets/motion/assembly.gif');
assert.equal(gif.subarray(0,6).toString(),'GIF89a');
assert.equal(gif.readUInt16LE(6),828);
assert.equal(gif.readUInt16LE(8),392);
assert.ok(gif.length>50_000&&gif.length<=1_600_000);
assert.ok(gif.includes(Buffer.from('NETSCAPE2.0')),'Missing loop metadata');
console.log('Deterministic SVGs, activity data, copy, local paths, and GIF budget verified.');
console.log('Minimum secondary-text contrast on plate surfaces: '+minimumContrast.toFixed(2)+':1.');


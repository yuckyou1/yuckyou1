import {mkdtempSync,readFileSync,realpathSync,rmSync,writeFileSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import {createRequire} from 'node:module';
import {delimiter,isAbsolute,join,relative,resolve} from 'node:path';
import {strict as assert} from 'node:assert';
import {renderHero} from './assembly.mjs';
import {repository} from './generate.mjs';

const preview=process.argv[2];
const scratch=process.argv[3];
assert.ok(preview&&scratch,'Use node scripts/motion.mjs <preview.mp4> <scratch directory>.');
const toolRoot=process.env.BLUEPRINT_RENDER_DEPS
  ?resolve(process.env.BLUEPRINT_RENDER_DEPS):repository;
const require=createRequire(join(toolRoot,'package.json'));
const {Resvg}=require('@resvg/resvg-js');
const ffmpeg=process.env.BLUEPRINT_FFMPEG||'ffmpeg';
const gifTarget=resolve(repository,'assets/motion/assembly.gif');
const mp4Target=resolve(preview);
const scratchRoot=realpathSync(resolve(scratch));
const directory=mkdtempSync(join(scratchRoot,'blueprint-frames-'));
const settings={fps:24,duration:11,width:1440,gifWidth:828,maxGifBytes:1_600_000};
const gifOptions=[{fps:16,colors:88},{fps:14,colors:72},{fps:12,colors:64}];
const fonts=process.env.BLUEPRINT_FONT_FILES?.split(delimiter).filter(Boolean)??[];

function ff(args){
  const proc=spawnSync(ffmpeg,['-hide_banner','-loglevel','error','-nostdin',...args],{stdio:'inherit',timeout:180_000});
  if(proc.error)throw proc.error;
  assert.equal(proc.status,0,'FFmpeg failed');
}

let completed=false;
try {
  const total=settings.fps*settings.duration;
  for(let i=0;i<total;i++){
    const svg=renderHero('dark',false,i/settings.fps);
    const render=new Resvg(svg,{fitTo:{mode:'width',value:settings.width},font:{loadSystemFonts:fonts.length===0,fontFiles:fonts}});
    writeFileSync(join(directory,'frame-'+String(i).padStart(3,'0')+'.png'),render.render().asPng());
  }
  const frames=['-framerate',String(settings.fps),'-i',join(directory,'frame-%03d.png')];
  const mp4=join(directory,'assembly.mp4');
  ff([...frames,'-vf','pad=ceil(iw/2)*2:ceil(ih/2)*2:0:0:color=#0D1117','-vcodec','libx264','-crf','16','-preset','medium','-pix_fmt','yuv420p','-movflags','+faststart',mp4]);
  writeFileSync(mp4Target,readFileSync(mp4));
  for(const option of gifOptions){
    const gif=join(directory,'assembly-'+option.fps+'.gif');
    const palette=join(directory,'palette-'+option.fps+'.png');
    const filter='fps='+option.fps+',scale='+settings.gifWidth+':-2:flags=lanczos';
    ff([...frames,'-vf',filter+',palettegen=max_colors='+option.colors+':stats_mode=diff','-frames:v','1','-threads','1',palette]);
    ff([...frames,'-i',palette,'-lavfi',filter+'[scaled];[scaled][1:v]paletteuse=dither=none:diff_mode=rectangle','-gifflags','+offsetting+transdiff','-loop','0',gif]);
    const delivery=readFileSync(gif);
    console.log('GIF candidate '+option.fps+' fps: '+delivery.length+' bytes.');
    if(delivery.length<=settings.maxGifBytes){
      writeFileSync(gifTarget,delivery);
      completed=true;
      break;
    }
  }
  assert.ok(completed,'The GIF exceeds its delivery budget');
  console.log('Rendered '+total+' frames for the motion master.');
}finally{
  if(completed){
    const local=relative(scratchRoot,realpathSync(directory));
    assert.ok(local.startsWith('blueprint-frames-')&&!isAbsolute(local)&&!local.includes('..'));
    rmSync(directory,{recursive:true});
  }else{
    console.log('Motion workspace preserved at '+directory);
  }
}


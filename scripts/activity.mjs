import {strict as assert} from 'node:assert';
import {palettes,widthFor,mono,sans,rect,text,line,circle,cross,ticks,clean,image} from './svg.mjs';

export const projects = [
  {slug:'PortSweep',name:'PortSweep'},
  {slug:'pigeon',name:'Pigeon'},
];
export const snapshotPath='data/public-activity.json';
export const dataTablePath='data/activity.md';
export const displayDate = new Intl.DateTimeFormat('en-GB',{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'});

const isoDate = /^\d{4}-\d{2}-\d{2}$/;
const positiveInteger = value => Number.isSafeInteger(value) && value>0;
const compare = (a,b) => a<b?-1:a>b?1:0;

export function normalizeActivity(raw){
  assert.ok(raw && Array.isArray(raw.projects) && raw.projects.length===projects.length,'Unexpected repository data');
  const results=projects.map(({slug})=>{
    const project=raw.projects.find(item=>item.slug===slug);
    assert.ok(project,'Missing repository '+slug);
    const {branch,commits,latestCommit,languages}=project;
    assert.match(branch,/^[\w./-]{1,120}$/);
    assert.ok(positiveInteger(commits),'Invalid commit count');
    assert.match(latestCommit,isoDate);
    assert.equal(new Date(latestCommit).toISOString().slice(0,10),latestCommit,'Invalid commit date');
    assert.ok(languages&&Object.getPrototypeOf(languages)===Object.prototype,'Invalid language totals');
    const entries=Object.entries(languages);
    assert.ok(entries.length>0&&entries.length<=200,'Unexpected language totals');
    for(const [lang,bytes] of entries){
      assert.match(lang,/^[A-Za-z0-9][A-Za-z0-9+#_.() /-]{0,60}$/);
      assert.ok(positiveInteger(bytes),'Invalid byte count');
    }
    return {slug,branch,commits,latestCommit,languages:Object.fromEntries(entries.sort(([a],[b])=>compare(a,b)))};
  });
  return {projects:results};
}

export function languageMix(snapshot){
  const totals=new Map();
  for(const project of snapshot.projects){
    for(const [name,bytes] of Object.entries(project.languages)) totals.set(name,bytes+(totals.get(name)??0));
  }
  const ordered=[...totals].sort(([a,x],[b,y])=>y-x||compare(a,b));
  const total=ordered.reduce((sum,[,bytes])=>sum+bytes,0);
  assert.ok(positiveInteger(total),'Invalid total language bytes');
  const head=ordered.slice(0,4);
  const other=ordered.slice(4).reduce((sum,[,bytes])=>sum+bytes,0);
  return {total,ordered,series:[...head,...(other?[['Other',other]]:[])].map(([name,bytes])=>({name,bytes,percent:(bytes/total*100).toFixed(1)+'%'}))};
}

export function renderActivity(theme,compact,raw){
  const snapshot=normalizeActivity(raw), p=palettes[theme],w=widthFor(compact),h=compact?272:195;
  const {total,series}=languageMix(snapshot);
  let out=rect(0,0,w,h,p.field)+line(0,.5,w,.5,p.rule)+line(0,h-.5,w,h-.5,p.rule);
  const caption=(s,x,y,attrs='',size=13)=>text(s,x,y,size,p.secondary,mono,attrs);
  const strong=(s,x,y,size)=>text(s,x,y,size,p.ink,sans,'font-weight="700"');
  out+=caption('Default-branch history',21,28)+line(21,39,w-21,39,p.rule)+line(w/2,49,w/2,compact?129:105,p.rule);
  snapshot.projects.forEach((project,i)=>{
    const x=i*w/2+22;
    out+=strong(projects[i].name,x,compact?64:65,compact?16:19)
      +strong(project.commits,x,compact?102:95,compact?35:31)
      +caption('commits',x+(compact?63:74),compact?98:92,'',compact?13:14);
    const date=displayDate.format(new Date(project.latestCommit));
    if(compact)out+=caption('Latest '+date,x,123,'',13);
    else out+=caption('Latest commit',x+203,65)+caption(date,x+203,92,'',14);
  });
  const split=compact?144:112,y=compact?181:143, bar=w-44;
  out+=line(21,split,w-21,split,p.rule)+caption('Languages by code bytes',22,split+24);
  let x=22;
  series.forEach((entry,index)=>{
    const segment=bar*entry.bytes/total;
    out+=rect(clean(x),y,clean(segment),10,p.intensities[index]);
    x+=segment;
    const lx=22+(compact?index%2*209:index*185);
    const ly=compact?211+Math.floor(index/2)*20:178;
    out+=rect(lx,ly-8,7,7,p.intensities[index])+caption(entry.name+' '+entry.percent,lx+14,ly,'',compact?13:14);
  });
  out+=cross(21,39,p,3)+cross(w-21,39,p,3)+(compact?'':ticks(739,112,195,13,p));
  const desc=snapshot.projects.map((project,i)=>projects[i].name+': '+project.commits+' default-branch commits. Latest commit '+displayDate.format(new Date(project.latestCommit))+'. ').join('')
    +'Language bytes: '+series.map(row=>row.name+' '+row.percent).join(', ')+'.';
  return image(w,h,'Public repository activity',desc,out);
}

export function renderActivityTable(raw){
  const snapshot=normalizeActivity(raw);
  const {ordered,total}=languageMix(snapshot);
  return '# Repository activity\n\n'
    +'| Project | Default branch | Commits | Latest commit (UTC) |\n'
    +'| --- | --- | ---: | --- |\n'
    +snapshot.projects.map((project,i)=>'| ['+projects[i].name+'](https://github.com/yuckyou1/'+project.slug+'/commits/'+project.branch+'/) | '+project.branch+' | '+project.commits+' | '+project.latestCommit+' |').join('\n')
    +'\n\n## Language distribution\n\nGitHub language bytes across PortSweep and Pigeon.\n\n'
    +'| Language | Bytes | Share |\n| --- | ---: | ---: |\n'
    +ordered.map(([name,bytes])=>'| '+name+' | '+bytes+' | '+(bytes/total*100).toFixed(1)+'% |').join('\n')+'\n';
}

export function activityFiles(raw){
  const activity=normalizeActivity(raw);
  const files={[snapshotPath]:JSON.stringify(activity,null,2)+'\n',[dataTablePath]:renderActivityTable(activity)};
  for(const theme of Object.keys(palettes)){
    for(const compact of [false,true])files['assets/activity/repositories-'+theme+(compact?'-compact':'')+'.svg']=renderActivity(theme,compact,activity);
  }
  return files;
}


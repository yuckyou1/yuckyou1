import {palettes,widthFor,mono,sans,group,rect,line,path,circle,cross,grid,ticks,repeat,text,image,dashed,orthographic,polyline} from './svg.mjs';

const label=(s,x,y,p,size=14,attrs='')=>text(s,x,y,size,p.secondary,mono,attrs);
const title=(s,x,y,p,size=21)=>text(s,x,y,size,p.ink,sans,'font-weight="700"');
const base=(w,h,p)=>rect(0,0,w,h,p.field)+line(0,.5,w,.5,p.rule)+line(0,h-.5,w,h-.5,p.rule);
function arrow(points,p,strength=1.45,attrs=''){
  const end=points.at(-1),prev=points.at(-2);
  const a=Math.atan2(end[1]-prev[1],end[0]-prev[0]),d=6;
  const head=[
    [end[0]-d*Math.cos(a-.53),end[1]-d*Math.sin(a-.53)],end,
    [end[0]-d*Math.cos(a+.53),end[1]-d*Math.sin(a+.53)],
  ];
  return path(polyline(points),'none',p.mid,strength,attrs)+path(polyline(head),'none',p.mid,strength);
}
function columnHead(s,x,y,p){
  return label(s,x,y,p,13,'letter-spacing=".5"');
}
function socket(p,x,y,name){
  return circle(x,y,7,p.face,p.mid,1.1)+circle(x,y,2.6,p.strongest)+label(name,x+17,y+5,p,14);
}
function process(p,x,y){
  let out=rect(x,y,112,53,p.face,p.mid,1.15)+rect(x+10,y+10,13,13,p.flange,p.guide);
  out+=line(x+32,y+12,x+98,y+12,p.guide)+line(x+32,y+20,x+88,y+20,p.guide);
  out+=line(x+11,y+35,x+98,y+35,p.rule)+line(x+11,y+42,x+76,y+42,p.rule);
  return out;
}
function history(p,x,y,compact){
  const scale=compact?.94:1;
  const disk=rect(0,8,56,41,p.face,p.mid,1.15)+path('M0 9v39a28 8 0 0 0 56 0V9',p.face,p.mid,1.1)
    +path('M0 24a28 7 0 0 0 56 0M0 36a28 7 0 0 0 56 0','none',p.guide,.9)
    +'<ellipse cx="28" cy="9" rx="28" ry="8" fill="'+p.flange+'" stroke="'+p.mid+'"/>';
  return group(disk,'transform="translate('+x+' '+y+') scale('+scale+')"');
}

export function portPlate(theme,compact=false){
  const p=palettes[theme], w=widthFor(compact), h=compact?256:237;
  let out=base(w,h,p);
  if(compact){
    out+=grid(17,48,416,159,13,p);
    out+=columnHead('Bindings',22,32,p)+columnHead('Ownership',163,32,p)+columnHead('Local history',323,32,p);
    out+=socket(p,28,75,'TCP')+socket(p,28,123,'UDP');
    out+=arrow([[91,75],[113,75],[130,96],[151,96]],p)
      +arrow([[91,123],[113,123],[130,96]],p,1.15)
      +arrow([[270,97],[296,97],[312,111],[328,111]],p);
    out+=group(process(p,0,0),'transform="translate(152 72) scale(1.03)"')+history(p,339,83,true);
    out+=line(22,155,427,155,p.rule);
    out+=label('Local operating-system tables',22,181,p,14)+label('SQLite',423,181,p,14,'text-anchor="end"');
    out+=line(22,211,427,211,p.rule)+cross(22,211,p)+cross(427,211,p)
      +label('FIG. 02',23,238,p,13)+label('Host socket inspection',105,238,p,14);
  }else{
    out+=grid(231,23,705,187,15,p);
    out+=line(210,20,210,218,p.rule)+line(234,193,925,193,p.rule);
    out+=title('Socket',31,82,p,33)+title('ownership',31,116,p,33)
      +label('FIG. 02',33,40,p,12)+label('Host inspection',33,192,p,13);
    out+=columnHead('Local bindings',252,51,p)+columnHead('Owning process',490,51,p)+columnHead('Recorded history',758,51,p);
    out+=socket(p,260,85,'TCP listener')+socket(p,260,140,'UDP binding');
    out+=path('M389 85h31l29 26h39 M389 140h31l29-29','none',p.mid,1.25)
      +arrow([[449,111],[489,111]],p)+circle(449,111,3.4,p.strongest)
      +process(p,501,87)+arrow([[613,111],[674,111],[698,128],[763,128]],p)
      +history(p,778,101);
    out+=label('Operating-system tables',252,179,p,13)+label('Process identity',500,179,p,13)+label('Local SQLite',778,179,p,13);
    out+=cross(234,193,p)+cross(925,193,p)+ticks(745,193,180,12,p);
  }
  return image(w,h,'PortSweep socket ownership diagram','A functional drawing connects local TCP listeners and UDP bindings to the owning process, then shows locally recorded history in SQLite.',out);
}

function composer(p,x,y,w,h,compact){
  let out=rect(x,y,w,h,p.face,p.mid,1.1)+rect(x,y,w,18,p.flange,p.mid,.85);
  out+=repeat(3,i=>circle(x+10+i*9,y+9,1.7,p.secondary));
  out+=line(x+w*.29,y+18,x+w*.29,y+h,p.guide,.8);
  out+=repeat(4,i=>line(x+8,y+32+i*9,x+w*.22,y+32+i*9,p.guide,.7));
  out+=rect(x+w*.39,y+30,w*.50,Math.max(19,h-40),p.field,p.guide,.7);
  out+=line(x+w*.45,y+40,x+w*.83,y+40,p.guide,.7)+line(x+w*.45,y+47,x+w*.76,y+47,p.guide,.7);
  if(!compact)out+=line(x+w*.45,y+55,x+w*.81,y+55,p.guide,.7);
  return out;
}
function mailBlock(p,x,y){
  return rect(x,y,40,28,p.face,p.mid,1.2)+path('M'+x+' '+y+'l20 15 20-15','none',p.mid,1.2);
}
export function pigeonPlate(theme,compact=false){
  const p=palettes[theme],w=widthFor(compact),h=compact?287:266;
  let out=base(w,h,p);
  if(compact){
    out+=grid(17,42,416,195,15,p);
    out+=columnHead('Desktop workspace',22,30,p)+columnHead('Mailbox',348,30,p);
    out+=composer(p,25,66,136,77,true)+history(p,55,166,true)+label('Local SQLite',23,236,p,14);
    out+=arrow([[94,143],[94,162]],p,1.2)
      +arrow([[161,86],[193,86],[211,110],[340,110]],p,1.55)
      +arrow([[341,160],[227,160],[204,132],[162,132]],p,1.3,dashed);
    out+=mailBlock(p,357,118)+label('SMTP',242,100,p,14)+label('IMAP',245,150,p,14)
      +label('Send',253,129,p,13)+label('Reply sync',245,180,p,13);
    out+=line(22,249,427,249,p.rule)+cross(22,249,p)+cross(427,249,p)+label('FIG. 03',23,273,p,13)+label('Message routing',105,273,p,14);
  }else{
    out+=grid(24,41,910,200,16,p);
    out+=label('FIG. 03',31,30,p,12)+label('Desktop message routing',115,30,p,13);
    out+=title('Compose & review',47,76,p,19)+composer(p,47,89,234,105);
    out+=arrow([[281,116],[390,116],[424,91],[677,91]],p,1.6);
    out+=arrow([[677,176],[444,176],[423,149],[282,149]],p,1.3,dashed);
    out+=mailBlock(p,711,114)+rect(696,101,191,72,'none',p.rule,1);
    out+=title('Mailbox',763,144,p,20)+label('SMTP submission',486,75,p,14)+label('IMAP reply sync',474,196,p,14);
    out+=arrow([[281,175],[309,175],[336,207],[373,207]],p,1.05)
      +history(p,388,191)+label('Local SQLite',465,229,p,12);
    out+=cross(24,41,p)+cross(934,41,p)+cross(934,242,p)+ticks(765,242,169,11,p);
  }
  return image(w,h,'Pigeon message routing diagram','The Windows desktop workspace composes and reviews a campaign, submits email through SMTP, synchronizes replies through IMAP, and keeps workspace records in local SQLite.',out);
}

export const capabilityData=[
  {category:'Application engineering',tools:'Python CLI · React · TypeScript'},
  {category:'Backend & services',tools:'Rust · psutil · SMTP / IMAP'},
  {category:'Data infrastructure',tools:'SQLite'},
  {category:'Developer tooling',tools:'pipx · pnpm'},
  {category:'Packaging & release',tools:'Tauri · PyPI · GitHub Actions'},
];
export function capabilityPlate(theme,compact=false){
  const p=palettes[theme],w=widthFor(compact),h=compact?337:265;
  const a=orthographic(p,compact?103:140,compact?141:135,compact?.65:.93);
  let out=base(w,h,p)+grid(0,0,compact?166:283,h,p===palettes.light?18:17,p)
    +line(compact?166:283,0,compact?166:283,h,p.rule);
  const levels=[83,66,49,32,15];
  levels.slice().reverse().forEach((level,index)=>{
    const u=10+(index%2)*6, corners=[[u,10],[104,10],[114,20],[114,64],[24,64],[u,54]];
    out+=a.extrude(corners,level,6,index===4?p.flange:p.face);
    out+=a.trace([[u+12,34,level],[44,34,level],[53,26,level],[96,26,level]],p.mid,.85)
      +a.dot([91,26,level],1.9,p.strongest);
  });
  const x=compact?187:340,row=compact?53:41,start=compact?46:50,right=w-24;
  for(const [i,item] of capabilityData.entries()){
    const y=start+i*row,[ax,ay]=a.at(109,56,levels[i]);
    if(!compact)out+=path(polyline([[ax,ay],[ax+14,ay],[274,y-7],[317,y-7]]),'none',p.guide,.8)+circle(317,y-7,2.3,p.strongest);
    out+=line(x,y+(compact?25:16),right,y+(compact?25:16),p.rule,.8)
      +title(item.category,x,y,p,compact?15.7:18)
      +label(item.tools,compact?x:right,compact?y+18:y,p,compact?13.1:14,compact?'':'text-anchor="end"');
  }
  out+=label('CAPABILITY',20,h-(compact?81:40),p,compact?12.5:13,'letter-spacing="1.05"')
    +label('SECTION',20,h-(compact?63:21),p,compact?12.5:13,'letter-spacing="1.05"')
    +cross(18,19,p)+cross((compact?166:283)-15,h-17,p);
  return image(w,h,'Engineering capabilities','Capability overview. '+capabilityData.map(item=>item.category+' — '+item.tools).join('. ')+'.',out);
}


import {readFileSync} from 'node:fs';
import {palettes,widthFor,text,group,rect,line,path,circle,cross,grid,ticks,image,mono,sans,clean,orthographic,repeat,dashed,polyline} from './svg.mjs';

const outlines = JSON.parse(readFileSync(new URL('./design/wordmark.json',import.meta.url)));
const baseHeight=17;
const z = {base:0, routing:48, compute:99, interface:151};
const resting={base:0,routing:14,compute:28,interface:49};
const clamp=value=>Math.max(0,Math.min(1,value));
const smooth = value => {const f=clamp(value);return f*f*(3-2*f);};
const transition=(time,start,end)=>smooth((time-start)/(end-start));
const range=(time,enter,hold,exit)=>transition(time,...enter)*(1-transition(time,hold,exit));
const reveal = (time,from,to) => time===null?1:transition(time,from,to)*(1-transition(time,10.1,10.8));

function word(name,x,y,size,p){
  const design=outlines.words[name], s=size/outlines.units;
  return group(path(design.d,p.ink),'transform="translate('+x+' '+y+') scale('+s+' '+(-s)+')" aria-hidden="true"');
}

const bodyShape = [[11,0],[238,0],[257,19],[257,113],[236,134],[19,134],[0,115],[0,11]];
const routingShape = [[19,9],[226,9],[244,27],[244,104],[220,125],[29,125],[10,106],[10,20]];
const boardShape = [[29,14],[221,14],[237,30],[237,103],[219,119],[31,119],[17,104],[17,28]];
const bezelShape = [[14,3],[237,3],[250,16],[250,104],[224,130],[30,130],[8,108],[8,15]];
const aperture = [[52,25],[212,25],[227,40],[227,82],[204,105],[54,105],[33,85],[33,44]];

function stateBase(a,p){
  const top=z.base;
  let out=a.extrude(bodyShape,top,baseHeight,p.face);
  out+=a.outline(a.flat([[22,11],[231,11],[246,26],[246,108],[229,123],[25,123],[12,110],[12,22]],top),'none',p.guide,.75);
  out+=a.outline(a.flat(a.box(36,25,181,78),top),p.shadow,p.mid,1);
  out+=a.extrude(a.box(40,30,174,7),top+4,4,p.flange)+a.extrude(a.box(40,93,174,7),top+4,4,p.flange);
  for(const [u,v] of [[22,18],[231,18],[231,114],[25,114]]) {
    out+=a.dot([u,v,top],4.2,p.flange,p.mid)+a.trace([[u-2,v,top],[u+2,v,top]],p.secondary,.9);
  }
  out+=repeat(12,index=>a.trace([[48+index*14,134,-4],[48+index*14,134,-12]],p.guide,.8));
  return out;
}

function routing(a,p){
  const top=z.routing;
  let out=a.extrude(routingShape,top,9,p.flange);
  out+=a.extrude(a.box(24,17,197,9),top+3,3,p.face);
  out+=a.extrude(a.box(30,107,182,8),top+3,3,p.face);
  out+=repeat(6,i=>{
    const v=38+i*11, u=48+i*6;
    return a.trace([[30,v,top],[u,v,top],[u+17,v-8,top],[183-i*5,v-8,top],[196-i*4,v,top],[224,v,top]],i%2?p.guide:p.mid,.95)
      +a.dot([30,v,top],2.1,p.strongest)+a.dot([224,v,top],2.1,p.strongest);
  });
  const screws=[[33,20],[224,27],[215,112],[34,110]];
  out+=screws.map(([u,v])=>a.dot([u,v,top+3],3,p.flange,p.guide)).join('');
  return out;
}

function processor(a,p){
  const top=z.compute;
  let out=a.extrude(boardShape,top,8,p.face);
  out+=a.outline(a.flat(a.box(34,28,180,77),top),'none',p.guide,.7);
  out+=repeat(6,index=>{
    const v=35+index*12, u=43+index%2*12;
    return a.trace([[u,v,top],[64,v,top],[75,v-6,top],[92,v-6,top]],p.mid,.9)
      +a.trace([[152,v-6,top],[178,v-6,top],[183,v,top],[210,v,top]],p.mid,.9)
      +a.dot([u,v,top],2.15,p.strongest)+a.dot([210,v,top],2.15,p.strongest);
  });
  out+=a.extrude(a.box(89,37,66,55),top+10,10,p.shadow);
  out+=a.outline(a.flat(a.box(97,44,50,41),top+10),p.flange,p.mid,.9);
  out+=a.trace([[106,53,top+10],[138,53,top+10],[138,76,top+10]],p.guide,.7);
  out+=repeat(8,index=>{
    const u=90+index*9;
    return a.trace([[u,30,top],[u,37,top]],p.strongest,.75)
      +a.trace([[u,92,top],[u,99,top]],p.strongest,.75);
  });
  for(const [u,v] of [[49,55],[180,49],[177,91]]) {
    out+=a.extrude(a.box(u,v,12,7),top+3,3,p.flange);
  }
  return out;
}

function interfaceBezel(a,p){
  const top=z.interface;
  const edges=a.extrude(bezelShape,top,9,p.face);
  const rim=path(a.shape(a.flat(bezelShape,top))+a.shape(a.flat(aperture,top)),p.face,p.mid,1.25,'fill-rule="evenodd"');
  const cut=a.outline(a.flat(aperture,top),'none',p.strongest,1.05);
  const [x1,y1]=a.at(113,54,top);
  const window='<defs><mask id="bezel-aperture" maskUnits="userSpaceOnUse" x="0" y="0" width="960" height="650">'+rect(0,0,960,650,'white')+a.outline(a.flat(aperture,top-7),'black','none')+a.outline(a.flat(aperture,top),'black','none')+'</mask></defs>';
  let out=window+group(edges,'mask="url(#bezel-aperture)"')+rim+cut;
  out+=a.trace([[33,44,top],[33,44,top-7],[52,25,top-7],[212,25,top-7],[227,40,top-7],[227,82,top-7]],p.guide,.9);
  out+=repeat(9,i=>a.trace([[62+i*15,12,top],[62+i*15,20,top]],p.guide,.75));
  for(const [u,v] of [[27,24],[226,19],[227,105],[34,112]])out+=a.dot([u,v,top],3.25,p.flange,p.mid);
  out+=line(x1-8,y1,x1+8,y1,p.guide,.75,dashed)+line(x1,y1-8,x1,y1+8,p.guide,.75,dashed);
  return out;
}

function construction(a,p){
  let out=a.outline(a.flat(a.box(-11,-10,290,161),-24),'none',p.rule,.95);
  out+=repeat(11,i=>a.trace([[-11+i*28,-10,-24],[-11+i*28,151,-24]],p.grid,.66));
  out+=repeat(7,i=>a.trace([[-11,-10+i*25,-24],[279,-10+i*25,-24]],p.grid,.66));
  out+=[[24,20],[228,24],[229,112]].map(([u,v])=>a.trace([[u,v,-21],[u,v,162]],p.guide,.9,dashed)).join('');
  out+=a.trace([[7,150,-23],[21,150,-23],[21,166,-23],[248,166,-23],[248,150,-23],[270,150,-23]],p.guide,.85);
  out+=a.trace([[19,161,-23],[25,170,-23]],p.guide,1.05)+a.trace([[245,161,-23],[251,170,-23]],p.guide,1.05);
  const points=[[4,9,-23],[266,145,-23],[7,143,-23]];
  out+=points.map(point=>cross(...a.at(...point),p,5)).join('');
  return out;
}
function annotations(a,p,compact,destinations,opacity){
  const entries=[['Interface','interface'],['Services','compute'],['I/O routing','routing'],['Local state','base']];
  return group(entries.map(([label,id],i)=>{
    const lv=destinations[id], [x,y]=a.at(247,28,lv);
    const end=compact?426:922, rail=compact?381:859;
    const ly=compact?y+7+i*7:y+[1,7,13,16][i];
    return path(polyline([[x,y],[x+9,y],[rail,ly],[end,ly]]),'none',p.guide,.8)
      +circle(x,y,2.5,p.base,p.mid,.9)
      +text(label,end,clean(ly-7),compact?13.6:13.3,p.secondary,mono,'text-anchor="end"');
  }).join(''),'opacity="'+clean(opacity)+'"');
}

export function renderHero(theme,compact=false,time=null){
  const p=palettes[theme], w=widthFor(compact),h=compact?582:454;
  const a=orthographic(p,compact?201:600,compact?367:189,compact?.69:.91);
  const temp={};
  const timing={base:[3.1,4.65],routing:[3.35,4.88],compute:[3.6,5.1],interface:[3.85,5.35]};
  const appear={base:[1.35,2.15],routing:[1.56,2.42],compute:[1.75,2.65],interface:[1.98,2.93]};
  const componentDrawings={base:stateBase,routing,compute:processor,interface:interfaceBezel};
  let components='';
  for(const id of ['base','routing','compute','interface']){
    const progress=time===null?0:range(time,timing[id],7.85,9.65);
    const lift=time===null?0:13*(1-transition(time,...appear[id]));
    temp[id]=z[id]+(resting[id]-z[id])*progress+lift;
    const dy=clean((z[id]-temp[id])*a.scale);
    components+=group(componentDrawings[id](a,p),'transform="translate(0 '+dy+')" opacity="'+clean(reveal(time,...appear[id]))+'"');
  }
  const artX=compact?25:420,artY=compact?287:48,artW=compact?400:512,artH=compact?263:367;
  const paper=rect(0,0,w,h,p.base)+rect(.5,.5,w-1,h-1,'none',p.rule);
  const surround=line(28,55,w-28,55,p.rule)+line(28,h-36,w-28,h-36,p.rule)
    +cross(28,55,p,5)+cross(w-28,55,p,5)+cross(28,h-36,p,5)+cross(w-28,h-36,p,5)
    +text('THE BLUEPRINT',compact?31:42,37,compact?12:13,p.secondary,mono,'letter-spacing="1.9"')
    +text('FIG. 01',w-(compact?31:41),37,compact?11.5:12,p.secondary,mono,'text-anchor="end"')
    +text('Conceptual software assembly',compact?31:42,h-15,compact?13:13,p.secondary)
    +(compact?'':ticks(811,h-36,115,5,p));
  const back=group(grid(artX,artY,artW,artH,compact?16:18,p),'opacity="'+clean(reveal(time,.25,1.55))+'"');
  const drawingMask=time===null?'':'<defs><clipPath id="construction-reveal">'+rect(artX-24,artY-48,clean((artW+52)*transition(time,.68,2.22)),artH+89,'white')+'</clipPath></defs>';
  const measurements=group(construction(a,p),'opacity="'+clean(reveal(time,.65,1.8))+'" '+(time===null?'':'clip-path="url(#construction-reveal)"'));
  const noteOpacity=time===null?1:Math.max(range(time,[2.1,2.95],3.35,3.85),range(time,[5.45,6.15],7.68,8.15)*.65,range(time,[9.35,9.73],10.04,10.45));
  const note=time!==null&&time>=5.4&&time<=8.2
    ?group(text('Assembled view',w-42,h-55,13,p.secondary,mono,'text-anchor="end"'),'opacity="'+clean(noteOpacity)+'"')
    :annotations(a,p,compact,temp,noteOpacity);
  const tx=compact?32:42;
  const identity=word('RIKESH',tx,compact?145:177,compact?100:120,p)
    +word('ARYAL',tx,compact?225:276,compact?100:120,p)
    +line(tx,compact?239:301,tx+(compact?332:318),compact?239:301,p.guide,.9)
    +text('Software Engineering & Systems',tx,compact?264:333,compact?18:20,p.ink,sans,'font-weight="700"')
    +text('Kathmandu, Nepal',tx,compact?286:359,compact?13.5:14,p.secondary,mono);
  return image(w,h,'Rikesh Aryal, Software Engineering & Systems','Kathmandu, Nepal. A conceptual isometric assembly shows the interface, services, input and output routing, and local state.',paper+back+surround+drawingMask+measurements+components+note+identity);
}


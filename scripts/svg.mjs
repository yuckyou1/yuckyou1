export const palettes = {
  dark: {
    base:'#0D1117', field:'#111820', ink:'#F0F3F6', secondary:'#B8C8D8',
    quiet:'#8B949E', rule:'#30363D', guide:'#566C80', grid:'#202D38',
    face:'#283949', flange:'#1B2A36', shadow:'#14202A', hole:'#0D1117',
    mid:'#81A0B7', strongest:'#D5E6F1', panel:'#131C25',
    intensities:['#B8C8D8','#86A2BB','#608198','#46657D','#344B60'],
  },
  light: {
    base:'#F1F5F8', field:'#FAFCFD', ink:'#14232E', secondary:'#314B60',
    quiet:'#485F71', rule:'#B7C7D4', guide:'#6B8396', grid:'#DCE5ED',
    face:'#E5EEF5', flange:'#B5C8D8', shadow:'#9BB2C6', hole:'#F1F5F8',
    mid:'#496B84', strongest:'#254860', panel:'#EAF0F5',
    intensities:['#24465C','#496C87','#7492AB','#96B0C3','#B3C5D2'],
  }
};

export const widthFor = compact => compact ? 450 : 960;
export const sans = "Arial, 'Liberation Sans', sans-serif";
export const mono = "Consolas, 'Liberation Mono', monospace";

export const escapeXml = value => String(value)
  .replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
export const clean = value => +value.toFixed(2);
export const xy = coordinates => coordinates.map(clean).join(' ');
export const polyline = points => 'M'+points.map(xy).join('L');
export const line = (x1,y1,x2,y2,color,width=1,attributes='') => '<line x1="'+clean(x1)+'" y1="'+clean(y1)+'" x2="'+clean(x2)+'" y2="'+clean(y2)+'" stroke="'+color+'" stroke-width="'+width+'" '+attributes+'/>';
export const path = (d,fill,stroke='none',width=1,attrs='') => '<path d="'+d+'" fill="'+fill+'" stroke="'+stroke+'" stroke-width="'+width+'" stroke-linejoin="round" stroke-linecap="round" '+attrs+'/>';
export const rect = (x,y,width,height,fill,stroke='none',sw=1,attrs='') => '<rect x="'+x+'" y="'+y+'" width="'+width+'" height="'+height+'" fill="'+fill+'" stroke="'+stroke+'" stroke-width="'+sw+'" '+attrs+'/>';
export const circle = (x,y,r,fill,stroke='none',w=1) => '<circle cx="'+clean(x)+'" cy="'+clean(y)+'" r="'+r+'" fill="'+fill+'" stroke="'+stroke+'" stroke-width="'+w+'"/>';
export const text = (s,x,y,size,fill,font=mono,attrs='') => '<text x="'+x+'" y="'+y+'" fill="'+fill+'" font-family="'+font+'" font-size="'+size+'" '+attrs+'>'+escapeXml(s)+'</text>';
export const group = (body,attrs='') => '<g '+attrs+'>'+body+'</g>';
export const repeat = (count,render) => Array.from({length:count},(_,index)=>render(index)).join('');
export const dashed = 'stroke-dasharray="3 5"';
export const cross = (x,y,p,r=5) => line(x-r,y,x+r,y,p.guide,.8)+line(x,y-r,x,y+r,p.guide,.8);

export function image(w,h,title,description,drawing){
  return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+w+' '+h+'" width="'+w+'" height="'+h+'" role="img"><title>'+escapeXml(title)+'</title><desc>'+escapeXml(description)+'</desc>'+drawing+'</svg>\n';
}

export function grid(x,y,w,h,step,p) {
  return group(rect(x,y,w,h,p.field)
    +repeat(Math.floor(w/step)+1,index=>line(x+index*step,y,x+index*step,y+h,p.grid,.7))
    +repeat(Math.floor(h/step)+1,index=>line(x,y+index*step,x+w,y+index*step,p.grid,.7)),'aria-hidden="true"');
}

export function ticks(x,y,width,step,p) {
  return repeat(Math.floor(width/step)+1,i=>line(x+i*step,y,x+i*step,y+(i%5===0?7:3),p.guide,.75));
}

export function orthographic(p,originX,originY,scale){
  const at=(u,v,z=0)=>[originX+(u-v)*.8660254038*scale,originY+((u+v)*.5-z)*scale];
  const shape=(points)=>polyline(points.map(point=>at(...point)))+'Z';
  const outline=(points,fill='none',stroke=p.guide,weight=1,attrs='')=>path(shape(points),fill,stroke,weight,attrs);
  const trace=(points,stroke=p.guide,weight=1,attrs='')=>path(polyline(points.map(point=>at(...point))),'none',stroke,weight,attrs);
  const dot=(point,r=2,fill=p.mid,stroke='none')=>circle(...at(...point),r*scale,fill,stroke,.8);
  const flat=(corners,z)=>corners.map(([u,v])=>[u,v,z]);
  const box=(u,v,w,d)=>[[u,v],[u+w,v],[u+w,v+d],[u,v+d]];
  function extrude(corners,z,depth,fill=p.face){
    const sides=corners.map(([u,v],index)=>{
      const [nu,nv]=corners[(index+1)%corners.length];
      if(nu>=u && nv<=v)return '';
      if(nu===u && nv<=v)return '';
      return outline([[u,v,z],[nu,nv,z],[nu,nv,z-depth],[u,v,z-depth]],nu>u?p.shadow:p.flange,p.guide,.8);
    }).join('');
    return sides+outline(flat(corners,z),fill,p.mid,1.15);
  }
  return {at,shape,outline,trace,dot,flat,box,extrude,scale};
}


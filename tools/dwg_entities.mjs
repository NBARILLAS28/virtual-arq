import fs from 'fs';
const db = JSON.parse(fs.readFileSync('db.json'));
const skip=new Set(['Municipios_Limites_340','PDF_Municipios_Limites_340','PDF4_Municipios_Limites_340','www.dwgautocad.com']);
const out=[];
for(const e of db.entities){ if(skip.has(e.layer)) continue;
 const o={t:e.type,l:e.layer};
 if(e.type==='LINE'){o.a=[e.startPoint.x,e.startPoint.y];o.b=[e.endPoint.x,e.endPoint.y];}
 else if(e.type==='ARC'){o.c=[e.center.x,e.center.y];o.r=e.radius;o.s=e.startAngle;o.e=e.endAngle;}
 else if(e.type==='CIRCLE'){o.c=[e.center.x,e.center.y];o.r=e.radius;}
 else if(e.type==='LWPOLYLINE'||e.type==='POLYLINE2D'){o.v=(e.vertices||[]).map(v=>[v.x,v.y,v.bulge||0]);o.cl=!!(e.flag&1)||e.closed;}
 else if(e.type==='INSERT'){o.n=e.name;o.p=[e.insertionPoint.x,e.insertionPoint.y];o.sc=[e.xScale,e.yScale];o.rot=e.rotation;}
 else if(e.type==='TEXT'||e.type==='MTEXT'){o.x=(e.text||'');o.p=[e.insertionPoint?.x,e.insertionPoint?.y];o.h=e.textHeight||e.height;}
 else if(e.type==='SOLID'){o.v=(e.corners||[]).map(v=>[v.x,v.y]);}
 else continue;
 out.push(o);}
fs.writeFileSync('ents.json',JSON.stringify(out));
console.log(out.length);
const e0=db.entities.find(e=>e.type==='ARC'); console.log(Object.keys(e0));
const lw=db.entities.find(e=>e.type==='LWPOLYLINE'); console.log(Object.keys(lw), lw.vertices[0]);
